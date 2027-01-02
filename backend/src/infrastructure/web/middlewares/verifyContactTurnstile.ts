import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { verifyTurnstileToken } from '../../services/TurnstileService';

export const rejectContactHoneypot: RequestHandler = (req, res, next) => {
    const website = req.body?.website;
    if (typeof website === 'string' && website.trim().length > 0) {
        console.info(JSON.stringify({
            event: 'contact_honeypot_triggered',
            requestId: res.getHeader('X-Request-ID'),
        }));
        res.status(201).json({
            status: 'success',
            data: { id: randomUUID() },
            notification: 'disabled',
        });
        return;
    }
    next();
};

export const verifyContactTurnstile: RequestHandler = async (req, res, next) => {
    const token = req.body?.turnstileToken ?? req.body?.['cf-turnstile-response'];
    const result = await verifyTurnstileToken(token, req.ip);
    if (!result.ok) {
        if (result.code === 'CONTACT_UNAVAILABLE') {
            res.status(503).json({
                status: 'error',
                code: result.code,
                message: 'El formulario no está disponible. Usa el correo directo o LinkedIn.',
            });
            return;
        }
        res.status(403).json({
            status: 'error',
            code: result.code,
            message: result.code === 'TURNSTILE_REQUIRED'
                ? 'Completa la verificación de seguridad antes de enviar.'
                : 'No pudimos validar la verificación de seguridad. Intenta de nuevo.',
        });
        return;
    }
    next();
};
