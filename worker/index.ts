export { BoxesDurableObject } from './boxes-do.ts';

interface Env {
  ASSETS: Fetcher;
  BOXES: DurableObjectNamespace;
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function getGlobalStub(env: Env): DurableObjectStub {
  return env.BOXES.get(env.BOXES.idFromName('global'));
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

    if (url.pathname === '/ws' || url.pathname === '/api/state' || url.pathname === '/api/stats') {
      const res = await getGlobalStub(env).fetch(request);
      if (url.pathname === '/ws') return res;
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      return new Response(res.body, { status: res.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
};
