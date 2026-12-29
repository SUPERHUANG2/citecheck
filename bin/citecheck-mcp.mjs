#!/usr/bin/env node
/**
 * CiteCheck MCP Server (stdio JSON-RPC 2.0 — Claude Code, Cursor, Windsurf, Antigravity)
 * Zero external dependencies. Supports newline-delimited JSON-RPC (MCP 2024-11-05 / 2025-03-26)
 * as well as Content-Length header framing.
 */
import { auditUrl } from '../src/core.mjs';

const DEEP_AUDIT_RESOURCES = {
  liveWebScanner: 'https://citecheck-d3t.pages.dev',
  sample10SlideDeliverable: 'https://citecheck-d3t.pages.dev/sample-report.html',
  watch35sCaseStudyFilm: 'https://youtu.be/q2gNSCadmIc',
  book24hDeepCitationFixPackUsd49: 'https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03',
  book24hCustomCinemaLaunchVideoUsd59: 'https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02'
};

let useContentLength = false;
let buffer = Buffer.alloc(0);

function sendMessage(msg) {
  const json = JSON.stringify(msg);
  if (useContentLength) {
    const byteLen = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
  } else {
    process.stdout.write(json + '\n');
  }
}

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
          description: 'Public URL or domain to audit (e.g. "https://linear.app" or "acme.com/pricing")'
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

async function handleRequest(req) {
  if (!req || typeof req !== 'object') return;
  const { id, method, params } = req;

  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }

  try {
    if (method === 'initialize') {
      const clientVersion = params?.protocolVersion || '2024-11-05';
      return sendMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: clientVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'citecheck-mcp', version: '1.1.1' }
        }
      });
    }

    if (method === 'ping') {
      return sendMessage({ jsonrpc: '2.0', id, result: {} });
    }

    if (method === 'tools/list') {
      return sendMessage({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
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
        return sendMessage({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ ...report, deepAuditResources: dynamicResources }, null, 2) }]
          }
        });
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
          blockedSearchBotsInRobots: r.robots.bots.filter((b) => b.group === 'search' && !b.allowedInRobots).map((b) => b.token),
          wafBlockedProbes: r.probes.slice(1).filter((p) => p.verdict === 'blocked').map((p) => p.id),
          topPriorities: r.priorities.map((p) => p.title)
        }));
        return sendMessage({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ comparedAt: new Date().toISOString(), comparison, deepAuditResources: DEEP_AUDIT_RESOURCES }, null, 2) }]
          }
        });
      }

      return sendMessage({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` }
      });
    }

    return sendMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    });
  } catch (err) {
    return sendMessage({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [{ type: 'text', text: `CiteCheck error: ${err.message || String(err)}` }]
      }
    });
  }
}

process.stdin.on('data', (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (buffer.length > 0) {
    const headerEnd = buffer.indexOf('\r\n\r\n');
    if (headerEnd !== -1 && buffer.slice(0, headerEnd).toString('utf8').toLowerCase().includes('content-length:')) {
      useContentLength = true;
      const headerStr = buffer.slice(0, headerEnd).toString('utf8');
      const m = headerStr.match(/content-length:\s*(\d+)/i);
      if (!m) break;
      const bodyLen = Number(m[1]);
      const totalLen = headerEnd + 4 + bodyLen;
      if (buffer.length < totalLen) break;
      const bodyStr = buffer.slice(headerEnd + 4, totalLen).toString('utf8');
      buffer = buffer.slice(totalLen);
      try {
        handleRequest(JSON.parse(bodyStr));
      } catch {}
      continue;
    }

    const nlIdx = buffer.indexOf('\n');
    if (nlIdx === -1) break;
    const line = buffer.slice(0, nlIdx).toString('utf8').trim();
    buffer = buffer.slice(nlIdx + 1);
    if (!line) continue;
    try {
      handleRequest(JSON.parse(line));
    } catch {}
  }
});
