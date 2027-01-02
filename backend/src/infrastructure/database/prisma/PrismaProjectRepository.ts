import { Prisma } from '@prisma/client';
import { prisma } from './client';
import { IProjectRepository, ProjectWrite } from '../../../domain/repositories/IProjectRepository';
import { Project, ProjectCaseStudy, ProjectStatus } from '../../../domain/entities';
import { BadRequestError } from '../../../domain/errors/AppError';

const WITH_SKILLS = {
    include: {
        skills: { include: { skill: { select: { id: true, name: true, isPublic: true, deletedAt: true } } } }
    }
} as const;

function mapCaseStudy(value: Prisma.JsonValue): ProjectCaseStudy | null {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;

    const caseStudy: ProjectCaseStudy = {};
    for (const field of ['problem', 'contribution', 'decision', 'outcome'] as const) {
        const content = value[field];
        if (typeof content === 'string' && content.trim()) caseStudy[field] = content;
    }
    return Object.keys(caseStudy).length ? caseStudy : null;
}

function caseStudyForPrisma(value: ProjectCaseStudy | null | undefined) {
    if (value === null) return Prisma.DbNull;
    return value ? { ...value } : undefined;
}

function normalizeGalleryUrls(urls?: string[]): string[] | undefined {
    if (urls === undefined) return undefined;
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const raw of urls) {
        const value = raw.trim();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        clean.push(value);
    }
    return clean;
}

function effectiveStatus(raw: { status: ProjectStatus; isPublished: boolean; isFeatured: boolean }): ProjectStatus {
    // Support direct Prisma fixtures that only wrote legacy boolean flags.
    if (raw.status === 'DRAFT' && raw.isPublished) {
        return raw.isFeatured ? 'PRIMARY' : 'PUBLISHED';
    }
    return raw.status;
}

function statusToFlags(status: ProjectStatus): { status: ProjectStatus; isPublished: boolean; isFeatured: boolean } {
    return {
        status,
        isPublished: status !== 'DRAFT',
        isFeatured: status === 'PRIMARY',
    };
}

function mapProject(raw: Prisma.ProjectGetPayload<typeof WITH_SKILLS>): Project {
    const status = effectiveStatus(raw);
    return {
        ...raw,
        status,
        isPublished: status !== 'DRAFT',
        isFeatured: status === 'PRIMARY',
        galleryUrls: raw.galleryUrls ?? [],
        hiddenGalleryUrls: raw.hiddenGalleryUrls ?? [],
        caseStudy: mapCaseStudy(raw.caseStudy),
        skills: raw.skills.map(({ skill }) => skill),
    };
}

function requirePublished(isPublished: boolean) {
    if (!isPublished) throw new BadRequestError('Publica el proyecto antes de marcarlo como principal');
}

function resolveCreateStatus(data: Pick<ProjectWrite, 'status' | 'isPublished' | 'isFeatured'>): ProjectStatus {
    if (data.status !== undefined) {
        if (data.status === 'DRAFT' && data.isFeatured) {
            throw new BadRequestError('Publica el proyecto antes de marcarlo como principal');
        }
        return data.status;
    }
    if (data.isFeatured) {
        requirePublished(Boolean(data.isPublished));
        return 'PRIMARY';
    }
    return data.isPublished ? 'PUBLISHED' : 'DRAFT';
}

function resolveUpdateStatus(
    data: Pick<ProjectWrite, 'status' | 'isPublished' | 'isFeatured'>,
    current: { status: ProjectStatus; isPublished: boolean; isFeatured: boolean },
): ProjectStatus | undefined {
    const currentStatus = effectiveStatus(current);
    if (data.status !== undefined) {
        if (data.status === 'DRAFT' && data.isFeatured) {
            throw new BadRequestError('Publica el proyecto antes de marcarlo como principal');
        }
        return data.status;
    }
    if (data.isPublished === undefined && data.isFeatured === undefined) {
        return undefined;
    }
    if (data.isPublished === false) {
        return 'DRAFT';
    }
    if (data.isFeatured === true) {
        requirePublished(data.isPublished ?? (currentStatus !== 'DRAFT'));
        return 'PRIMARY';
    }
    if (data.isFeatured === false && currentStatus === 'PRIMARY') {
        return 'FEATURED';
    }
    if (data.isPublished === true && currentStatus === 'DRAFT') {
        return 'PUBLISHED';
    }
    return currentStatus;
}

async function lockPrimarySwitch<T>(change: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(async (tx) => {
        // Serialize primary-project switches against one another and publication changes.
        await tx.$executeRaw`LOCK TABLE "Project" IN SHARE ROW EXCLUSIVE MODE`;
        return change(tx);
    });
}

