import express from 'express';
import cors from 'cors';
import * as swaggerUi from 'swagger-ui-express';
import { errorHandler } from './infrastructure/web/middlewares/errorHandler';
import { swaggerSpec } from './config/swagger';
import { security } from './config/security';
import { apiSecurity } from './infrastructure/web/middlewares/apiSecurity';
import { apiRateLimit, apiWriteRateLimit, contactBurstRateLimit, contactRateLimit } from './infrastructure/web/middlewares/rateLimits';
import authRoutes from './infrastructure/web/routes/auth.routes';
import linkedinRoutes from './infrastructure/web/routes/linkedin.routes';
import projectRoutes from './infrastructure/web/routes/project.routes';
import experienceRoutes from './infrastructure/web/routes/experience.routes';
import educationRoutes from './infrastructure/web/routes/education.routes';
import certificateRoutes from './infrastructure/web/routes/certificate.routes';
import messageRoutes from './infrastructure/web/routes/message.routes';
import settingsRoutes from './infrastructure/web/routes/settings.routes';
import skillRoutes from './infrastructure/web/routes/skill.routes';
import { authGuard, requireRole } from './infrastructure/web/middlewares/authGuard';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', security.trustProxyHops);

app.use(apiSecurity);
app.use(cors({
    origin: (origin, callback) => callback(null, origin !== undefined && security.allowedOrigins.has(origin)),
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Request-ID', 'RateLimit', 'RateLimit-Policy', 'Retry-After'],
    maxAge: 600,
}));
app.use('/api', apiRateLimit);
app.use('/api', apiWriteRateLimit);
app.post('/api/messages', contactBurstRateLimit, contactRateLimit);
app.use(express.json({ limit: '16kb', inflate: false }));

if (security.swaggerEnabled) {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.get('/api/health', (_req, res) => {
    const revision = process.env.RENDER_GIT_COMMIT;
    if (revision && /^[a-f0-9]{40}$/i.test(revision)) res.set('X-Revision', revision.slice(0, 12));
    res.set('Cache-Control', 'no-store');
    res.json({ status: 'OK', message: 'Backend Portfolio funcionando correctamente 🚀' });
});

// === RUTAS AQUI ===
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/experiences', experienceRoutes);
app.use('/api/educations', educationRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/skills', skillRoutes);

// Rutas protegidas (Dashboard / Admin)
app.use('/api/admin/linkedin', authGuard, requireRole('ADMIN'), linkedinRoutes);
app.use('/api/admin/settings', authGuard, requireRole('ADMIN'), settingsRoutes);

// Middleware manejador de errores global al final de la definición de rutas
app.use(errorHandler);

export default app;
