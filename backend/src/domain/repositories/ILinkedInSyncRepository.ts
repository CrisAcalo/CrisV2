export type Section = 'experiences' | 'educations' | 'certificates';

export interface ImportRecord {
    title: string;
    organization: string;
    start: Date;
    end?: Date | null;
    description?: string | null;
    url?: string | null;
    skills: string[];
    externalId?: string;
}

export interface LocalRecord {
    id: string;
    title: string;
    organization: string;
    start: Date;
    archived: boolean;
}

export interface ImportChange {
    sourceKey: string;
    record: ImportRecord;
    target: string; // Existing local UUID or "create".
}

export interface ILinkedInSyncRepository {
    read(section: Section): Promise<{
        records: LocalRecord[];
        bindings: { sourceKey: string; recordId: string }[];
    }>;
    apply(section: Section, urn: string, changes: ImportChange[]): Promise<void>;
}
