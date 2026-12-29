import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { env } from '../src/config/env';
import { prisma } from '../src/infrastructure/database/prisma/client';
import { sendContactEmail } from '../src/infrastructure/services/EmailService';

async function main() {
    const missing: string[] = [];
    if (!env.RESEND_API_KEY) missing.push('RESEND_API_KEY');
    if (!env.RESEND_FROM) missing.push('RESEND_FROM');
    if (!env.MAIL_TO) missing.push('MAIL_TO');

    if (missing.length > 0) {
        console.error(`❌ Configuración de Resend incompleta. Faltan: ${missing.join(', ')}`);
        process.exitCode = 1;
        return;
    }

    const testId = `cli-verify-${randomUUID()}`;
    console.info(`📧 Enviando correo de prueba vía Resend (idempotency: portfolio-contact/${testId})...`);
    const status = await sendContactEmail(testId);

    if (status === 'accepted') {
        console.info('✅ Resend aceptó el correo de prueba. Revisa tu bandeja de entrada.');
    } else if (status === 'disabled') {
        console.warn('⚠️ Envío desactivado (revisa CONTACT_EMAIL_DAILY_LIMIT o si se alcanzó el cupo diario).');
        process.exitCode = 1;
    } else {
        console.error('❌ Falló el envío del correo de prueba. Revisa los logs de [EmailService] y que MAIL_TO coincida con el correo verificado en Resend si usas onboarding@resend.dev.');
        process.exitCode = 1;
    }
}

main()
    .catch((err) => {
        console.error('❌ Error inesperado al probar Resend:', err instanceof Error ? err.message : err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
