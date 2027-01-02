import { z } from 'zod';

const LOCAL_PROJECT_IMAGE_PATTERN = /^\/projects\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/i;
export const MAX_PROJECT_GALLERY_ITEMS = 30;
export const projectStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'FEATURED', 'PRIMARY']);

function isValidProjectImageUrl(value: string): boolean {
    if (LOCAL_PROJECT_IMAGE_PATTERN.test(value)) return true;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
        return false;
    }
}

const projectImageUrl = z
    .string()
    .trim()
    .refine(isValidProjectImageUrl, 'URL de imagen no válida (usa https://, http:// o /projects/<slug>/<archivo>.webp)');

const galleryUrls = z
    .array(projectImageUrl)
    .max(MAX_PROJECT_GALLERY_ITEMS, `Máximo ${MAX_PROJECT_GALLERY_ITEMS} imágenes en la galería`);

const hiddenGalleryUrls = z
    .array(projectImageUrl)
    .max(MAX_PROJECT_GALLERY_ITEMS, `Máximo ${MAX_PROJECT_GALLERY_ITEMS} imágenes ocultas`);

const mediaImage = z.strictObject({ url: projectImageUrl, hidden: z.boolean().optional() });
const mediaSchema = z.strictObject({
    gallery: z.array(mediaImage).max(MAX_PROJECT_GALLERY_ITEMS),
    cover: z.union([z.number().int().nonnegative(), mediaImage]).nullable(),
}).refine(({ gallery, cover }) => typeof cover !== 'number' || cover < gallery.length, {
    path: ['cover'], message: 'La portada debe existir en la galería',
}).refine(({ gallery, cover }) => {
    const urls = gallery.map(item => item.url);
    if (cover !== null && typeof cover !== 'number') urls.push(cover.url);
    return new Set(urls).size === urls.length;
}, { message: 'Cada imagen debe aparecer una sola vez' });

const mediaFields = z.object({
    media: mediaSchema.optional(),
    imageUrl: projectImageUrl.optional().nullable(),
    galleryUrls: galleryUrls.optional(),
    hiddenGalleryUrls: hiddenGalleryUrls.optional(),
});

// Expand references within this write only, never against an earlier gallery order.
function expandMedia<T extends z.infer<typeof mediaFields>>({ media, ...fields }: T, ctx: z.RefinementCtx) {
    if (!media) return fields;
    if (fields.imageUrl !== undefined || fields.galleryUrls !== undefined || fields.hiddenGalleryUrls !== undefined) {
        ctx.addIssue({ code: 'custom', path: ['media'], message: 'Usa un solo formato de imágenes' });
        return z.NEVER;
    }
    const { gallery, cover } = media;
    const hidden = gallery.filter(item => item.hidden).map(item => item.url);
    if (typeof cover !== 'number' && cover?.hidden) hidden.push(cover.url);
    if (hidden.length > MAX_PROJECT_GALLERY_ITEMS) {
        ctx.addIssue({ code: 'custom', path: ['media'], message: 'Máximo 30 imágenes ocultas' });
        return z.NEVER;
    }
    return {
        ...fields,
        imageUrl: typeof cover === 'number' ? gallery[cover].url : cover?.url ?? null,
        galleryUrls: gallery.map(item => item.url),
        hiddenGalleryUrls: hidden,
    };
}

const caseStudyText = z.string().trim().min(1).max(1500).optional();
const caseStudy = z.object({
    problem: caseStudyText,
    contribution: caseStudyText,
    decision: caseStudyText,
    outcome: caseStudyText,
}).nullable().optional();

export const createProjectSchema = z.object({
    body: z.object({
        title: z.string().min(1, 'El título es obligatorio'),
        description: z.string().default(''),
        ...mediaFields.shape,
        skillIds: z.array(z.string().uuid()).optional().default([]),
        repoUrl: z.string().url('URL de repositorio no válida').optional().nullable(),
        liveUrl: z.string().url('URL en vivo no válida').optional().nullable(),
        status: projectStatusSchema.optional(),
        isPublished: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        caseStudy,
    }).transform(expandMedia)
});

export const updateProjectSchema = z.object({
    body: z.object({
        title: z.string().min(1, 'El título es obligatorio').optional(),
        description: z.string().optional(),
        ...mediaFields.shape,
        skillIds: z.array(z.string().uuid()).optional(),
        repoUrl: z.string().url('URL de repositorio no válida').optional().nullable(),
        liveUrl: z.string().url('URL en vivo no válida').optional().nullable(),
        status: projectStatusSchema.optional(),
        isPublished: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        caseStudy,
    }).transform(expandMedia),
    params: z.object({
        id: z.string().uuid('ID de proyecto no válido')
    })
});

export const getProjectByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de proyecto no válido')
    })
});

export const deleteProjectSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de proyecto no válido')
    })
});
