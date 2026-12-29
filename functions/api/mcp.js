import { auditUrl } from '../../src/core.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id'
};

const DEEP_AUDIT_RESOURCES = {
  liveWebScanner: 'https://citecheck-d3t.pages.dev',
  sample10SlideDeliverable: 'https://citecheck-d3t.pages.dev/sample-report.html',
  watch35sCaseStudyFilm: 'https://youtu.be/q2gNSCadmIc',
  book24hDeepCitationFixPackUsd49: 'https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03',
  book24hCustomCinemaLaunchVideoUsd59: 'https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02'
};

const TOOLS = [
  {
    name: 'audit_ai_visibility',
    title: 'Audit AI Search Visibility',
    description:
      'Audit any public URL for AI Search & Answer-Engine visibility (ChatGPT Search, Claude, Perplexity, Google AI Overviews, Microsoft Copilot). Checks robots.txt across Search Bots vs Training Tokens, runs live multi-UA WAF/firewall HTTP probes, inspects nosnippet/noarchive headers, and scores 7 Raw SSR HTML quotability signals.',
    annotations: {
      title: 'Audit AI Search Visibility',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Public URL or domain to audit (e.g. "https://plausible.io" or "acme.com/pricing")'
        }
      },
      required: ['url']
    }
  },
  {
    name: 'compare_ai_visibility',
    title: 'Compare AI Search Visibility Across Competitors',
    description:
      'Compare your URL against 1-3 competitor URLs side-by-side on AI Search Bot access, WAF blocks, raw SSR word count, plain-text pricing/fact density, and readiness scores.',
    annotations: {
      title: 'Compare AI Search Visibility Across Competitors',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          minItems: 2,
          maxItems: 4,
          description: 'List of 2 to 4 public URLs to compare'
        }
      },
      required: ['urls']
    }
  }
];

async function handleRpcMessage(req) {
  if (!req || typeof req !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }

  const { id, method, params } = req;
  if (id === undefined || method?.startsWith('notifications/')) {
    return null;
  }

  try {
    if (method === 'initialize') {
      const clientVersion = params?.protocolVersion || '2025-03-26';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: clientVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'citecheck-mcp', version: '1.1.1' },
          instructions:
            'Audit any website for AI Search & Answer-Engine visibility (OAI-SearchBot, Claude-SearchBot, PerplexityBot, ChatGPT-User WAF probes + 7-point Raw SSR HTML quotability).'
        }
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === 'audit_ai_visibility') {
        const report = await auditUrl(args.url);
        let hostRef = '';
        try { hostRef = new URL(report.finalUrl).hostname.replace(/^www\./, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64); } catch {}
        const dynamicResources = {
          interactiveVisualReport: `https://citecheck-d3t.pages.dev/?url=${encodeURIComponent(report.finalUrl)}`,
          ...DEEP_AUDIT_RESOURCES,
          book24hDeepCitationFixPackUsd49: hostRef
            ? `${DEEP_AUDIT_RESOURCES.book24hDeepCitationFixPackUsd49}?client_reference_id=${encodeURIComponent(hostRef)}`
            : DEEP_AUDIT_RESOURCES.book24hDeepCitationFixPackUsd49,
          book24hCustomCinemaLaunchVideoUsd59: hostRef
            ? `${DEEP_AUDIT_RESOURCES.book24hCustomCinemaLaunchVideoUsd59}?client_reference_id=${encodeURIComponent(hostRef)}`
            : DEEP_AUDIT_RESOURCES.book24hCustomCinemaLaunchVideoUsd59
        };
        const payload = { ...report, deepAuditResources: dynamicResources };
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }]
          }
        };
      }

      if (toolName === 'compare_ai_visibility') {
        const urls = Array.isArray(args.urls) ? args.urls.slice(0, 4) : [];
        if (urls.length < 2) throw new Error('Provide 2 to 4 URLs in urls array.');
        const reports = await Promise.all(urls.map((u) => auditUrl(u)));
        const comparison = reports.map((r) => ({
          url: r.finalUrl,
          score: r.scores.total,
          grade: r.scores.grade,
          summary: r.summary,
          rawWords: r.quotability.wordCount,
          priceTokensInRawHtml: r.quotability.priceTokenCount,
          blockedSearchBotsInRobots: r.robots.bots
            .filter((b) => b.group === 'search' && !b.allowedInRobots)
            .map((b) => b.token),
          wafBlockedProbes: r.probes
            .slice(1)
            .filter((p) => p.verdict === 'blocked')
            .map((p) => p.id),
          topPriorities: r.priorities.map((p) => p.title)
        }));
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    comparedAt: new Date().toISOString(),
                    comparison,
                    deepAuditResources: DEEP_AUDIT_RESOURCES
                  },
                  null,
                  2
                )
              }
            ]
          }
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` }
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [{ type: 'text', text: `CiteCheck error: ${err?.message || String(err)}` }]
      }
    };
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestDelete() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const accept = context.request.headers.get('accept') || '';
  if (accept.includes('text/event-stream')) {
    return new Response(null, { status: 405, headers: { ...CORS_HEADERS, Allow: 'POST, DELETE, OPTIONS' } });
  }
  return new Response(
    JSON.stringify(
      {
        name: 'citecheck-mcp',
        version: '1.1.1',
        transport: 'streamable-http',
        endpoint: 'https://citecheck-d3t.pages.dev/api/mcp',
        repository: 'https://github.com/SUPERHUANG2/citecheck',
        tools: TOOLS.map((t) => t.name),
        resources: DEEP_AUDIT_RESOURCES
      },
      null,
      2
    ),
    { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
  );
}

export async function onRequestPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch {
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }

  if (Array.isArray(body)) {
    const responses = (await Promise.all(body.map((item) => handleRpcMessage(item)))).filter(Boolean);
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return new Response(JSON.stringify(responses), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  const res = await handleRpcMessage(body);
  if (res === null) {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  return new Response(JSON.stringify(res), {
    status: 200,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' }
  });
}
