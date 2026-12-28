# Changelog

## [1.1.1] - 2026-12-28

### Added
- Official MCP Registry metadata (`io.github.SUPERHUANG2/citecheck`), `websiteUrl`, vector icon (`public/icon.svg`), and read-only MCP tool annotations (`readOnlyHint`, `idempotentHint`).
- Zero-install Remote Streamable-HTTP MCP server endpoint (`https://citecheck-d3t.pages.dev/api/mcp`) alongside the zero-dependency local `stdio` server (`citecheck-mcp`).
- Glama MCP directory configuration (`glama.json`) and lightweight non-root `node:22-alpine` `Dockerfile` for sandboxed container execution.

## [1.0.0] - 2026-12-27

### Added
- Initial release of CiteCheck CLI, `stdio` MCP server (`audit_ai_visibility`, `compare_ai_visibility`), and Cloudflare Pages Edge Web Scanner (`https://citecheck-d3t.pages.dev`).
