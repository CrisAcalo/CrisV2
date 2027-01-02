import axios from 'axios';
import { env } from '../../config/env';
import { security } from '../../config/security';

export const CONTACT_TURNSTILE_ACTION = 'contact';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SITEVERIFY_TIMEOUT_MS = 8_000;

export type TurnstileResult =
    | { ok: true }
    | { ok: false; code: 'TURNSTILE_REQUIRED' | 'TURNSTILE_FAILED' | 'CONTACT_UNAVAILABLE' };

interface SiteverifyResponse {
    success?: unknown;
    action?: unknown;
    hostname?: unknown;
    'error-codes'?: unknown;
}

export async function verifyTurnstileToken(
    token: unknown,
    remoteIp?: string,
    expectedAction = CONTACT_TURNSTILE_ACTION,
): Promise<TurnstileResult> {
    if (!env.TURNSTILE_SECRET) {
        return process.env.NODE_ENV === 'production'
            ? { ok: false, code: 'CONTACT_UNAVAILABLE' }
            : { ok: true };
    }

    if (typeof token !== 'string' || token.trim().length === 0 || token.length > 2048) {
        return { ok: false, code: 'TURNSTILE_REQUIRED' };
    }

    if (security.turnstileHostnames.size === 0) {
        console.warn('[TurnstileService] Verification rejected: no allowed hostnames configured');
        return { ok: false, code: 'TURNSTILE_FAILED' };
    }

    const params = new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token.trim(),
        ...(remoteIp ? { remoteip: remoteIp } : {}),
    });

    const signal = AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS);
    try {
        const { data } = await axios.post<SiteverifyResponse>(SITEVERIFY_URL, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            maxRedirects: 0,
            maxContentLength: 64 * 1024,
            signal,
        });

        const hostname = typeof data?.hostname === 'string' ? data.hostname.trim().toLowerCase() : '';
        const action = typeof data?.action === 'string' ? data.action : '';
        const valid = data?.success === true
            && action === expectedAction
            && security.turnstileHostnames.has(hostname);

        if (!valid) {
            console.warn('[TurnstileService] Verification rejected', {
                action: action || undefined,
                hostname: hostname || undefined,
                errorCodes: Array.isArray(data?.['error-codes']) ? data['error-codes'] : undefined,
            });
            return { ok: false, code: 'TURNSTILE_FAILED' };
        }

        return { ok: true };
    } catch (error) {
        console.warn('[TurnstileService] Verification rejected', {
            status: axios.isAxiosError(error) ? error.response?.status : undefined,
            timedOut: signal.aborted,
        });
        return { ok: false, code: 'TURNSTILE_FAILED' };
    }
}
