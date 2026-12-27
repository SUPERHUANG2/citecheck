#!/usr/bin/env node
/**
 * CiteCheck CLI — Test if ChatGPT Search, Claude, Perplexity & Google AI Overviews
 * can actually reach and quote your website (robots.txt + live WAF probes + 7-point Raw HTML audit).
 */
import { auditUrl } from '../src/core.mjs';

const args = process.argv.slice(2);
const jsonFlag = args.includes('--json');
const targets = args.filter((a) => !a.startsWith('-'));

if (!targets.length || args.includes('--help') || args.includes('-h')) {
  console.log(`
CiteCheck v1.0.0 — AI Search & Answer-Engine Citability Auditor

Usage:
  npx github:SUPERHUANG2/citecheck <url> [--json]
  npx github:SUPERHUANG2/citecheck <your-site.com> <competitor.com> [--json]

What it checks (zero API keys, zero dependencies):
  1. robots.txt longest-match rules (Search Bots vs User Fetchers vs Training Tokens)
  2. Live multi-UA firewall probes (OAI-SearchBot, Claude-SearchBot, PerplexityBot vs Chrome)
  3. Grounding/snippet exclusions (noindex, nosnippet, max-snippet, noarchive, nocache)
  4. 7-point Raw SSR HTML quotability (no JS executed — exactly what AI fetchers read)
`);
  process.exit(targets.length ? 0 : 1);
}

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m'
};

function badge(state) {
  if (state === 'pass' || state === 'open' || state === true) return `${c.green}PASS${c.reset}`;
  if (state === 'warn' || state === 'inconclusive') return `${c.yellow}WARN${c.reset}`;
  return `${c.red}FAIL${c.reset}`;
}

try {
  const results = await Promise.all(targets.slice(0, 4).map((t) => auditUrl(t)));
  if (jsonFlag) {
    console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
    process.exit(0);
  }

  for (const r of results) {
    const scoreColor = r.scores.total >= 82 ? c.green : r.scores.total >= 60 ? c.yellow : c.red;
    console.log(`\n${c.bold}CiteCheck Audit:${c.reset} ${c.cyan}${r.finalUrl}${c.reset}`);
    console.log(`${c.bold}Readiness Score:${c.reset} ${scoreColor}${c.bold}${r.scores.total}/100 (${r.scores.grade})${c.reset}  ` +
      `${c.dim}[Access ${r.scores.access.score}/40 · Directives ${r.scores.directives.score}/15 · Quotability ${r.scores.quotability.score}/45]${c.reset}`);
    console.log(`${c.bold}Summary:${c.reset} ${r.summary}\n`);

    console.log(`${c.bold}1. Search & Fetcher Access (robots.txt + Live Firewall Probes)${c.reset}`);
    for (const p of r.probes) {
      const botMeta = r.robots.bots.find((b) => b.token === p.id);
      const robText = botMeta ? (botMeta.allowedInRobots ? 'robots: Allow' : 'robots: BLOCKED') : 'control';
      const vState = p.verdict === 'open' ? 'pass' : p.verdict === 'inconclusive' ? 'warn' : 'fail';
      console.log(`  [${badge(vState)}] ${p.label.padEnd(36)} ${robText.padEnd(17)} -> ${p.note}`);
    }

    const blockedTraining = r.robots.bots.filter((b) => b.group === 'training' && !b.allowedInRobots);
    console.log(`  ${c.dim}Training opt-outs (policy choice, not penalized): ${blockedTraining.length ? blockedTraining.map((b) => b.token).join(', ') : 'None blocked'}${c.reset}`);
    console.log(`  ${c.dim}llms.txt present: ${r.mythCheck.llmsTxtFound ? 'Yes' : 'No'} (${r.mythCheck.note})${c.reset}\n`);

    console.log(`${c.bold}2. Raw SSR HTML Quotability (No JS Executed — ${r.quotability.wordCount.toLocaleString()} raw words)${c.reset}`);
    for (const chk of r.quotability.checks) {
      console.log(`  [${badge(chk.status)}] ${chk.label.padEnd(38)} ${c.dim}${chk.detail}${c.reset}`);
    }

    if (r.priorities.length) {
      console.log(`\n${c.bold}3. Top Priority Fixes${c.reset}`);
      r.priorities.forEach((p, idx) => {
        const sev = p.severity === 'critical' ? `${c.red}CRITICAL${c.reset}` : p.severity === 'high' ? `${c.yellow}HIGH${c.reset}` : `${c.cyan}MEDIUM${c.reset}`;
        console.log(`  ${idx + 1}. [${sev}] ${c.bold}${p.title}${c.reset}`);
        console.log(`     ${c.dim}Fix: ${p.fix}${c.reset}`);
      });
    }
    console.log(`\n${c.dim}Web report & 10-prompt live ChatGPT/Perplexity citation audit: https://citecheck-d3t.pages.dev/?url=${encodeURIComponent(r.targetUrl)}${c.reset}\n`);
  }
} catch (err) {
  console.error(`${c.red}Error:${c.reset} ${err.message || err}`);
  process.exit(1);
}
