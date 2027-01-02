import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { SkillUseCase, CreateSkillDTO, UpdateSkillDTO } from '../../application/use-cases/SkillUseCase';
import { getApiErrorCode } from '../utils/apiErrors';

function invalidateSkillQueries(client: QueryClient, data: UpdateSkillDTO) {
    const keys = ['skills', 'skill'];
    const changesLabels = data.name !== undefined || data.isPublic !== undefined;
    if (changesLabels || data.projectIds) keys.push('projects', 'project');
    if (changesLabels || data.experienceIds) keys.push('experiences');
    if (changesLabels || data.educationIds) keys.push('educations');
    return Promise.all(keys.map(key => client.invalidateQueries({ queryKey: [key] })));
}

export const useSkills = (includeDeleted = false) => {
    return useQuery({
        queryKey: ['skills', { deleted: includeDeleted }],
        queryFn: () => SkillUseCase.getSkills(includeDeleted),
    });
};

export const useSkill = (id: string) => {
    return useQuery({
        queryKey: ['skill', id],
        queryFn: () => SkillUseCase.getSkillById(id),
        enabled: !!id,
    });
};

export const useCreateSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (skill: CreateSkillDTO) => SkillUseCase.createSkill(skill),
        onSettled: (_, error, data) => {
            if (!error || getApiErrorCode(error) === 'SKILL_RELATION_CONFLICT') {
                return invalidateSkillQueries(queryClient, data);
            }
        },
    });
};

export const useUpdateSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateSkillDTO }) =>
            SkillUseCase.updateSkill(id, data),
        onSettled: (_, error, { data }) => {
            if (!error || getApiErrorCode(error) === 'SKILL_RELATION_CONFLICT') {
                return invalidateSkillQueries(queryClient, data);
            }
        },
    });
};

export const useSoftDeleteSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.softDeleteSkill(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['skills'] });
        },
    });
};

export const useRestoreSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.restoreSkill(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['skills'] });
        },
    });
};

export const useHardDeleteSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.hardDeleteSkill(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['skills'] });
        },
    });
};
