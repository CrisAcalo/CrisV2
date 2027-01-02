import { z } from 'zod';

const relationIds = z.array(z.string().uuid()).optional();
const relations = z.strictObject({
    projectIds: relationIds,
    experienceIds: relationIds,
    educationIds: relationIds,
});

export const createSkillSchema = z.object({
    body: z.object({
        ...relations.shape,
        name: z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'Nombre demasiado largo'),
        isFromLinkedIn: z.boolean().optional(),
        isPublic: z.boolean().optional(),
    })
});

export const updateSkillSchema = z.object({
    body: z.object({
        ...relations.shape,
        name: z.string().trim().min(1, 'El nombre es obligatorio').max(100).optional(),
        isFromLinkedIn: z.boolean().optional(),
        isPublic: z.boolean().optional(),
    }),
    params: z.object({
        id: z.string().uuid('ID de skill no válido')
    })
});

export const getSkillByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de skill no válido')
    })
});

export const updateSkillRelationsSchema = getSkillByIdSchema.extend({
    body: relations.refine(data => Object.keys(data).length > 0, 'Selecciona al menos un grupo de vínculos'),
});

export const deleteSkillSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de skill no válido')
    })
});
