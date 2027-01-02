import { prisma } from './client';
import { Prisma } from '@prisma/client';
import { ContactNotificationStatus, IMessageRepository, MessageReceipt, NewMessage } from '../../../domain/repositories/IMessageRepository';
import { Message } from '../../../domain/entities';

export class PrismaMessageRepository implements IMessageRepository {
    async findAll(includeDeleted: boolean = false): Promise<Message[]> {
        return prisma.message.findMany({
            where: { deletedAt: includeDeleted ? { not: null } : null },
            orderBy: { createdAt: 'desc' }
        });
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

    async update(id: string, data: Partial<Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>): Promise<Message | null> {
        const exists = await this.findById(id);
        if (!exists) return null;

        return prisma.message.update({
            where: { id },
            data
        });
    }

    async delete(id: string): Promise<boolean> {
        const exists = await prisma.message.findUnique({ where: { id } });
        if (!exists) return false;

        await prisma.message.delete({
            where: { id }
        });
        return true;
    }

    async softDelete(id: string): Promise<boolean> {
        const exists = await this.findById(id);
        if (!exists) return false;

        await prisma.message.update({
            where: { id },
            data: { deletedAt: new Date() }
        });
        return true;
    }

    async restore(id: string): Promise<boolean> {
        const exists = await prisma.message.findUnique({ where: { id } });
        if (!exists) return false;

        await prisma.message.update({
            where: { id },
            data: { deletedAt: null }
        });
        return true;
    }
}
