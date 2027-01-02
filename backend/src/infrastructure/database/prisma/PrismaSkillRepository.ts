import { Prisma } from '@prisma/client';
import { ConflictError } from '../../../domain/errors/AppError';
import { prisma } from './client';
import { ISkillRepository, SkillRelations, SkillWrite } from '../../../domain/repositories/ISkillRepository';
import { Skill } from '../../../domain/entities';
import { normalizeSkillName } from '../../../domain/utils/normalizeSkillName';

const SKILL_QUERY = {
    select: {
        id: true, name: true, normalizedName: true,
        isFromLinkedIn: true, isPublic: true,
        createdAt: true, updatedAt: true, deletedAt: true,
        experiences: {
            select: {
                experience: { select: { id: true, role: true, company: true, deletedAt: true } }
            }
        },
        educations: {
            select: {
                education: { select: { id: true, institution: true, degree: true, deletedAt: true } }
            }
        },
        projects: {
            select: {
                project: { select: { id: true, title: true, isPublished: true, deletedAt: true } }
            }
        },
    }
} as const;

type SkillRow = Prisma.SkillGetPayload<typeof SKILL_QUERY>;

function mapSkill(raw: SkillRow): Skill {
    return {
        ...raw,
        experiences: raw.experiences.map(r => r.experience),
        educations: raw.educations.map(r => r.education),
        projects: raw.projects.map(r => r.project),
    };
}

function relationConflict() {
    return new ConflictError(
        'Uno de los registros vinculados ya no está disponible. Vuelve a abrir el formulario y revisa los vínculos.',
        'SKILL_RELATION_CONFLICT',
    );
}

// Keep existing links (including records in the trash). Only new links require an active target.
function additions(ids: string[], current: string[]) {
    const linked = new Set(current);
    return [...new Set(ids)].filter(id => !linked.has(id));
}

async function saveRelations(tx: Prisma.TransactionClient, skill: SkillRow, input: SkillRelations): Promise<Skill> {
    const { projectIds, experienceIds, educationIds } = input;
    if (!projectIds && !experienceIds && !educationIds) return mapSkill(skill);

    const skillId = skill.id;
    if (projectIds) {
        const ids = additions(projectIds, skill.projects.map(link => link.project.id));
        await tx.projectSkill.deleteMany({ where: { skillId, projectId: { notIn: projectIds } } });
        if (ids.length) {
            const active = await tx.project.count({ where: { id: { in: ids }, deletedAt: null } });
            if (active !== ids.length) throw relationConflict();
            await tx.projectSkill.createMany({ data: ids.map(projectId => ({ skillId, projectId })) });
        }
    }
    if (experienceIds) {
        const ids = additions(experienceIds, skill.experiences.map(link => link.experience.id));
        await tx.experienceSkill.deleteMany({ where: { skillId, experienceId: { notIn: experienceIds } } });
        if (ids.length) {
            const active = await tx.experience.count({ where: { id: { in: ids }, deletedAt: null } });
            if (active !== ids.length) throw relationConflict();
            await tx.experienceSkill.createMany({ data: ids.map(experienceId => ({ skillId, experienceId })) });
        }
    }
    if (educationIds) {
        const ids = additions(educationIds, skill.educations.map(link => link.education.id));
        await tx.educationSkill.deleteMany({ where: { skillId, educationId: { notIn: educationIds } } });
        if (ids.length) {
            const active = await tx.education.count({ where: { id: { in: ids }, deletedAt: null } });
            if (active !== ids.length) throw relationConflict();
            await tx.educationSkill.createMany({ data: ids.map(educationId => ({ skillId, educationId })) });
        }
    }
    return mapSkill(await tx.skill.findUniqueOrThrow({ where: { id: skillId }, ...SKILL_QUERY }));
}

async function writeSkill<T>(write: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
        return await prisma.$transaction(write);
    } catch (error) {
        // A target may be removed between the active-record check and the insert.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw relationConflict();
        throw error;
    }
}

export class PrismaSkillRepository implements ISkillRepository {

    async findAll(includeDeleted = false): Promise<Skill[]> {
        const rows = await prisma.skill.findMany({
            where: { deletedAt: includeDeleted ? { not: null } : null },
            orderBy: { name: 'asc' },
            ...SKILL_QUERY,
        });
        return rows.map(mapSkill);
    }

    async findById(id: string): Promise<Skill | null> {
        const row = await prisma.skill.findFirst({ where: { id, deletedAt: null }, ...SKILL_QUERY });
        return row ? mapSkill(row) : null;
    }

    async findByNormalizedName(normalizedName: string): Promise<Skill | null> {
        const row = await prisma.skill.findUnique({ where: { normalizedName }, ...SKILL_QUERY });
        return row ? mapSkill(row) : null;
    }

    async create(data: SkillWrite & { normalizedName: string }): Promise<Skill> {
        const { name, normalizedName, isFromLinkedIn, isPublic } = data;
        return writeSkill(async tx => {
            const skill = await tx.skill.create({
                data: { name, normalizedName, isFromLinkedIn, isPublic },
                ...SKILL_QUERY,
            });
            return saveRelations(tx, skill, data);
        });
    }

    async update(id: string, data: Partial<SkillWrite>): Promise<Skill | null> {
        const { name, isFromLinkedIn, isPublic } = data;
        return writeSkill(async tx => {
            // Lock the active skill before reading its links, even for a relations-only PATCH.
            const result = await tx.skill.updateMany({
                where: { id, deletedAt: null },
                data: {
                    name, isFromLinkedIn, isPublic, updatedAt: new Date(),
                    normalizedName: name === undefined ? undefined : normalizeSkillName(name),
                },
            });
            if (!result.count) return null;
            const skill = await tx.skill.findUniqueOrThrow({ where: { id }, ...SKILL_QUERY });
            return saveRelations(tx, skill, data);
        });
    }

    async delete(id: string): Promise<boolean> {
        const exists = await prisma.skill.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.skill.delete({ where: { id } });
        return true;
    }

    async softDelete(id: string): Promise<boolean> {
        const exists = await this.findById(id);
        if (!exists) return false;
        await prisma.skill.update({ where: { id }, data: { deletedAt: new Date() } });
        return true;
    }

    async restore(id: string): Promise<boolean> {
        const exists = await prisma.skill.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.skill.update({ where: { id }, data: { deletedAt: null } });
        return true;
    }

    /**
     * For each name: normalize → find existing (even soft-deleted) → or create.
     * Never deletes skills. Used by LinkedIn sync and manual create with skillNames.
     */
    async upsertMany(names: string[], isFromLinkedIn = false): Promise<Skill[]> {
        const results: Skill[] = [];
        for (const name of names) {
            const normalized = normalizeSkillName(name);
            if (!normalized) continue;

            // Check including soft-deleted so we never create a duplicate
            const existing = await prisma.skill.findUnique({ where: { normalizedName: normalized }, ...SKILL_QUERY });
            if (existing) {
                results.push(mapSkill(existing));
            } else {
                const created = await prisma.skill.create({
                    data: { name, normalizedName: normalized, isFromLinkedIn, isPublic: true },
                    ...SKILL_QUERY,
                });
                results.push(mapSkill(created));
            }
        }
        return results;
    }
}
