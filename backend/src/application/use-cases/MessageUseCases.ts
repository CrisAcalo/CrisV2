import { IMessageRepository, NewMessage } from '../../domain/repositories/IMessageRepository';
import { ConflictError, NotFoundError } from '../../domain/errors/AppError';
import { Message } from '../../domain/entities';
import { sendContactEmail } from '../../infrastructure/services/EmailService';

export type CreateMessageDTO = NewMessage;
export type UpdateMessageDTO = Partial<CreateMessageDTO>;

export class MessageUseCases {
    constructor(private messageRepository: IMessageRepository) { }

    async getAllMessages(includeDeleted: boolean = false): Promise<Message[]> {
        return this.messageRepository.findAll(includeDeleted);
    }

    async getMessageById(id: string): Promise<Message> {
        const message = await this.messageRepository.findById(id);
        if (!message) throw new NotFoundError('Mensaje no encontrado');
        return message;
    }

    async createMessage(data: Omit<CreateMessageDTO, 'isRead'>, submissionId?: string) {
        const receipt = await this.messageRepository.create({ ...data, isRead: false }, submissionId);
        const { message } = receipt;
        if (!receipt.created) {
            if (message.senderName !== data.senderName || message.senderEmail !== data.senderEmail ||
                message.subject !== data.subject || message.content !== data.content) {
                throw new ConflictError('Este identificador corresponde a otro envío.', 'CONTACT_SUBMISSION_CONFLICT');
            }
            return { message, notification: receipt.notification ?? 'unknown' };
        }

        const notification = await sendContactEmail(message.id);
        if (submissionId) {
            try {
                await this.messageRepository.recordNotification(message.id, notification);
            } catch {
                // The message is committed. Never repeat a provider call with an uncertain outcome.
                console.warn('[Contact] Notification status unavailable', { messageId: message.id });
            }
        }
        return { message, notification };
    }

    async updateMessage(id: string, data: UpdateMessageDTO): Promise<Message> {
        const message = await this.messageRepository.update(id, data);
        if (!message) throw new NotFoundError('Mensaje no encontrado');
        return message;
    }

    async deleteMessage(id: string): Promise<void> {
        const deleted = await this.messageRepository.delete(id);
        if (!deleted) throw new NotFoundError('Mensaje no encontrado');
    }

    async softDeleteMessage(id: string): Promise<void> {
        const deleted = await this.messageRepository.softDelete(id);
        if (!deleted) throw new NotFoundError('Mensaje no encontrado');
    }

    async restoreMessage(id: string): Promise<void> {
        const restored = await this.messageRepository.restore(id);
        if (!restored) throw new NotFoundError('Mensaje no encontrado');
    }
}
