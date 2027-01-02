import { Skill } from '../entities';

export type SkillRelations = {
    projectIds?: string[];
    experienceIds?: string[];
    educationIds?: string[];
};

export type SkillWrite = SkillRelations & {
    name: string;
    isFromLinkedIn?: boolean;
    isPublic?: boolean;
};

export interface ISkillRepository {
    findAll(includeDeleted?: boolean): Promise<Skill[]>;
    findById(id: string): Promise<Skill | null>;
    findByNormalizedName(normalizedName: string): Promise<Skill | null>;
    create(data: SkillWrite & { normalizedName: string }): Promise<Skill>;
    update(id: string, data: Partial<SkillWrite>): Promise<Skill | null>;
    delete(id: string): Promise<boolean>;
    softDelete(id: string): Promise<boolean>;
    restore(id: string): Promise<boolean>;
    /**
     * For each name in the list: normalize it, find existing or create, and return the array.
     * Never deletes existing skills.
     */
    upsertMany(names: string[], isFromLinkedIn?: boolean): Promise<Skill[]>;
}
