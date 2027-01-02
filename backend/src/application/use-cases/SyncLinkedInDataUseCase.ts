import { createHash, randomUUID } from 'node:crypto';
import type { ILinkedInSyncRepository, ImportRecord, LocalRecord, Section } from '../../domain/repositories/ILinkedInSyncRepository';
import type { ILinkedInService } from '../../infrastructure/services/ILinkedInService';
import type { ISystemConfigurationRepository } from '../../domain/repositories/ISystemConfigurationRepository';
import { BadRequestError, ConflictError } from '../../domain/errors/AppError';

function identity(row: ImportRecord | LocalRecord) {
    const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
    return JSON.stringify([normalize(row.title), normalize(row.organization), row.start.toISOString().slice(0, 7)]);
}

interface Preview {
    id: string;
    section: Section;
    urn: string;
    expires: number;
    targets: Set<string>;
    items: { sourceKey: string; record: ImportRecord; known: boolean }[];
}

export class SyncLinkedInDataUseCase {
    // One short-lived preview per session. A restart forces a fresh review.
    private readonly previews = new Map<string, Preview>();

    constructor(
        private service: ILinkedInService,
        private repository: ILinkedInSyncRepository,
        private config: ISystemConfigurationRepository,
    ) {}

    async preview(session: string, section: Section) {
        const urn = (await this.config.getConfig()).linkedInUrn;
        if (!urn) throw new BadRequestError('Configura el URN de LinkedIn antes de sincronizar.');
        const { records, warnings, quota } = await this.service.fetch(section, urn);
        const local = await this.repository.read(section);
        const assigned = new Set(local.bindings.map(row => row.recordId));
        const known = new Set(local.bindings.map(row => row.sourceKey));
        const targets = local.records.filter(row => !assigned.has(row.id));
        const seen = new Set<string>();
        const items: Preview['items'] = [];
        for (const record of records) {
            const key = record.externalId ? ['id', record.externalId] : ['fields', identity(record)];
            const sourceKey = createHash('sha256').update(JSON.stringify([urn, section, ...key])).digest('hex');
            if (seen.has(sourceKey)) {
                warnings.push(`Se omitió un duplicado de ${record.title}.`);
                continue;
            }
            seen.add(sourceKey);
            items.push({ sourceKey, record, known: known.has(sourceKey) });
        }
        const id = randomUUID();
        const ttl = 10 * 60_000;
        const preview = { id, section, urn, expires: Date.now() + ttl, items, targets: new Set(targets.map(row => row.id)) };
        this.previews.set(session, preview);
        setTimeout(() => {
            if (this.previews.get(session)?.id === id) this.previews.delete(session);
        }, ttl).unref();

        return {
            previewId: id, warnings, targets, quota,
            items: items.map(({ record, known }) => {
                const matches = targets.filter(row => identity(row) === identity(record));
                return {
                    title: record.title, organization: record.organization, start: record.start, end: record.end,
                    description: record.description, url: record.url, skills: record.skills, known,
                    suggestedId: !known && matches.length === 1 ? matches[0].id : null,
                };
            }),
        };
    }

    async confirm(session: string, section: Section, id: string, selections: { index: number; target: string }[]) {
        const preview = this.previews.get(session);
        if (!preview || preview.id !== id || preview.section !== section || preview.expires <= Date.now()) {
            throw new ConflictError('La vista previa venció o cambió. Vuelve a consultar LinkedIn.');
        }
        const indices = new Set<number>();
        const selected = new Set<string>();
        const changes = selections.map(({ index, target }) => {
            const item = preview.items[index];
            if (!item || item.known || indices.has(index) ||
                (target !== 'create' && (!preview.targets.has(target) || selected.has(target)))) {
                throw new BadRequestError('Revisa las filas seleccionadas y evita vincular dos veces el mismo registro.');
            }
            indices.add(index);
            selected.add(target);
            return { ...item, target };
        });
        this.previews.delete(session);
        await this.repository.apply(section, preview.urn, changes);
        const created = changes.filter(row => row.target === 'create').length;
        return { created, linked: changes.length - created };
    }
}
