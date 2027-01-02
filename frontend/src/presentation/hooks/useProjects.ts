import { invalidatePortfolio } from './invalidatePortfolio';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectUseCase } from '../../application/use-cases/ProjectUseCase';
import type { ProjectInput } from '../../application/use-cases/projectPayload';

export const useProjects = (includeDeleted = false) => {
    return useQuery({
        queryKey: ['projects', { deleted: includeDeleted }],
        queryFn: () => ProjectUseCase.getProjects(includeDeleted),
    });
};

export const useProject = (id: string) => {
    return useQuery({
        queryKey: ['project', id],
        queryFn: () => ProjectUseCase.getProject(id),
        enabled: !!id,
    });
};

export const useCreateProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (project: ProjectInput) => ProjectUseCase.createProject(project),
        onSuccess: () => invalidatePortfolio(queryClient, 'projects'),
    });
};

export const useUpdateProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<ProjectInput> }) => ProjectUseCase.updateProject(id, data),
        onSuccess: () => invalidatePortfolio(queryClient, 'projects'),
    });
};

export const useSoftDeleteProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => ProjectUseCase.softDeleteProject(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'projects'),
    });
};

export const useRestoreProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => ProjectUseCase.restoreProject(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'projects'),
    });
};

export const useHardDeleteProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => ProjectUseCase.hardDeleteProject(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'projects'),
    });
};
