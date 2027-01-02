import { Prisma } from '@prisma/client';
import { BadRequestError } from '../../../domain/errors/AppError';

type Period = { startDate: Date; endDate: Date | null };

// Serialize partial edits so the date we did not receive cannot change before the write.
export async function lockHistoryEntry(tx: Prisma.TransactionClient, table: 'Experience' | 'Education',
    id: string, patch: Partial<Period>) {
    const model = table === 'Experience' ? Prisma.sql`"Experience"` : Prisma.sql`"Education"`;
    const [current] = await tx.$queryRaw<Period[]>`
        SELECT "startDate", "endDate" FROM ${model} WHERE id = ${id} AND "deletedAt" IS NULL FOR UPDATE
    `;
    if (!current) return false;
    const start = patch.startDate ?? current.startDate;
    const end = patch.endDate === undefined ? current.endDate : patch.endDate;
    if (end && new Date(start).getTime() > new Date(end).getTime()) {
        throw new BadRequestError('La fecha de inicio no puede ser posterior a la fecha de fin');
    }
    return true;
}
