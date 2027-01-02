import { Message } from '../entities';

export type ContactNotificationStatus = 'accepted' | 'failed' | 'disabled';
export type NewMessage = Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export type MessageReceipt =
    | { created: true; message: Message }
    | { created: false; message: Message; notification: ContactNotificationStatus | null };

export interface IMessageRepository {
    findAll(includeDeleted?: boolean): Promise<Message[]>;
    findById(id: string): Promise<Message | null>;
    create(data: NewMessage, submissionId?: string): Promise<MessageReceipt>;
    recordNotification(messageId: string, notification: ContactNotificationStatus): Promise<void>;
    update(id: string, data: Partial<Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>): Promise<Message | null>;
    delete(id: string): Promise<boolean>;
    softDelete(id: string): Promise<boolean>;
    restore(id: string): Promise<boolean>;
}
