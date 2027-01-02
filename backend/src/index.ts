import { env } from './config/env';
import { security } from './config/security';
import app from './app';
import { prisma } from './infrastructure/database/prisma/client';

const PORT = env.PORT || 4000;

// In local development, close the API when its Nodemon parent loses the IPC channel.
if (env.CRISV2_DEV_HOST && process.connected) {
    process.once('disconnect', () => process.exit(0));
}

const startServer = async () => {
    try {
        await prisma.$connect();
        console.log('✅ Conexión a la base de datos (PostgreSQL) establecida correctamente.');

        const server = app.listen({ port: Number(PORT), host: env.CRISV2_DEV_HOST }, () => {
            console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
            if (security.swaggerEnabled) {
                console.log(`📑 Swagger UI disponible en http://localhost:${PORT}/api-docs`);
            }
            const hasFullResend = Boolean(env.RESEND_API_KEY && env.RESEND_FROM && env.MAIL_TO);
            const hasAnyResend = Boolean(env.RESEND_API_KEY || env.RESEND_FROM || env.MAIL_TO);
            if (hasFullResend) {
                console.log(`✅ Avisos de contacto Resend activos (límite diario: ${security.contactEmailDailyLimit}).`);
            } else if (hasAnyResend) {
                console.warn('⚠️ Configuración de Resend incompleta: define RESEND_API_KEY, RESEND_FROM y MAIL_TO.');
            } else {
                console.info('ℹ️ Avisos de contacto Resend desactivados.');
            }
            if (env.TURNSTILE_SECRET) {
                console.log('🛡️ Verificación Cloudflare Turnstile activa.');
            } else if (process.env.NODE_ENV === 'production') {
                console.warn('⚠️ Formulario de contacto deshabilitado. Configura TURNSTILE_SECRET.');
            }
        });

        // Harden HTTP timeouts against Slowloris-style connection exhaustion.
        server.keepAliveTimeout = 65_000;
        server.headersTimeout = 66_000;
        server.requestTimeout = 30_000;
        server.maxRequestsPerSocket = 100;
    } catch {
        console.error('❌ Error al conectar con la base de datos.');
        process.exit(1);
    }
};

startServer();
