export { BoxesDurableObject } from './boxes-do.ts';

interface Env {
  ASSETS: Fetcher;
  BOXES: DurableObjectNamespace;
  UPSTREAM_API_ORIGIN?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const DEFAULT_UPSTREAM = 'https://services.api.ihorcore.com';

async function proxyToGoApi(request: Request, env: Env): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const upstreamOrigin = (env.UPSTREAM_API_ORIGIN || DEFAULT_UPSTREAM).replace(/\/+$/, '');
  const targetUrl = `${upstreamOrigin}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) headers.set('X-Real-IP', cfIp);
  headers.set('X-Forwarded-Host', incomingUrl.hostname);
  headers.set('X-Forwarded-Proto', 'https');
  headers.delete('host');

  const init: RequestInit = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const upstreamRes = await fetch(targetUrl, init);
  const resHeaders = new Headers(upstreamRes.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) resHeaders.set(k, v);
  return new Response(upstreamRes.body, { status: upstreamRes.status, headers: resHeaders });
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

interface RateBucket {
  windowStart: number;
  count: number;
}

const MAX_RATE_BUCKETS = 4000;
const RATE_WINDOW_MS = 60_000;
const buckets = new Map<string, RateBucket>();

function allowRate(key: string, maxPerMin: number): boolean {
  const now = Date.now();
  if (buckets.size > MAX_RATE_BUCKETS) {
    for (const [k, v] of buckets) {
      if (now - v.windowStart >= RATE_WINDOW_MS) buckets.delete(k);
    }
    if (buckets.size > MAX_RATE_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
  }
  const existing = buckets.get(key);
  if (!existing || now - existing.windowStart >= RATE_WINDOW_MS) {
    buckets.set(key, { windowStart: now, count: 1 });
    return true;
  }
  if (existing.count >= maxPerMin) return false;
  existing.count++;
  return true;
}

function isAllowedOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.origin === url.origin) return true;
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

function getGlobalStub(env: Env): DurableObjectStub {
  return env.BOXES.get(env.BOXES.idFromName('global'));
}

async function verifyTurnstile(secret: string, token: string, ip: string | null): Promise<boolean> {
  if (!token || token.length > 2048) return false;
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

const BLOCKED_COUNTRIES = new Set(['RU']);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const country = (
      (request as Request & { cf?: { country?: string } }).cf?.country ??
      request.headers.get('CF-IPCountry') ??
      ''
    ).toUpperCase();

    if (BLOCKED_COUNTRIES.has(country)) {
      return new Response('Access denied.', {
        status: 451,
        headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const url = new URL(request.url);
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';

    if (url.pathname.startsWith('/v1/boxes/')) {
      return proxyToGoApi(request, env);
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return Response.json(
        { ok: true, service: 'boxes', total: 1_000_000, timestamp: new Date().toISOString() },
        { headers: SECURITY_HEADERS }
      );
    }

    if (url.pathname === '/api/config' && request.method === 'GET') {
      if (!allowRate(`cfg:${ip}`, 60)) {
        return new Response('Too Many Requests', { status: 429, headers: { ...SECURITY_HEADERS, 'Retry-After': '60' } });
      }
      return Response.json(
        {
          turnstileSiteKey:
            env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY : null,
        },
        { headers: { ...SECURITY_HEADERS, 'Cache-Control': 'public, max-age=60' } }
      );
    }

    if (url.pathname === '/ws') {
      if (!isAllowedOrigin(request, url)) {
        return new Response('Forbidden origin', { status: 403, headers: SECURITY_HEADERS });
      }
      if (!allowRate(`ws:${ip}`, 20)) {
        return new Response('Too Many Requests', { status: 429, headers: { ...SECURITY_HEADERS, 'Retry-After': '60' } });
      }
      if (env.TURNSTILE_SECRET_KEY) {
        const token = url.searchParams.get('token') ?? '';
        const ok = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, ip === 'unknown' ? null : ip);
        if (!ok) {
          return new Response('Turnstile verification failed', { status: 403, headers: SECURITY_HEADERS });
        }
      }
      const forwardedHeaders = new Headers(request.headers);
      forwardedHeaders.set('X-Client-Ip', ip);
      const forwarded = new Request(request.url, { method: request.method, headers: forwardedHeaders });
      return getGlobalStub(env).fetch(forwarded);
    }

    if (url.pathname === '/api/state' || url.pathname === '/api/stats') {
      if (!allowRate(`api:${ip}`, 30)) {
        return new Response('Too Many Requests', { status: 429, headers: { ...SECURITY_HEADERS, 'Retry-After': '60' } });
      }
      const res = await getGlobalStub(env).fetch(request);
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      return new Response(res.body, { status: res.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
};
