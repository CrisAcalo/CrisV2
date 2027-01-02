import type { ImportRecord, Section } from '../../domain/repositories/ILinkedInSyncRepository';

export interface ILinkedInService {
    fetch(section: Section, urn: string): Promise<{ records: ImportRecord[]; warnings: string[]; quota?: number }>;
}
