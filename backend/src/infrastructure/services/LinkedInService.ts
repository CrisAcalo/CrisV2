import axios from 'axios';
import { z } from 'zod';
import { ILinkedInService } from './ILinkedInService';
import type { ImportRecord, Section } from '../../domain/repositories/ILinkedInSyncRepository';
import { BadRequestError } from '../../domain/errors/AppError';
import { env } from '../../config/env';

const text = z.string().trim().min(1).max(500);
const identity = { id: z.union([text, z.number().int().safe()]).nullish() };
const date = z.object({ start: text, end: text.nullish() });
const history = { date, skills: z.array(text.max(100)).max(100).nullish() };
const experience = z.object({
    ...identity, ...history, title: text, company: z.object({ name: text }), description: z.string().max(12000).nullish(),
});
// SaleLeads identifies the school with "id". Several degrees can share that ID.
const education = z.object({ ...history, school: text, degree: text.nullish() });
const certificate = z.object({
    ...identity, title: text, authority: text, issued_at: text,
    credential_url: z.url({ protocol: /^https?$/ }).max(2048).nullish(),
});

function parseDate(value: string): Date {
    const iso = /^\d{4}$/.test(value) ? value + '-01-01' : /^\d{4}-\d\d$/.test(value) ? value + '-01' : value;
    if (z.iso.date().safeParse(iso).success) return new Date(iso + 'T00:00:00Z');
    if (z.iso.datetime({ offset: true }).safeParse(iso).success) return new Date(iso);
    if (/^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|jun(e)?|jul(y)?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?) \d{4}$/i.test(value)) {
        const parsed = new Date('1 ' + value + ' 00:00:00 UTC');
        if (Number.isFinite(parsed.getTime())) return parsed;
    }
    throw new Error('Invalid date');
}

function mapRecord(section: Section, raw: unknown): ImportRecord {
    if (section === 'certificates') {
        const row = certificate.parse(raw);
        return {
            title: row.title, organization: row.authority, start: parseDate(row.issued_at),
            url: row.credential_url, externalId: row.id?.toString(), skills: [],
        };
    }
    const row = section === 'experiences' ? experience.parse(raw) : education.parse(raw);
    const start = parseDate(row.date.start);
    const end = !row.date.end || /^present$/i.test(row.date.end) ? null : parseDate(row.date.end);
    if (end && end < start) throw new Error('Invalid range');
    const common = { start, end, skills: row.skills ?? [] };
    return 'company' in row
        ? { ...common, title: row.title, organization: row.company.name, description: row.description, externalId: row.id?.toString() }
        : { ...common, title: row.degree ?? 'Grado no especificado', organization: row.school };
}

export class LinkedInService implements ILinkedInService {
    private readonly API_HOST = 'fresh-linkedin-scraper-api.p.rapidapi.com';
    private readonly BASE_URL = `https://${this.API_HOST}/api/v1/user`;
    private readonly MAX_PAGES = 10;
    private readonly SYNC_TIMEOUT_MS = 45_000;

    private getHeaders() {
        const token = env.LINKEDIN_API_TOKEN;
        if (!token) throw new Error('LINKEDIN_API_TOKEN is missing in environment variables');
        
        return {
            'x-rapidapi-key': token,
            'x-rapidapi-host': this.API_HOST
        };
    }

    private async fetchAll(endpoint: string, label: string, urn: string) {
        const records: unknown[] = [];
        const signal = AbortSignal.timeout(this.SYNC_TIMEOUT_MS);
        for (let page = 1; page <= this.MAX_PAGES; page++) {
            let response;
            try {
                response = await axios.get(`${this.BASE_URL}/${endpoint}`, {
                    headers: this.getHeaders(),
                    timeout: 30_000,
                    signal,
                    maxRedirects: 0,
                    maxContentLength: 1024 * 1024,
                    params: { urn, page },
                });
            } catch (error) {
                const status = axios.isAxiosError(error) ? error.response?.status : undefined;
                console.error(`[LinkedInService] ${label} request failed`, { status, page });
                if (status === 429) throw new BadRequestError('Se alcanzó el límite de solicitudes de LinkedIn.');
                if (status === 401 || status === 403) throw new BadRequestError('La clave de LinkedIn no tiene acceso a este recurso.');
                if (status && status >= 500) throw new BadRequestError('El proveedor de LinkedIn falló. Inténtalo más tarde.');
                if (signal.aborted || (axios.isAxiosError(error) && ['ECONNABORTED', 'ETIMEDOUT'].includes(error.code ?? ''))) {
                    throw new BadRequestError('El proveedor de LinkedIn tardó demasiado en responder. Inténtalo más tarde.');
                }
                throw new BadRequestError(`No se pudieron obtener ${label} de LinkedIn.`);
            }

            const body = response.data;
            if (response.status !== 200 || body?.success !== true || !Array.isArray(body.data)) {
                console.error(`[LinkedInService] ${label} returned an incomplete response`, { status: response.status, page });
                throw new BadRequestError(`LinkedIn no entregó todos los datos de ${label}. Inténtalo más tarde.`);
            }
            if ((body.has_more !== undefined && typeof body.has_more !== 'boolean') || records.length + body.data.length > 200) {
                throw new BadRequestError('Respuesta de LinkedIn incompleta o demasiado extensa. No se modificaron los datos.');
            }
            records.push(...body.data);
            const remaining = response.headers?.['x-ratelimit-requests-remaining'];
            const quota = /^\d{1,12}$/.test(String(remaining)) ? Number(remaining) : undefined;
            if (body.has_more !== true) return { records, quota };
            if (quota === 0) throw new BadRequestError('Cuota agotada antes de completar la consulta de LinkedIn.');
            if (body.data.length === 0) throw new BadRequestError('LinkedIn devolvió una página intermedia vacía.');
        }
        throw new BadRequestError(`LinkedIn tiene más de ${this.MAX_PAGES} páginas de ${label}; se detuvo la sincronización para conservar los datos actuales.`);
    }

    async fetch(section: Section, urn: string) {
        const [endpoint, label] = {
            experiences: ['experience', 'experiencias'],
            educations: ['educations', 'estudios'],
            certificates: ['certifications', 'certificados'],
        }[section];
        const { records: rows, quota } = await this.fetchAll(endpoint, label, urn);
        const records: ImportRecord[] = [];
        const warnings: string[] = [];
        rows.forEach((row, index) => {
            try {
                records.push(mapRecord(section, row));
            } catch {
                warnings.push(`Registro ${index + 1} omitido. Revisa los campos obligatorios, las fechas y los enlaces en LinkedIn.`);
            }
        });
        return { records, warnings, quota };
    }
}
