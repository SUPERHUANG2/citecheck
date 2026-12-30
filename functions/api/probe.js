import { auditUrl } from '../../src/core.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function logProbeTelemetry(context, target, score, cachedHit) {
  const kv = context.env?.CITECHECK_TELEMETRY;
  if (!kv) return;
  const ua = context.request.headers.get('user-agent') || '';
  if (ua.includes('CiteCheck/1.0')) return;
  let host = 'unknown';
  try {
    const withProto = /^https?:\/\//i.test(target) ? target : `https://${target}`;
    host = new URL(withProto).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    host = String(target).slice(0, 48);
  }
  const cleanHost = host.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 56) || 'unknown';
  const ts = new Date().toISOString();
  const key = `probe:${ts}:${cleanHost}`;
  const record = {
    ts,
    host: cleanHost,
    target: String(target).slice(0, 180),
    score: score ?? null,
    cached: Boolean(cachedHit),
    country: context.request.cf?.country || '',
    colo: context.request.cf?.colo || '',
    referer: (context.request.headers.get('referer') || '').slice(0, 160),
    ua: ua.slice(0, 140)
  };
  context.waitUntil(kv.put(key, JSON.stringify(record), { expirationTtl: 604800 }));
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
      if (cached) {
        logProbeTelemetry(context, target, null, true);
        return cached;
      }
    }

    const data = await auditUrl(target);
    logProbeTelemetry(context, target, data?.scores?.total ?? null, false);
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
