import { auditUrl } from '../../src/core.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const target = reqUrl.searchParams.get('url');

  if (!target) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Missing ?url= parameter (e.g. ?url=https://linear.app)' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }

  try {
    const cache = caches?.default;
    const cacheKey = new Request(new URL(`/api/probe?url=${encodeURIComponent(target.trim().toLowerCase())}`, reqUrl.origin).toString());
    if (cache) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    const data = await auditUrl(target);
    const response = new Response(JSON.stringify({ ok: true, data }), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=90'
      }
    });

    if (cache) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Unable to audit target URL.' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }
}
