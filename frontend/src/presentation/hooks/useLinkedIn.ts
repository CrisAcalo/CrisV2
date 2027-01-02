import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LinkedInUseCase } from '../../application/use-cases/LinkedInUseCase';
import { getApiErrorMessage } from '../utils/apiErrors';

export const useSyncLinkedIn = () => {
    const client = useQueryClient();
    const preview = useMutation({
        mutationFn: LinkedInUseCase.preview,
        retry: false,
        onError: error => toast.error(getApiErrorMessage(error, 'No se pudo consultar LinkedIn.')),
    });
    const confirm = useMutation({
        mutationFn: LinkedInUseCase.confirm,
        retry: false,
        onSuccess: ({ created, linked }, { section }) => {
            for (const key of [section, 'skills', 'skill']) {
                void client.invalidateQueries({ queryKey: [key] });
            }
            toast.success(`Importación completada. Registros nuevos: ${created}. Vinculados: ${linked}.`);
        },
    });

    return { preview, confirm };
};
