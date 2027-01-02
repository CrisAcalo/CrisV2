import type { ProjectCaseStudy, ProjectStatus } from '../../domain/entities';

type ProjectFields = {
  title: string;
  description: string;
  imageUrl: string;
  galleryUrls: string[];
  hiddenGalleryUrls: string[];
  repoUrl: string;
  liveUrl: string;
  skillIds: string[];
  status: ProjectStatus;
  caseStudy: Required<ProjectCaseStudy>;
};

// The live counter receives raw fields. Submission receives trimmed fields from Zod.
export function projectPayload(fields: ProjectFields, includeStatus: boolean) {
  const urls = [...new Set(fields.galleryUrls.map(url => url.trim()).filter(Boolean))];
  const hidden = new Set(fields.hiddenGalleryUrls.map(url => url.trim()));
  const image = (url: string) => hidden.has(url) ? { url, hidden: true } : { url };
  const cover = fields.imageUrl.trim();
  const index = urls.indexOf(cover);
  const caseStudy = Object.fromEntries(Object.entries(fields.caseStudy)
    .map(([key, value]) => [key, value.trim()])
    .filter(([, value]) => value));

  return {
    title: fields.title.trim(),
    description: fields.description.trim(),
    media: {
      gallery: urls.map(image),
      cover: index >= 0 ? index : cover ? image(cover) : null,
    },
    repoUrl: fields.repoUrl.trim() || null,
    liveUrl: fields.liveUrl.trim() || null,
    skillIds: fields.skillIds,
    // Omit unchanged status so unrelated edits cannot undo a primary switch.
    ...(includeStatus ? { status: fields.status } : {}),
    caseStudy: Object.keys(caseStudy).length ? caseStudy : null,
  };
}

export type ProjectInput = ReturnType<typeof projectPayload>;
