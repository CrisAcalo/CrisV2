import { z } from 'zod';

export const linkedInPreviewSchema = z.object({
    params: z.object({ section: z.enum(['experiences', 'educations', 'certificates']) }),
});

export const syncLinkedInSchema = linkedInPreviewSchema.extend({
    body: z.strictObject({
        previewId: z.string().uuid(),
        selections: z.array(z.strictObject({
            index: z.number().int().min(0).max(199),
            target: z.union([z.literal('create'), z.string().uuid()]),
        })).min(1).max(200),
    }),
});
