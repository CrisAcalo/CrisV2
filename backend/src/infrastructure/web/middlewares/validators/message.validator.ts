import { z } from 'zod';

const flag = z.enum(['true', 'false']).default('false').transform(value => value === 'true');
const positive = z.string().regex(/^[1-9]\d*$/).transform(Number);
export const inboxQuery = z.object({
    page: positive.pipe(z.number().max(1_000_000)).default(1),
    limit: positive.pipe(z.number().max(50)).default(10),
    unread: flag,
    deleted: flag,
}).strict();

export const searchMessagesSchema = z.object({
    body: z.object({ search: z.string().trim().min(1).max(200) }).strict(),
});

export const createMessageSchema = z.object({
    body: z.object({
        senderName: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
        senderEmail: z.string().trim().email('Correo electrónico no válido').max(254),
        subject: z.string().trim().min(5, 'El asunto debe tener al menos 5 caracteres').max(200),
        content: z.string().trim().min(10, 'El mensaje debe tener al menos 10 caracteres').max(1000),
        submissionId: z.string().uuid().optional(),
        website: z.string().max(200).optional(),
        turnstileToken: z.string().max(2048).optional(),
        'cf-turnstile-response': z.string().max(2048).optional(),
    })
});

export const updateMessageSchema = z.object({
    body: z.object({
        isRead: z.boolean()
    }),
    params: z.object({
        id: z.string().uuid('ID de mensaje no válido')
    })
});

export const getMessageByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de mensaje no válido')
    })
});

export const deleteMessageSchema = z.object({
    params: z.object({
        id: z.string().uuid('ID de mensaje no válido')
    })
});
