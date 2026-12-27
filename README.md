# CiteCheck

**Zero-dependency CLI, MCP Server, and Edge Web Scanner to test if AI search engines can actually reach and quote your website.**

Live Web Scanner: **[https://citecheck-d3t.pages.dev](https://citecheck-d3t.pages.dev)**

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

## Use as an MCP Server (Claude Code, Cursor, Windsurf, Antigravity)

`citecheck` ships a built-in zero-dependency `stdio` MCP server (`citecheck-mcp`) exposing two tools:

- `audit_ai_visibility` — Full `robots.txt` longest-match parse, live multi-UA WAF probes, snippet/grounding header check, and 7-point Raw SSR HTML quotability audit.
- `compare_ai_visibility` — Side-by-side comparison of 2–4 URLs on AI crawler access, WAF blocks, raw SSR word count, and plain-text pricing/fact density.

### Claude Code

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

## Programmatic ESM API

```js
import { auditUrl } from 'citecheck';

const report = await auditUrl('https://plausible.io');
console.log(report.scores.total, report.summary);
```

## License

MIT
