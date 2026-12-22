export { BoxesDurableObject } from './boxes-do.ts';

interface Env {
  ASSETS: Fetcher;
  BOXES: DurableObjectNamespace;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function getGlobalStub(env: Env): DurableObjectStub {
  return env.BOXES.get(env.BOXES.idFromName('global'));
}

async function verifyTurnstile(secret: string, token: string, ip: string | null): Promise<boolean> {
  if (!token) return false;
  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', token);
  if (ip) form.set('remoteip', ip);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health' && request.method === 'GET') {
      return Response.json(
        { ok: true, service: 'boxes', total: 1_000_000, timestamp: new Date().toISOString() },
        { headers: SECURITY_HEADERS }
      );
    }

    if (url.pathname === '/api/config' && request.method === 'GET') {
      return Response.json(
        {
          turnstileSiteKey: env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY : null,
        },
        { headers: { ...SECURITY_HEADERS, 'Cache-Control': 'public, max-age=60' } }
      );
    }

    if (url.pathname === '/ws') {
      if (env.TURNSTILE_SECRET_KEY) {
        const token = url.searchParams.get('token') ?? '';
        const ip = request.headers.get('CF-Connecting-IP');
        const ok = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, ip);
        if (!ok) {
          return new Response('Turnstile verification failed', { status: 403, headers: SECURITY_HEADERS });
        }
      }
      return getGlobalStub(env).fetch(request);
    }

    if (url.pathname === '/api/state' || url.pathname === '/api/stats') {
      const res = await getGlobalStub(env).fetch(request);
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      return new Response(res.body, { status: res.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
};
