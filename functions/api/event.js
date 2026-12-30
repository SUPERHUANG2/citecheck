const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context) {
  const kv = context.env?.CITECHECK_TELEMETRY;
  if (!kv) {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const raw = await context.request.text();
    if (!raw || raw.length > 4096) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const payload = JSON.parse(raw);
    const ua = context.request.headers.get('user-agent') || '';
    if (ua.includes('CiteCheck/1.0')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const ts = new Date().toISOString();
    const sid = String(payload.id || 'anon').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
    const ev = String(payload.lastEvent || 'visit').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    const dom = String(payload.lastDomain || 'none').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48);
    const key = `sess:${ts.slice(0, 19)}:${ev}:${dom}:${sid.slice(0, 8)}`;
    const record = {
      ts,
      sid,
      events: Array.isArray(payload.events) ? payload.events.slice(-12) : [],
      lastEvent: ev,
      lastDomain: dom,
      durationMs: Math.round(Number(payload.duration) || 0),
      ref: String(payload.ref || '').slice(0, 160),
      country: context.request.cf?.country || '',
      colo: context.request.cf?.colo || '',
      ua: ua.slice(0, 140)
    };
    context.waitUntil(kv.put(key, JSON.stringify(record), { expirationTtl: 604800 }));
  } catch {
    // Ignore malformed telemetry beacons
  }

  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
