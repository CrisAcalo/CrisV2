import { prisma } from './client';
import { Prisma } from '@prisma/client';
import { ContactNotificationStatus, IMessageRepository, InboxFilters, InboxPage, MessageHeader, MessageReceipt, NewMessage } from '../../../domain/repositories/IMessageRepository';
import { Message } from '../../../domain/entities';

// Preserve accent-insensitive Spanish search without installing a database extension.
function folded(value: Prisma.Sql) {
    return Prisma.sql`lower(translate(${value}, 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiouun'))`;
}

export class PrismaMessageRepository implements IMessageRepository {
    async findPage(filters: InboxFilters): Promise<InboxPage> {
        const { deleted, search, limit } = filters;
        const folder = deleted ? Prisma.sql`"deletedAt" IS NOT NULL` : Prisma.sql`"deletedAt" IS NULL`;
        const fields = Prisma.sql`concat_ws(' ', "senderName", "senderEmail", subject, content)`;
        const match = search
            ? Prisma.sql`AND strpos(${folded(fields)}, ${folded(Prisma.sql`${search}::text`)}) > 0`
            : Prisma.empty;
        const where = Prisma.sql`WHERE ${folder} ${match}`;
        const order = deleted ? Prisma.sql`"deletedAt" DESC` : Prisma.sql`"createdAt" DESC`;

        return prisma.$transaction(async tx => {
            const [counts] = await tx.$queryRaw<{ total: number; unread: number }[]>`
                SELECT count(*)::int AS total, (count(*) FILTER (WHERE NOT "isRead"))::int AS unread
                FROM "Message" ${where}`;
            const total = filters.unread ? counts.unread : counts.total;
            const pages = Math.max(1, Math.ceil(total / limit));
            const page = Math.min(filters.page, pages);
            const data = await tx.$queryRaw<MessageHeader[]>`
                SELECT id, "senderName", "senderEmail", subject, "isRead", "createdAt", "deletedAt"
                FROM "Message" ${where} ${filters.unread ? Prisma.sql`AND NOT "isRead"` : Prisma.empty}
                ORDER BY ${order}, id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
            return { data, pagination: { page, limit, total, unread: counts.unread, pages } };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    }

    async findById(id: string): Promise<Message | null> {
        return prisma.message.findFirst({
            where: { id, deletedAt: null }
        });
    }

    async create(data: NewMessage, submissionId?: string): Promise<MessageReceipt> {
        try {
            // A conflicting key rolls back the entire nested write, including the message.
            const message = await prisma.message.create({
                data: { ...data, submission: submissionId ? { create: { id: submissionId } } : undefined },
            });
            return { created: true, message };
        } catch (error) {
            if (!submissionId || !(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
            const receipt = await prisma.contactSubmission.findUnique({
                where: { id: submissionId }, include: { message: true },
            });
            if (!receipt) throw error;
            return { created: false, message: receipt.message, notification: receipt.notification };
        }
    }

    async recordNotification(messageId: string, notification: ContactNotificationStatus): Promise<void> {
        await prisma.contactSubmission.update({ where: { messageId }, data: { notification } });
    }

    async update(id: string, data: Pick<Message, 'isRead'>): Promise<boolean> {
        const result = await prisma.message.updateMany({ where: { id, deletedAt: null }, data });
        return result.count === 1;
    }

    async delete(id: string): Promise<boolean> {
        const result = await prisma.message.deleteMany({ where: { id, deletedAt: { not: null } } });
        return result.count === 1;
    }

    async softDelete(id: string): Promise<boolean> {
        const result = await prisma.message.updateMany({
            where: { id, deletedAt: null },
            data: { deletedAt: new Date() }
        });
        return result.count === 1;
    }

    async restore(id: string): Promise<boolean> {
        const result = await prisma.message.updateMany({
            where: { id, deletedAt: { not: null } },
            data: { deletedAt: null }
        });
        return result.count === 1;
    }
}
