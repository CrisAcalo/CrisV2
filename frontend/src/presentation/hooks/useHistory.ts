import { invalidatePortfolio } from './invalidatePortfolio';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ExperienceUseCase, EducationUseCase, type ExperienceInput } from '../../application/use-cases/HistoryUseCase';
import { Education } from '../../domain/entities';

// ─── EXPERIENCE ──────────────────────────────────────────────────────────────

export const useExperiences = (includeDeleted = false) => {
    return useQuery({
        queryKey: ['experiences', { includeDeleted }],
        queryFn: () => ExperienceUseCase.getExperiences(includeDeleted),
    });
};

export const useCreateExperience = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ExperienceUseCase.createExperience,
        onSuccess: () => invalidatePortfolio(qc, 'experiences'),
    });
};

export const useUpdateExperience = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<ExperienceInput> }) => ExperienceUseCase.updateExperience(id, data),
        onSuccess: () => invalidatePortfolio(qc, 'experiences'),
    });
};

export const useSoftDeleteExperience = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ExperienceUseCase.softDeleteExperience,
        onSuccess: () => invalidatePortfolio(qc, 'experiences'),
    });
};

export const useRestoreExperience = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ExperienceUseCase.restoreExperience,
        onSuccess: () => invalidatePortfolio(qc, 'experiences'),
    });
};

export const useHardDeleteExperience = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ExperienceUseCase.hardDeleteExperience,
        onSuccess: () => invalidatePortfolio(qc, 'experiences'),
    });
};

// ─── EDUCATION ───────────────────────────────────────────────────────────────

export const useEducations = (includeDeleted = false) => {
    return useQuery({
        queryKey: ['educations', { includeDeleted }],
        queryFn: () => EducationUseCase.getEducations(includeDeleted),
    });
};

export const useCreateEducation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: EducationUseCase.createEducation,
        onSuccess: () => invalidatePortfolio(qc, 'educations'),
    });
};

export const useUpdateEducation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<Omit<Education, 'id'>> }) => EducationUseCase.updateEducation(id, data),
        onSuccess: () => invalidatePortfolio(qc, 'educations'),
    });
};

export const useSoftDeleteEducation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: EducationUseCase.softDeleteEducation,
        onSuccess: () => invalidatePortfolio(qc, 'educations'),
    });
};

export const useRestoreEducation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: EducationUseCase.restoreEducation,
        onSuccess: () => invalidatePortfolio(qc, 'educations'),
    });
};

export const useHardDeleteEducation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: EducationUseCase.hardDeleteEducation,
        onSuccess: () => invalidatePortfolio(qc, 'educations'),
    });
};
