# CiteCheck

[![CiteCheck MCP server](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck/badges/score.svg)](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/superhuang2/citecheck)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-0f172a.svg)](./package.json)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-superhuang2-citecheck-cd948232/badge.svg)](https://www.tensorblock.co/mcp/servers/github-superhuang2-citecheck-cd948232)


**Zero-dependency CLI, MCP Server, and Edge Web Scanner to test if AI search engines can actually reach and quote your website.**

- **Live Web Scanner (Free, No Login):** [https://citecheck-d3t.pages.dev](https://citecheck-d3t.pages.dev)
- **Watch 35-Second Cinema Case Study (*The Blank Div*):** [https://youtu.be/q2gNSCadmIc](https://youtu.be/q2gNSCadmIc)
- **1-Click Add to Claude (Remote MCP):** [Add CiteCheck Connector in Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=CiteCheck&connectorUrl=https%3A%2F%2Fcitecheck-d3t.pages.dev%2Fapi%2Fmcp)
- **Sample 10-Slide Interactive Audit Deck:** [https://citecheck-d3t.pages.dev/sample-report.html](https://citecheck-d3t.pages.dev/sample-report.html)
- **Glama MCP Listing & Online Inspector:** [glama.ai/mcp/servers/SUPERHUANG2/citecheck](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck)
- **MCP Registries:** [Official MCP Registry (`io.github.SUPERHUANG2/citecheck`)](https://registry.modelcontextprotocol.io) · [mcpservers.org](https://mcpservers.org/servers/superhuang2/citecheck) · [MCPTRY (100/100)](https://mcptry.com/servers/io.github.SUPERHUANG2/citecheck)

Most "AI SEO / GEO" checklists focus on myths like `/llms.txt` or `FAQPage` JSON-LD. In practice, OpenAI, Google, Anthropic, and Perplexity **do not use `/llms.txt` to select citations**, and live user-triggered AI fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) **do not execute JavaScript and do not read JSON-LD**.

When a product disappears from ChatGPT Search, Claude, Perplexity, or Google AI Overviews, the root cause is almost always one of three engineering failures:

1. **Search Bots confused with Training Bots:** Blocking `OAI-SearchBot`, `Claude-SearchBot`, or `PerplexityBot` in `robots.txt` (often copied from a blanket "block AI scrapers" snippet meant for `GPTBot` / `ClaudeBot`).
2. **Silent CDN / WAF blocks:** `robots.txt` allows search bots, but Cloudflare or WAF bot rules return `403` / managed challenges to `OAI-SearchBot` or `PerplexityBot` user-agents.
3. **Client-Side JS Shell Blindness & Weak Raw HTML Quotability:** Initial SSR HTML returns `<div id="root"></div>` (or hides pricing, comparison tables, and plain-English answers behind client hydration).

`citecheck` tests all three in ~2 seconds with **zero dependencies** and **zero API keys**.

---

## Quick Start (CLI)

Run directly with Node.js 18+:

```bash
npx github:SUPERHUANG2/citecheck https://plausible.io
```

Compare your site against competitors:

```bash
npx github:SUPERHUANG2/citecheck https://your-saas.com https://competitor.com
```

Export structured JSON for CI pipelines:

```bash
npx github:SUPERHUANG2/citecheck https://your-saas.com --json
```

---

## Use as an MCP Server (Zero-Install Remote URL or Local `stdio`)

`citecheck` works both as a **zero-install Remote Streamable-HTTP MCP server** (`https://citecheck-d3t.pages.dev/api/mcp`) and as a local zero-dependency `stdio` MCP server (`citecheck-mcp`), exposing two tools:

- `audit_ai_visibility` — Full `robots.txt` longest-match parse, live multi-UA WAF probes, snippet/grounding header check, and 7-point Raw SSR HTML quotability audit.
- `compare_ai_visibility` — Side-by-side comparison of 2–4 URLs on AI crawler access, WAF blocks, raw SSR word count, and plain-text pricing/fact density.

### Option A: Zero-Install Remote MCP (Streamable HTTP — Instant)

- **Claude Web / Claude Desktop (1-Click):** [Add CiteCheck Custom Connector](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=CiteCheck&connectorUrl=https%3A%2F%2Fcitecheck-d3t.pages.dev%2Fapi%2Fmcp)

Or via Claude Code CLI:

```bash
claude mcp add --transport http citecheck https://citecheck-d3t.pages.dev/api/mcp
```

Or in `.mcp.json` / Cursor / VS Code / Antigravity:

```json
{
  "mcpServers": {
    "citecheck": {
      "url": "https://citecheck-d3t.pages.dev/api/mcp"
    }
  }
}
```

### Option B: Local `stdio` MCP via `npx`

```bash
claude mcp add citecheck -- npx -y github:SUPERHUANG2/citecheck citecheck-mcp
```

Or add to `.mcp.json` / `claude_desktop_config.json` / Cursor MCP settings:

```json
{
  "mcpServers": {
    "citecheck": {
      "command": "npx",
      "args": ["-y", "--package=github:SUPERHUANG2/citecheck", "citecheck-mcp"]
    }
  }
}
```

### Option C: Browse & Test Online on Glama

You can inspect CiteCheck on the [Glama MCP Server Directory](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck) before installing anything locally:

- Browse the server's tool schemas (`audit_ai_visibility` and `compare_ai_visibility`) and check its live quality score on [Glama](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck).
- Test the server online directly in your browser using [Glama MCP Inspector](https://glama.ai/mcp/inspector).

---

## What CiteCheck Evaluates (Score 0–100)

| Layer | Weight | Checks Performed |
| :--- | :--- | :--- |
| **1. Search Bot & WAF Access** | `40 pts` | Longest-match RFC 9309 `robots.txt` rules across **Search Bots** (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`, `Applebot`), **User Fetchers** (`ChatGPT-User`, `Claude-User`, `Perplexity-User`, `Google-Agent`), and **Training Tokens** (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot` — reported as policy choices, never penalized) + **live parallel HTTP probes** vs Chrome control UA. |
| **2. Grounding & Snippet Gates** | `15 pts` | `X-Robots-Tag` headers and `<meta name="robots\|googlebot\|bingbot">` checks for `noindex`, `nosnippet`, restrictive `max-snippet`, and `noarchive` / `nocache` (which suppress Microsoft Copilot & Bing AI grounding). |
| **3. Raw SSR HTML Quotability** | `45 pts` | Without executing JS: ① Raw word completeness (caps empty CSR shells `< 80 words`), ② Answer-first opening paragraph, ③ Plain-text pricing & quantified specs, ④ Buyer-question headings, ⑤ Native HTML `<table>` / lists, ⑥ Visible `<time>` / update attribution, ⑦ Crawlable `<a href>` links to `/pricing`, `/docs`, `/about`, `/compare`. |

---

## Real Live Benchmarks (Checked Dec 2026)

| Target | Score | Finding |
| :--- | :--- | :--- |
| `https://anythingmcp.com` | **97 / 100** | All AI search probes HTTP 200; 1,726 raw SSR words, 5 pricing tokens, comparison `<table>` in raw HTML. |
| `https://plausible.io` | **96 / 100** | All AI search probes HTTP 200; 1,362 raw SSR words, 4 KB JS, clear pricing & `/compare` links. |
| `https://excalidraw.com` | **48 / 100** | Bots allowed, but raw HTML holds only 3 words inside a client-rendered JS app shell. |
| `https://www.nytimes.com` | **32 / 100** | Explicitly disallows `OAI-SearchBot`, `Claude-SearchBot`, and `PerplexityBot` in `robots.txt` + HTTP 403 WAF gate. |

---

## Need a Full 10-Prompt Competitor Gap Audit & Copy-Paste Fix Pack?

The open-source CLI and free web scanner diagnose technical bot access and single-URL raw SSR quotability in ~2 seconds.

If your SaaS or product pages are losing buyer recommendations in ChatGPT, Perplexity, Claude, or Google AI Overviews and you want a complete engineering deliverable within **24 hours ($49 one-time)**:

- **10-Prompt Live Buyer Query Benchmark:** Which competitors get cited for your category's top 10 buying prompts—and why.
- **Multi-Page Raw SSR & Cloudflare WAF Audit:** Full check across your homepage, pricing, docs, and top money pages.
- **Ready-to-Paste Engineering Fix Pack:** Tailored `robots.txt` + Cloudflare WAF rule expressions, SSR answer-first copy blocks, semantic HTML pricing comparison tables, and Cursor / Claude Code implementation prompts delivered in a self-contained 10-slide interactive HTML deck.
- **Preview Sample Deliverable:** [https://citecheck-d3t.pages.dev/sample-report.html](https://citecheck-d3t.pages.dev/sample-report.html)
- **Book 24h Deep Audit ($49 via Stripe):** [https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03](https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03)
- **Need a 35s Cinema AI Product Launch Film like [*The Blank Div*](https://youtu.be/q2gNSCadmIc)?** Book our 24h Custom Launch Film (16:9 + 9:16 Masters, **$59 via Stripe**): [https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02](https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02)

---

## Programmatic ESM API

```js
import { auditUrl } from 'citecheck';

const report = await auditUrl('https://plausible.io');
console.log(report.scores.total, report.summary);
```

## License

MIT
