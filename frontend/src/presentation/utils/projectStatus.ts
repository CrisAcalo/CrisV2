import type { Project, ProjectStatus } from '../../domain/entities';

export const PROJECT_STATUS_OPTIONS: Array<{
  value: ProjectStatus;
  label: string;
  shortHint: string;
  tone: 'neutral' | 'success' | 'accent' | 'primary';
}> = [
  {
    value: 'DRAFT',
    label: 'Borrador',
    shortHint: 'Solo visible en el panel administrativo.',
    tone: 'neutral',
  },
  {
    value: 'PUBLISHED',
    label: 'Publicado',
    shortHint: 'Visible en el catálogo completo (/proyectos).',
    tone: 'success',
  },
  {
    value: 'FEATURED',
    label: 'Destacado',
    shortHint: 'Visible en la portada del portafolio y en /proyectos.',
    tone: 'accent',
  },
  {
    value: 'PRIMARY',
    label: 'Principal',
    shortHint: 'Encabeza la portada y /proyectos (el principal anterior pasa a Destacado).',
    tone: 'primary',
  },
];

export const PROJECT_STATUS_META: Record<ProjectStatus, (typeof PROJECT_STATUS_OPTIONS)[number]> = {
  DRAFT: PROJECT_STATUS_OPTIONS[0],
  PUBLISHED: PROJECT_STATUS_OPTIONS[1],
  FEATURED: PROJECT_STATUS_OPTIONS[2],
  PRIMARY: PROJECT_STATUS_OPTIONS[3],
};

export function resolveProjectStatus(
  project: Pick<Project, 'status' | 'isPublished' | 'isFeatured'>,
): ProjectStatus {
  if (project.status) return project.status;
  if (!project.isPublished) return 'DRAFT';
  return project.isFeatured ? 'PRIMARY' : 'FEATURED';
}

export function isProjectPublic(
  project: Pick<Project, 'status' | 'isPublished' | 'isFeatured' | 'deletedAt'>,
): boolean {
  if (project.deletedAt) return false;
  return resolveProjectStatus(project) !== 'DRAFT';
}

export function isProjectOnHome(
  project: Pick<Project, 'status' | 'isPublished' | 'isFeatured' | 'deletedAt'>,
): boolean {
  if (project.deletedAt) return false;
  const status = resolveProjectStatus(project);
  return status === 'PRIMARY' || status === 'FEATURED';
}
