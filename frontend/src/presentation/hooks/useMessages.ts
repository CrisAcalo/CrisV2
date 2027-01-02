import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageUseCase, type InboxFilters } from '../../application/use-cases/MessageUseCase';
import type { Message } from '../../domain/entities';

export const MessageKeys = {
    lists: ['messages', 'list'] as const,
    detail: (id: string) => ['messages', 'detail', id] as const,
};

export function useMessages(filters: InboxFilters) {
    return useQuery({
        queryKey: [...MessageKeys.lists, filters],
        queryFn: ({ signal }) => MessageUseCase.getMessages(filters, signal),
        gcTime: 0,
        staleTime: 0,
    });
}

export function useMessage(id: string) {
    return useQuery({
        queryKey: MessageKeys.detail(id),
        queryFn: ({ signal }) => MessageUseCase.getMessage(id, signal),
        gcTime: 0,
        staleTime: 0,
    });
}

export function useMarkMessageAsRead() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
            MessageUseCase.markAsRead(id, isRead),
        onSuccess: (_, { id, isRead }) => {
            queryClient.setQueryData<Message>(MessageKeys.detail(id), message => message && { ...message, isRead });
            return queryClient.invalidateQueries({ queryKey: MessageKeys.lists });
        },
    });
}

export function useSoftDeleteMessage() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => MessageUseCase.softDeleteMessage(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: MessageKeys.lists }),
    });
}

export function useRestoreMessage() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => MessageUseCase.restoreMessage(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: MessageKeys.lists }),
    });
}

export function useHardDeleteMessage() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => MessageUseCase.hardDeleteMessage(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: MessageKeys.lists }),
    });
}
