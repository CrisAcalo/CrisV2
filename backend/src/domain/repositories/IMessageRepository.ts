import { Message } from '../entities';

export type ContactNotificationStatus = 'accepted' | 'failed' | 'disabled';
export type NewMessage = Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export type MessageReceipt =
    | { created: true; message: Message }
    | { created: false; message: Message; notification: ContactNotificationStatus | null };

export type MessageHeader = Omit<Message, 'content' | 'updatedAt'>;
export type InboxFilters = { page: number; limit: number; deleted: boolean; unread: boolean; search?: string };
export type InboxPage = {
    data: MessageHeader[];
    pagination: { page: number; limit: number; total: number; unread: number; pages: number };
};

export interface IMessageRepository {
    findPage(filters: InboxFilters): Promise<InboxPage>;
    findById(id: string): Promise<Message | null>;
    create(data: NewMessage, submissionId?: string): Promise<MessageReceipt>;
    recordNotification(messageId: string, notification: ContactNotificationStatus): Promise<void>;
    update(id: string, data: Pick<Message, 'isRead'>): Promise<boolean>;
    delete(id: string): Promise<boolean>;
    softDelete(id: string): Promise<boolean>;
    restore(id: string): Promise<boolean>;
}
