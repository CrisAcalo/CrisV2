import { invalidatePortfolio } from './invalidatePortfolio';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SkillUseCase, CreateSkillDTO, UpdateSkillDTO } from '../../application/use-cases/SkillUseCase';
import { getApiErrorCode } from '../utils/apiErrors';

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
        onSettled: (_, error) => {
            if (!error || getApiErrorCode(error) === 'SKILL_RELATION_CONFLICT') {
                return invalidatePortfolio(queryClient, 'skills');
            }
        },
    });
};

export const useUpdateSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateSkillDTO }) =>
            SkillUseCase.updateSkill(id, data),
        onSettled: (_, error) => {
            if (!error || getApiErrorCode(error) === 'SKILL_RELATION_CONFLICT') {
                return invalidatePortfolio(queryClient, 'skills');
            }
        },
    });
};

export const useSoftDeleteSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.softDeleteSkill(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'skills'),
    });
};

export const useRestoreSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.restoreSkill(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'skills'),
    });
};

export const useHardDeleteSkill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => SkillUseCase.hardDeleteSkill(id),
        onSuccess: () => invalidatePortfolio(queryClient, 'skills'),
    });
};
