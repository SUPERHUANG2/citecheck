# CiteCheck

[![CiteCheck MCP server](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck/badges/score.svg)](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck) [![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/superhuang2/citecheck) [![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-superhuang2-citecheck-cd948232/badge.svg)](https://www.tensorblock.co/mcp/servers/github-superhuang2-citecheck-cd948232) [![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE) [![Dependencies: 0](https://img.shields.io/badge/dependencies-0-0f172a.svg)](./package.json)

**Zero-dependency CLI, Remote MCP Server, and [Free 2-Second Web Scanner](https://citecheck-d3t.pages.dev) to test if ChatGPT, Perplexity, Claude, and Google AI can actually reach and quote your website.**

- **Live Web Scanner (Free, No Login):** [https://citecheck-d3t.pages.dev](https://citecheck-d3t.pages.dev) · **1-Click Claude MCP:** [Add Connector](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=CiteCheck&connectorUrl=https%3A%2F%2Fcitecheck-d3t.pages.dev%2Fapi%2Fmcp) · **35s Film (*The Blank Div*):** [Watch on YouTube](https://youtu.be/q2gNSCadmIc)

### Empirical Benchmark (`N = 200` Stripe-Verified SaaS Domains · [Methodology & JSON](./benchmark-summary.json))

| Live `OAI-SearchBot/1.0` Probe Metric (`N = 200` revenue-active SaaS across 15 categories) | Result | Engineering Reality |
| :--- | :--- | :--- |
| **`robots.txt` allows `OAI-SearchBot`** | **100.0%** (`200 / 200`) | Founders *want* AI search traffic (only `4.0%` opt out of `GPTBot` training) |
| **Real `/llms.txt` deployed** (`HTTP 200`, plain-text `>30` words, non-HTML) | **58.0%** (`116 / 200`) | Plus **6.0%** (`12 / 200`) returning fake SPA `<!doctype html>` `200`s at `/llms.txt` |
| **Client-side JS empty shell on `/`** (`< 30` visible raw words without JS) | **6.5%** (`13 / 200`) | **7.5%** (`15 / 200`) return `< 80` words—invisible to non-JS AI fetchers |
| **Silent CDN / WAF block on `/`** (`HTTP 403/429` despite `robots.txt` allow) | **5.5%** (`11 / 200`) | **4.5%** (`9 / 200`) hard `HTTP 403` + `1.0%` `429` (+ `1` site serving `HTTP 402`) |
| **The `/llms.txt` Paradox** (shipped real `/llms.txt`, yet `/` is `<30w` shell or `403`) | **6 sites** (`5.2%` of adopters) | `7` sites (`6.0%`) at `< 80` words—shipping `/llms.txt` does not fix broken SSR/WAF |

### Done-For-You Engineering & Launch Deliverables (24h Turnaround)

| Deliverable | What Ships in 24 Hours | Price & Guarantee |
| :--- | :--- | :--- |
| **[24h SSR & AI Crawler Fix Pack](https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03)** | Stack-tailored **Next.js / Vite / Astro / Cloudflare** pre-render & WAF allowlist patch + production `/llms.txt` & `SoftwareApplication` JSON-LD + 10-prompt ChatGPT/Perplexity/Claude competitor citation gap & comparison copy ([Sample Deck](https://citecheck-d3t.pages.dev/sample-report.html)) | **$49** one-time · **95+/100 verified score or 100% Stripe refund** |
| **[24h 1080p60 Product Launch Film](https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02)** | Custom 30–45s narrative product launch video (`16:9` widescreen + `9:16` vertical short masters, original score & captions — watch [*The Blank Div* 35s sample](https://youtu.be/q2gNSCadmIc)) | **$59** one-time · Delivered in 24h + 1 free revision |

- **MCP Registries:** [Official MCP Registry (`io.github.SUPERHUANG2/citecheck`)](https://registry.modelcontextprotocol.io) · [Glama Inspector](https://glama.ai/mcp/servers/SUPERHUANG2/citecheck) · [mcpservers.org](https://mcpservers.org/servers/superhuang2/citecheck) · [TensorBlock](https://www.tensorblock.co/mcp/servers/github-superhuang2-citecheck-cd948232) · [MCPTRY (100/100)](https://mcptry.com/servers/io.github.SUPERHUANG2/citecheck)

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

## Need a 24h Ready-to-Merge SSR/WAF Patch or 1080p60 Launch Film?

The open-source CLI and free web scanner diagnose technical bot access and single-URL raw SSR quotability in ~2 seconds. When you want finished engineering or launch assets delivered within **24 hours**:

- **[$49 — 24h Done-For-You SSR & AI Crawler Fix Pack](https://buy.stripe.com/eVqfZ9aj04gV1Fa9L41VK03):** Stack-tailored Next.js / Vite / Astro / Cloudflare pre-rendering & WAF allowlist config patch, production `/llms.txt` + `SoftwareApplication` JSON-LD + semantic HTML pricing tables, and a 10-prompt live ChatGPT / Perplexity / Claude competitor citation gap & comparison copy pack ([Preview Sample Deck](https://citecheck-d3t.pages.dev/sample-report.html) · **95+/100 verified score on re-test or 100% Stripe refund**).
- **[$59 — 24h Custom 1080p60 Product Launch Film](https://buy.stripe.com/dRm5kvbn4eVzbfK2iC1VK02):** Custom 30–45s narrative launch video (`16:9` widescreen + `9:16` vertical short masters, original score & captions) built on the same pipeline as [*The Blank Div*](https://youtu.be/q2gNSCadmIc).

---

## Programmatic ESM API

```js
import { auditUrl } from 'citecheck';

const report = await auditUrl('https://plausible.io');
console.log(report.scores.total, report.summary);
```

## License

MIT
