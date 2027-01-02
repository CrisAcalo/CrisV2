import { Message } from '../../domain/entities';
import { axiosClient } from '../../infrastructure/api/axiosClient';

export type MessageHeader = Omit<Message, 'content'>;
export type InboxFilters = { deleted?: boolean; unread?: boolean; search?: string; page?: number; limit?: number };
export type InboxPage = {
    data: MessageHeader[];
    pagination: { page: number; limit: number; total: number; unread: number; pages: number };
};

export class MessageUseCase {
    static async getMessages({ search, ...params }: InboxFilters, signal: AbortSignal): Promise<InboxPage> {
        const { data } = search
            ? await axiosClient.post<InboxPage>('/messages/search', { search }, { params, signal })
            : await axiosClient.get<InboxPage>('/messages', { params, signal });
        return data;
    }

    static async getMessage(id: string, signal: AbortSignal): Promise<Message> {
        const { data } = await axiosClient.get<{ data: Message }>(`/messages/${id}`, { signal });
        return data.data;
    }

    static async markAsRead(id: string, isRead: boolean): Promise<void> {
        await axiosClient.patch(`/messages/${id}`, { isRead });
    }

    static async softDeleteMessage(id: string): Promise<void> {
        await axiosClient.patch(`/messages/${id}/soft-delete`);
    }

    static async restoreMessage(id: string): Promise<void> {
        await axiosClient.patch(`/messages/${id}/restore`);
    }

    static async hardDeleteMessage(id: string): Promise<void> {
        await axiosClient.delete(`/messages/${id}`);
    }
}
