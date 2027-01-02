import { rateLimit } from 'express-rate-limit';
import { security } from '../../../config/security';

export const apiRateLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: security.apiRateLimitPerMin,
    identifier: 'api-ip',
    skip: (req) => req.path === '/health' || req.path === '/api/health',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many requests. Please slow down.' },
});

export const apiWriteRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    identifier: 'api-write-ip',
    skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ||
        (req.method === 'POST' && req.path === '/messages/search'),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many write requests. Try again later.' },
});

export const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    identifier: 'login-ip',
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many login attempts. Try again later.' },
});

export const contactBurstRateLimit = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 3,
    identifier: 'contact-burst-ip',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many messages in a short time. Try again later.' },
});

export const contactRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    identifier: 'contact-hour-ip',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many messages. Try again later.' },
});
