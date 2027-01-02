import { Experience } from '../entities';

export type ExperienceWrite = Omit<Experience, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'skills' | 'projects'> & {
    skillIds?: string[];
    projectLinks?: { projectId: string; note?: string | null }[];
};

export interface IExperienceRepository {
    findAll(includeDeleted?: boolean): Promise<Experience[]>;
    findById(id: string): Promise<Experience | null>;
    create(data: ExperienceWrite): Promise<Experience>;
    update(id: string, data: Partial<ExperienceWrite>): Promise<Experience | null>;
    delete(id: string): Promise<boolean>;
    softDelete(id: string): Promise<boolean>;
    restore(id: string): Promise<boolean>;
}