export class PrismaProjectRepository implements IProjectRepository {
    async findAll(includeDeleted: boolean = false): Promise<Project[]> {
        const rows = await prisma.project.findMany({
            where: { deletedAt: includeDeleted ? { not: null } : null },
            // PostgreSQL enum order: DRAFT < PUBLISHED < FEATURED < PRIMARY -> desc puts PRIMARY first, then FEATURED, PUBLISHED, DRAFT.
            orderBy: [{ status: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
            ...WITH_SKILLS,
        });
        return rows.map(mapProject);
    }

    async findById(id: string): Promise<Project | null> {
        const row = await prisma.project.findFirst({
            where: { id, deletedAt: null },
            include: {
                ...WITH_SKILLS.include,
                experiences: {
                    where: { experience: { deletedAt: null } },
                    orderBy: { experience: { startDate: 'desc' } },
                    select: {
                        note: true,
                        experience: { select: { id: true, role: true, company: true, startDate: true, endDate: true } },
                    },
                },
            },
        });
        if (!row) return null;
        const { experiences, ...project } = row;
        return { ...mapProject(project), experiences: experiences.map(({ experience, note }) => ({ ...experience, note })) };
    }

    async create(data: ProjectWrite): Promise<Project> {
        const { skillIds, caseStudy, galleryUrls, hiddenGalleryUrls, status: _s, isPublished: _p, isFeatured: _f, ...fields } = data;
        void _s; void _p; void _f;
        const resolvedStatus = resolveCreateStatus(data);
        const flags = statusToFlags(resolvedStatus);
        const input = {
            ...fields,
            ...flags,
            galleryUrls: normalizeGalleryUrls(galleryUrls) ?? [],
            hiddenGalleryUrls: normalizeGalleryUrls(hiddenGalleryUrls) ?? [],
            caseStudy: caseStudyForPrisma(caseStudy),
            skills: skillIds?.length
                ? { create: [...new Set(skillIds)].map((skillId) => ({ skillId })) }
                : undefined,
        };
        const create = (db: Prisma.TransactionClient) => db.project.create({ data: input, ...WITH_SKILLS });
        const row = resolvedStatus === 'PRIMARY'
            ? await lockPrimarySwitch(async (tx) => {
                await tx.project.updateMany({
                    where: { OR: [{ status: 'PRIMARY' }, { isFeatured: true }] },
                    data: { status: 'FEATURED', isFeatured: false },
                });
                return create(tx);
            })
            : await create(prisma);
        return mapProject(row);
    }

    async update(id: string, data: Partial<ProjectWrite>): Promise<Project | null> {
        const { skillIds, caseStudy, galleryUrls, hiddenGalleryUrls, status: _s, isPublished: _p, isFeatured: _f, ...fields } = data;
        void _s; void _p; void _f;
        const normalizedGallery = normalizeGalleryUrls(galleryUrls);
        const normalizedHidden = normalizeGalleryUrls(hiddenGalleryUrls);
        const touchesStatus = data.status !== undefined || data.isPublished !== undefined || data.isFeatured !== undefined;

        const applyUpdate = (db: Prisma.TransactionClient, nextStatus?: ProjectStatus) => db.project.update({
            where: { id, deletedAt: null },
            data: {
                ...fields,
                ...(nextStatus !== undefined ? statusToFlags(nextStatus) : {}),
                ...(normalizedGallery !== undefined ? { galleryUrls: normalizedGallery } : {}),
                ...(normalizedHidden !== undefined ? { hiddenGalleryUrls: normalizedHidden } : {}),
                caseStudy: caseStudyForPrisma(caseStudy),
                skills: skillIds === undefined ? undefined : {
                    deleteMany: {},
                    create: [...new Set(skillIds)].map((skillId) => ({ skillId })),
                },
            },
            ...WITH_SKILLS,
        });

        try {
            if (!touchesStatus) {
                const row = await applyUpdate(prisma);
                return row ? mapProject(row) : null;
            }

            const row = await lockPrimarySwitch(async (tx) => {
                const current = await tx.project.findUnique({
                    where: { id, deletedAt: null },
                    select: { status: true, isPublished: true, isFeatured: true },
                });
                if (!current) return null;
                const nextStatus = resolveUpdateStatus(data, current);
                if (nextStatus === 'PRIMARY') {
                    await tx.project.updateMany({
                        where: { id: { not: id }, OR: [{ status: 'PRIMARY' }, { isFeatured: true }] },
                        data: { status: 'FEATURED', isFeatured: false },
                    });
                }
                return applyUpdate(tx, nextStatus);
            });
            return row ? mapProject(row) : null;
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null;
            throw error;
        }
    }

    async delete(id: string): Promise<boolean> {
        const exists = await prisma.project.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.project.delete({ where: { id } });
        return true;
    }

    async softDelete(id: string): Promise<boolean> {
        return prisma.$transaction(async (tx) => {
            const existing = await tx.project.findFirst({
                where: { id, deletedAt: null },
                select: { status: true },
            });
            if (!existing) return false;
            await tx.project.update({
                where: { id },
                data: {
                    deletedAt: new Date(),
                    isFeatured: false,
                    ...(existing.status === 'PRIMARY' ? { status: 'FEATURED' } : {}),
                },
            });
            return true;
        });
    }

    async restore(id: string): Promise<boolean> {
        const exists = await prisma.project.findUnique({ where: { id } });
        if (!exists) return false;
        await prisma.project.update({ where: { id }, data: { deletedAt: null } });
        return true;
    }
}
