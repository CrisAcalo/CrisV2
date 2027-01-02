import { Prisma } from '@prisma/client';
import { prisma } from './client';
import { ExperienceWrite, IExperienceRepository } from '../../../domain/repositories/IExperienceRepository';
import { Experience } from '../../../domain/entities';

import { lockHistoryEntry } from './historyPeriod';
import { ConflictError } from '../../../domain/errors/AppError';

const WITH_RELATIONS = {
    include: {
        projects: {
            select: { note: true, project: { select: { id: true, title: true, status: true, deletedAt: true } } },
            orderBy: { project: { title: 'asc' } },
        },
        skills: { include: { skill: { select: { id: true, name: true, isPublic: true, deletedAt: true } } } }
    }
} as const;

function mapExperience(raw: Prisma.ExperienceGetPayload<typeof WITH_RELATIONS>): Experience {
    return {
        ...raw,
        projects: raw.projects.map(({ project, note }) => ({ ...project, note })),
        skills: raw.skills.map(({ skill }) => skill),
    };
}

const conflict = () => new ConflictError('Un proyecto o tecnología ya no está disponible. Actualiza la lista.');

async function prepareLinks(tx: Prisma.TransactionClient, links: ExperienceWrite['projectLinks'], experienceId?: string) {
    if (links === undefined) return undefined;
    if (links.length) {
        const available = await tx.project.count({ where: {
            id: { in: links.map(link => link.projectId) },
            OR: [
                { deletedAt: null },
                ...(experienceId ? [{ experiences: { some: { experienceId } } }] : []),
            ],
        } });
        if (available !== links.length) throw conflict();
    }
    return links.map(({ projectId, note }) => ({ projectId, note: note || null }));
}

async function write<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
        return await prisma.$transaction(operation);
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw conflict();
        throw error;
    }
}

export class PrismaExperienceRepository implements IExperienceRepository {
    async findAll(includeDeleted = false): Promise<Experience[]> {
        const rows = await prisma.experience.findMany({
            where: { deletedAt: includeDeleted ? { not: null } : null },
            orderBy: { startDate: 'desc' },
            ...WITH_RELATIONS,
        });
        return rows.map(mapExperience);
    }

    async findById(id: string): Promise<Experience | null> {
        const row = await prisma.experience.findFirst({ where: { id, deletedAt: null }, ...WITH_RELATIONS });
        return row ? mapExperience(row) : null;
    }

    async create({ skillIds, projectLinks, ...fields }: ExperienceWrite): Promise<Experience> {
        return write(async tx => {
            const projects = await prepareLinks(tx, projectLinks);
            const row = await tx.experience.create({
                data: {
                    ...fields,
                    skills: { create: [...new Set(skillIds)].map(skillId => ({ skillId })) },
                    projects: { create: projects },
                },
                ...WITH_RELATIONS,
            });
            return mapExperience(row);
        });
    }

    async update(id: string, { skillIds, projectLinks, ...fields }: Partial<ExperienceWrite>): Promise<Experience | null> {
        return write(async tx => {
            if (!await lockHistoryEntry(tx, 'Experience', id, fields)) return null;
            const projects = await prepareLinks(tx, projectLinks, id);
            const row = await tx.experience.update({
                where: { id },
                data: {
                    ...fields,
                    skills: skillIds === undefined ? undefined : {
                        deleteMany: {}, create: [...new Set(skillIds)].map(skillId => ({ skillId })),
                    },
                    projects: projects === undefined ? undefined : { deleteMany: {}, create: projects },
                },
                ...WITH_RELATIONS,
            });
            return mapExperience(row);
        });
    }

    async delete(id: string): Promise<boolean> {
        const exists = await prisma.experience.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.experience.delete({ where: { id } });
        return true;
    }

    async softDelete(id: string): Promise<boolean> {
        const exists = await this.findById(id);
        if (!exists) return false;
        await prisma.experience.update({ where: { id }, data: { deletedAt: new Date() } });
        return true;
    }

    async restore(id: string): Promise<boolean> {
        const exists = await prisma.experience.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.experience.update({ where: { id }, data: { deletedAt: null } });
        return true;
    }
}
