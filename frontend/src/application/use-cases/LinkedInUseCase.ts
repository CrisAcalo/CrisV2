import { axiosClient } from '../../infrastructure/api/axiosClient';

export type LinkedInSection = 'experiences' | 'educations' | 'certificates';

interface Entry {
    title: string;
    organization: string;
    start: string;
}

export interface LinkedInPreview {
    previewId: string;
    quota?: number;
    warnings: string[];
    targets: (Entry & { id: string; archived: boolean })[];
    items: (Entry & {
        end?: string | null;
        description?: string | null;
        url?: string | null;
        skills: string[];
        known: boolean;
        suggestedId: string | null;
    })[];
}

interface Confirmation {
    section: LinkedInSection;
    previewId: string;
    selections: { index: number; target: string }[];
}

export class LinkedInUseCase {
    static async preview(section: LinkedInSection) {
        const { data } = await axiosClient.post<{ data: LinkedInPreview }>(`/admin/linkedin/preview/${section}`);
        return data.data;
    }

    static async confirm({ section, ...body }: Confirmation) {
        const { data } = await axiosClient.post<{ data: { created: number; linked: number } }>(
            `/admin/linkedin/sync/${section}`, body,
        );
        return data.data;
    }
}
