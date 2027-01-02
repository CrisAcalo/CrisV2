import type { QueryClient } from '@tanstack/react-query';

const dependencies = {
    projects: ['projects', 'project', 'experiences', 'skills', 'skill'],
    experiences: ['experiences', 'projects', 'project', 'skills', 'skill'],
    educations: ['educations', 'skills', 'skill'],
    skills: ['skills', 'skill', 'projects', 'project', 'experiences', 'educations'],
    certificates: ['certificates'],
} as const;

export function invalidatePortfolio(client: QueryClient, resource: keyof typeof dependencies) {
    // A newly opened editor must not initialize its form with a stale, inactive list.
    return Promise.all(dependencies[resource].map(key => {
        client.removeQueries({ queryKey: [key], type: 'inactive' });
        return client.invalidateQueries({ queryKey: [key] });
    }));
}
