import { Prisma } from '@prisma/client';
import { prisma } from './client';
import { ILinkedInSyncRepository, ImportChange, ImportRecord, Section } from '../../../domain/repositories/ILinkedInSyncRepository';
import { normalizeSkillName } from '../../../domain/utils/normalizeSkillName';
import { ConflictError } from '../../../domain/errors/AppError';

async function insert(tx: Prisma.TransactionClient, section: Section, row: ImportRecord) {
    const origin = { isImportedFromLinkedIn: true };
    if (section === 'certificates') {
        return tx.certificate.create({ data: {
            ...origin, name: row.title, issuingOrganization: row.organization,
            issueDate: row.start, credentialUrl: row.url,
        } });
    }

    const names = new Map(row.skills.map(name => [normalizeSkillName(name), name]));
    names.delete('');
    if (names.size) {
        await tx.skill.createMany({
            data: [...names].map(([normalizedName, name]) => ({
                name, normalizedName, isFromLinkedIn: true, isPublic: false,
            })),
            skipDuplicates: true,
        });
    }
    const skills = names.size ? await tx.skill.findMany({
        where: { normalizedName: { in: [...names.keys()] }, deletedAt: null },
        select: { id: true },
    }) : [];
    const data = {
        ...origin, startDate: row.start, endDate: row.end,
        skills: { create: skills.map(({ id }) => ({ skillId: id })) },
    };
    return section === 'experiences'
        ? tx.experience.create({ data: { ...data, role: row.title, company: row.organization, description: row.description } })
        : tx.education.create({ data: { ...data, degree: row.title, institution: row.organization } });
}

const stale = () => new ConflictError('Los datos cambiaron. Genera otra vista previa antes de importar.');

export class PrismaLinkedInSyncRepository implements ILinkedInSyncRepository {
    async read(section: Section) {
        const bindings = await prisma.linkedInImport.findMany({
            where: { section }, select: { recordId: true, sourceKey: true },
        });
        const where = { isImportedFromLinkedIn: true };
        const fields = { id: true, deletedAt: true };
        if (section === 'experiences') {
            const rows = await prisma.experience.findMany({ where, select: { ...fields, role: true, company: true, startDate: true } });
            return { bindings, records: rows.map(r => ({
                id: r.id, title: r.role, organization: r.company, start: r.startDate, archived: !!r.deletedAt,
            })) };
        }
        if (section === 'educations') {
            const rows = await prisma.education.findMany({ where, select: { ...fields, degree: true, institution: true, startDate: true } });
            return { bindings, records: rows.map(r => ({
                id: r.id, title: r.degree, organization: r.institution, start: r.startDate, archived: !!r.deletedAt,
            })) };
        }
        const rows = await prisma.certificate.findMany({ where, select: { ...fields, name: true, issuingOrganization: true, issueDate: true } });
        return { bindings, records: rows.map(r => ({
            id: r.id, title: r.name, organization: r.issuingOrganization, start: r.issueDate, archived: !!r.deletedAt,
        })) };
    }

    async apply(section: Section, urn: string, changes: ImportChange[]) {
        try {
            await prisma.$transaction(async tx => {
                const config = await tx.systemConfiguration.findUnique({ where: { id: 'default' } });
                if (config?.linkedInUrn !== urn) throw stale();
                const ids = changes.map(c => c.target).filter(id => id !== 'create');
                if (ids.length) {
                    const where = { id: { in: ids }, isImportedFromLinkedIn: true };
                    const count = section === 'experiences' ? await tx.experience.count({ where })
                        : section === 'educations' ? await tx.education.count({ where }) : await tx.certificate.count({ where });
                    if (count !== ids.length) throw stale();
                }
                const links = [];
                for (const change of changes) {
                    const recordId = change.target === 'create' ? (await insert(tx, section, change.record)).id : change.target;
                    links.push({ section, sourceKey: change.sourceKey, recordId });
                }
                await tx.linkedInImport.createMany({ data: links });
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000 });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) throw stale();
            throw error;
        }
    }
}
