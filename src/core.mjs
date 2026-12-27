/**
 * CiteCheck Core Engine (Zero Dependencies — Node 18+, Cloudflare Workers, Deno, Bun)
 * Audits real AI search & answer-engine visibility across:
 * 1. robots.txt longest-match resolution across Search Bots, User Fetchers, and Training Tokens
 * 2. Live multi-UA firewall / CDN probes (detects silent WAF 403/challenges vs browser control)
 * 3. Page-level snippet & grounding directives (noindex, nosnippet, max-snippet, noarchive, nocache)
 * 4. Raw SSR HTML 7-point quotability (what non-JS AI fetchers actually extract)
 */

export const BOT_CATALOG = [
  // Tier 1: Answer & Search Bots (blocking drops site from live AI answers)
  { token: 'OAI-SearchBot', group: 'search', operator: 'OpenAI', impact: 'Indexes pages for ChatGPT Search citations' },
  { token: 'Claude-SearchBot', group: 'search', operator: 'Anthropic', impact: 'Indexes pages for Claude search answers' },
  { token: 'PerplexityBot', group: 'search', operator: 'Perplexity', impact: 'Indexes pages for Perplexity citations (not training)' },
  { token: 'Googlebot', group: 'search', operator: 'Google', impact: 'Powers Google Search, AI Overviews & AI Mode' },
  { token: 'Bingbot', group: 'search', operator: 'Microsoft', impact: 'Powers Copilot, Bing AI & partner search grounding' },
  { token: 'Applebot', group: 'search', operator: 'Apple', impact: 'Powers Siri, Spotlight & Apple Intelligence answers' },

  // Tier 2: User-Triggered Fetchers (live fetch when a user asks; do not run JS or read JSON-LD)
  { token: 'ChatGPT-User', group: 'fetcher', operator: 'OpenAI', impact: 'Live page read during a ChatGPT user turn' },
  { token: 'Claude-User', group: 'fetcher', operator: 'Anthropic', impact: 'Live page read during a Claude turn (honors robots.txt)' },
  { token: 'Perplexity-User', group: 'fetcher', operator: 'Perplexity', impact: 'Live page read during a Perplexity user query' },
  { token: 'Google-Agent', group: 'fetcher', operator: 'Google', impact: 'Live fetch for Google-hosted user agents' },

  // Tier 3: Model Training Tokens (policy choice; blocking does not drop live search except Google-Extended in Gemini app)
  { token: 'GPTBot', group: 'training', operator: 'OpenAI', impact: 'OpenAI model training only (does not affect ChatGPT Search)' },
  { token: 'ClaudeBot', group: 'training', operator: 'Anthropic', impact: 'Claude model training corpus' },
  { token: 'Google-Extended', group: 'training', operator: 'Google', impact: 'Gemini training & Gemini app grounding (no effect on AI Overviews)' },
  { token: 'CCBot', group: 'training', operator: 'Common Crawl', impact: 'Open web training dataset' },
  { token: 'Applebot-Extended', group: 'training', operator: 'Apple', impact: 'Apple foundation model training opt-out token' }
];

export const PROBE_AGENTS = [
  {
    id: 'Browser-Control',
    label: 'Chrome Browser (Control)',
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  },
  {
    id: 'OAI-SearchBot',
    label: 'OAI-SearchBot (ChatGPT Search)',
    ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot'
  },
  {
    id: 'Claude-SearchBot',
    label: 'Claude-SearchBot (Claude Search)',
    ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Claude-SearchBot/1.0; +https://www.anthropic.com'
  },
  {
    id: 'PerplexityBot',
    label: 'PerplexityBot (Perplexity)',
    ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot'
  },
  {
    id: 'ChatGPT-User',
    label: 'ChatGPT-User (Live Fetcher)',
    ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot'
  }
];

function isPrivateOrReservedHost(hostname) {
  const h = hostname.toLowerCase().trim().replace(/^\[|\]$/g, '');
  if (!h || !h.includes('.')) return true;
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.endsWith('.home.arpa') ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.startsWith('fe80:') ||
    h.startsWith('fc') ||
    h.startsWith('fd')
  ) {
    return true;
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }
  return false;
}

export function normalizeAndValidateUrl(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    throw new Error('Provide a public URL or domain name (e.g. https://linear.app).');
  }
  let trimmed = rawInput.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = 'https://' + trimmed;
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL format. Example: https://linear.app');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only public HTTP and HTTPS URLs are supported.');
  }
  if (isPrivateOrReservedHost(parsed.hostname)) {
    throw new Error('Target must be a public internet domain.');
  }
  parsed.hash = '';
  return parsed;
}

export function parseRobotsTxt(rawText) {
  const groups = [];
  let currentAgents = [];
  let currentRules = [];
  let seenRuleInGroup = false;
  const sitemaps = [];

  const lines = String(rawText || '').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (field === 'sitemap' && value) {
      sitemaps.push(value);
      continue;
    }
    if (field === 'user-agent') {
      if (seenRuleInGroup && currentAgents.length) {
        groups.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
        seenRuleInGroup = false;
      }
      if (value) currentAgents.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      if (!currentAgents.length) continue;
      seenRuleInGroup = true;
      currentRules.push({ type: field, pattern: value });
    }
  }
  if (currentAgents.length) {
    groups.push({ agents: currentAgents, rules: currentRules });
  }
  return { groups, sitemaps };
}

function patternMatchesPath(pattern, targetPath) {
  if (!pattern) return false;
  let anchoredEnd = false;
  let p = pattern;
  if (p.endsWith('$')) {
    anchoredEnd = true;
    p = p.slice(0, -1);
  }
  const escaped = p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  const regex = new RegExp('^' + escaped + (anchoredEnd ? '$' : ''));
  return regex.test(targetPath);
}

export function evaluateRobotsForBot(parsedRobots, botToken, targetPath = '/') {
  const needle = botToken.toLowerCase();
  const specificRules = [];
  const wildcardRules = [];

  for (const g of parsedRobots.groups) {
    if (g.agents.includes(needle)) {
      specificRules.push(...g.rules);
    } else if (g.agents.includes('*')) {
      wildcardRules.push(...g.rules);
    }
  }

  const activeRules = specificRules.length ? specificRules : wildcardRules;
  const matchedSource = specificRules.length ? botToken : (wildcardRules.length ? '*' : 'none');

  let best = null;
  for (const rule of activeRules) {
    if (!rule.pattern) continue; // Empty Disallow means allow all
    if (patternMatchesPath(rule.pattern, targetPath)) {
      const len = rule.pattern.length;
      if (!best || len > best.len || (len === best.len && rule.type === 'allow')) {
        best = { ...rule, len };
      }
    }
  }

  const allowed = best ? best.type === 'allow' : true;
  return {
    allowed,
    matchedGroup: matchedSource,
    matchedRule: best ? `${best.type === 'allow' ? 'Allow' : 'Disallow'}: ${best.pattern}` : 'Implicit Allow'
  };
}

async function safeFetchText(url, { ua, timeoutMs = 5500, maxBytes = 900_000 } = {}) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': ua || PROBE_AGENTS[0].ua,
        'Accept': 'text/html,text/plain,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    const reader = res.body?.getReader ? res.body.getReader() : null;
    let text = '';
    let bytes = 0;
    if (reader) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes <= maxBytes) {
          text += decoder.decode(value, { stream: true });
        } else {
          try { await reader.cancel(); } catch {}
          break;
        }
      }
      text += decoder.decode();
    } else {
      text = await res.text();
      bytes = text.length;
      if (text.length > maxBytes) text = text.slice(0, maxBytes);
    }

    const headersObj = {};
    res.headers.forEach((v, k) => { headersObj[k.toLowerCase()] = v; });

    return {
      ok: true,
      status: res.status,
      finalUrl: res.url || url,
      bytes,
      durationMs: Date.now() - started,
      headers: headersObj,
      text
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      finalUrl: url,
      bytes: 0,
      durationMs: Date.now() - started,
      headers: {},
      text: '',
      error: err?.name === 'AbortError' ? 'Timeout (5.5s)' : String(err?.message || 'Fetch error')
    };
  } finally {
    clearTimeout(timer);
  }
}

function classifyWafResponse(resp) {
  if (!resp.ok) return { verdict: 'error', reason: resp.error || 'Network timeout or TLS error' };
  const h = resp.headers || {};
  const snippet = (resp.text || '').slice(0, 6000);
  if (resp.status === 402 || h['crawler-price']) {
    return { verdict: 'paywall', reason: 'HTTP 402 Pay-Per-Crawl gate active' };
  }
  if (
    resp.status === 403 ||
    resp.status === 429 ||
    resp.status === 503 ||
    h['cf-mitigated'] === 'challenge' ||
    /<title>\s*(Just a moment\.\.\.|Attention Required!|Access Denied|Security Check)/i.test(snippet)
  ) {
    return {
      verdict: 'blocked',
      reason: h['cf-mitigated'] ? `Cloudflare WAF mitigated (HTTP ${resp.status})` : `Blocked or challenged (HTTP ${resp.status})`
    };
  }
  if (resp.status >= 400) {
    return { verdict: 'http_error', reason: `HTTP ${resp.status}` };
  }
  return { verdict: 'open', reason: `HTTP ${resp.status} (${Math.round(resp.bytes / 1024) || 1} KB)` };
}

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTagsToWords(htmlFragment) {
  const clean = htmlFragment
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|noscript|template|iframe|canvas)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(clean);
}

export function analyzeRawHtmlQuotability(html, headers, targetUrlObj) {
  const rawHtml = String(html || '');
  const scriptMatches = rawHtml.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  const scriptBytes = scriptMatches.reduce((acc, s) => acc + s.length, 0);

  // Extract visible raw text without executing JS
  const visibleText = stripTagsToWords(rawHtml);
  const words = visibleText ? visibleText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  // Title & Meta
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]) : '';

  const metaRobots = [];
  const metaRegex = /<meta\b[^>]*>/gi;
  let m;
  let metaDescription = '';
  while ((m = metaRegex.exec(rawHtml)) !== null) {
    const tag = m[0];
    const nameMatch = tag.match(/\bname\s*=\s*["']([^"']+)["']/i);
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (!nameMatch || !contentMatch) continue;
    const n = nameMatch[1].toLowerCase();
    const c = contentMatch[1];
    if (n === 'description' && !metaDescription) metaDescription = decodeEntities(c);
    if (['robots', 'googlebot', 'bingbot'].includes(n)) {
      metaRobots.push({ target: n, directives: c.toLowerCase() });
    }
  }

  const xRobotsHeader = (headers['x-robots-tag'] || '').toLowerCase();
  const combinedDirectives = [xRobotsHeader, ...metaRobots.map((x) => x.directives)].join(' , ');

  const hasNoindex = /\bnoindex\b/.test(combinedDirectives);
  const hasNosnippet = /\bnosnippet\b/.test(combinedDirectives);
  const maxSnippetMatch = combinedDirectives.match(/\bmax-snippet\s*:\s*(-?\d+)/);
  const maxSnippetVal = maxSnippetMatch ? Number(maxSnippetMatch[1]) : null;
  const hasTightMaxSnippet = maxSnippetVal !== null && maxSnippetVal >= 0 && maxSnippetVal < 120;
  const hasNoarchiveOrNocache = /\b(noarchive|nocache)\b/.test(combinedDirectives);
  const dataNosnippetCount = (rawHtml.match(/\bdata-nosnippet\b/gi) || []).length;

  // Headings
  const headings = [];
  const hRegex = /<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  while ((m = hRegex.exec(rawHtml)) !== null) {
    const txt = stripTagsToWords(m[2]);
    if (txt) headings.push({ level: m[1].toLowerCase(), text: txt });
  }

  // Paragraphs for Answer-First check
  const paragraphs = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  while ((m = pRegex.exec(rawHtml)) !== null) {
    const txt = stripTagsToWords(m[1]);
    if (txt.split(/\s+/).length >= 8) paragraphs.push(txt);
    if (paragraphs.length >= 6) break;
  }
  const bodyLead = paragraphs[0] || '';
  const leadParagraph = bodyLead || metaDescription || '';
  const leadWordCount = bodyLead ? bodyLead.split(/\s+/).filter(Boolean).length : 0;

  // Check 1: Raw HTML payload completeness (AI fetchers don't run JS!)
  const isEmptySpaShell = wordCount < 80;
  const rawHtmlPass = wordCount >= 220;
  const rawHtmlPartial = wordCount >= 80 && wordCount < 220;

  // Check 2: Answer-First opening (clear 15-95 word opening body <p> in raw HTML)
  const h1 = headings.find((h) => h.level === 'h1')?.text || '';
  const answerFirstPass = Boolean(!isEmptySpaShell && (h1 || title) && leadWordCount >= 14 && leadWordCount <= 95);

  // Check 3: Specific checkable facts in plain HTML text (numbers + units, prices, percentages, timeframes)
  const priceMatches = visibleText.match(/(?:\$|€|£|USD\s*)\d+(?:[.,]\d+)?|\b\d+\s*(?:\/mo|\/month|\/yr|\/year|per month|free tier)\b/gi) || [];
  const metricMatches = visibleText.match(/\b\d+(?:\.\d+)?\s*(?:%|ms|s|sec|seconds|minutes|hours|days|GB|MB|KB|TB|x|users|teams|pages|requests|credits|countries)\b/gi) || [];
  const specificFactsCount = priceMatches.length + metricMatches.length;
  const specificFactsPass = specificFactsCount >= 3;

  // Check 4: Question & buyer-intent headings
  const questionHeadingMatches = headings.filter((h) =>
    /\?$|^(how|what|why|when|where|who|which|can|does|is|should|compare|pricing|faq|alternatives)\b|\bvs\.?\b/i.test(h.text)
  );
  const questionHeadingsPass = questionHeadingMatches.length >= 2;

  // Check 5: Structured tables or lists
  const tableCount = (rawHtml.match(/<table\b/gi) || []).length;
  const listItemCount = (rawHtml.match(/<li\b/gi) || []).length;
  const tablesOrListsPass = tableCount >= 1 || listItemCount >= 5;

  // Check 6: Dated & attributed
  const hasTimeTag = /<time\b[^>]*>/i.test(rawHtml);
  const hasVisibleDate = /\b(updated|published|reviewed|as of|last modified)\b[\s:,-]*(?:[A-Z][a-z]{2,8}\s+\d{1,2},?\s+202[4-7]|202[4-7]-\d{2}-\d{2})/i.test(visibleText) || /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+202[5-7]\b/.test(visibleText);
  const hasAuthor = /\b(by\s+[A-Z][a-z]+\s+[A-Z][a-z]+|rel=["']author["']|itemprop=["']author["'])\b/i.test(rawHtml);
  const datedAttributedPass = hasTimeTag || hasVisibleDate || hasAuthor;

  // Check 7: Key money pages discoverable in raw <a href> links (not hidden behind JS routers)
  const linkRegex = /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi;
  const keyPathsFound = new Set();
  while ((m = linkRegex.exec(rawHtml)) !== null) {
    const href = m[1].toLowerCase();
    if (/\/(pricing|plans)\b/.test(href)) keyPathsFound.add('/pricing');
    if (/\/(docs|documentation|guide|api)\b/.test(href)) keyPathsFound.add('/docs');
    if (/\/(about|company|security|trust)\b/.test(href)) keyPathsFound.add('/about');
    if (/\/(compare|vs|alternatives|customers|case-studies)\b/.test(href)) keyPathsFound.add('/compare');
  }
  const moneyPagesPass = keyPathsFound.size >= 2;

  const checks = [
    {
      id: 'in_raw_html',
      label: 'Content present in Raw SSR HTML',
      status: rawHtmlPass ? 'pass' : (rawHtmlPartial ? 'warn' : 'fail'),
      detail: isEmptySpaShell
        ? `Critical: Only ${wordCount} raw words found inside a client-rendered JS app shell. Non-JS AI fetchers see a blank page.`
        : `${wordCount.toLocaleString()} words extracted from raw HTML (${Math.round(scriptBytes / 1024)} KB inline/linked script markup).`
    },
    {
      id: 'answer_first',
      label: 'Answer-first opening summary',
      status: answerFirstPass ? 'pass' : 'warn',
      detail: answerFirstPass
        ? `H1 + ${leadWordCount}-word opening paragraph states the core proposition directly.`
        : `Opening raw HTML lacks a self-contained 15-90 word answer paragraph right after H1 (found ${leadWordCount} words).`
    },
    {
      id: 'specific_facts',
      label: 'Checkable facts & plain-text pricing',
      status: specificFactsPass ? 'pass' : (specificFactsCount >= 1 ? 'warn' : 'fail'),
      detail: `Found ${priceMatches.length} pricing tokens and ${metricMatches.length} quantified specs in raw HTML (AI fetchers ignore JSON-LD).`
    },
    {
      id: 'question_headings',
      label: 'Buyer-question & comparison headings',
      status: questionHeadingsPass ? 'pass' : (questionHeadingMatches.length === 1 ? 'warn' : 'fail'),
      detail: `${questionHeadingMatches.length} of ${headings.length} H1-H3 headings match natural question/comparison phrasing.`
    },
    {
      id: 'tables_or_lists',
      label: 'Liftable HTML tables & step lists',
      status: tablesOrListsPass ? 'pass' : 'fail',
      detail: `${tableCount} <table> element(s) and ${listItemCount} <li> list item(s) available in raw HTML.`
    },
    {
      id: 'dated_attributed',
      label: 'Visible date & source attribution',
      status: datedAttributedPass ? 'pass' : 'warn',
      detail: datedAttributedPass
        ? 'Detected explicit <time>, publication/update date, or author attribution.'
        : 'No <time> tag or visible 2025-2027 update timestamp detected in raw HTML.'
    },
    {
      id: 'money_pages_linked',
      label: 'Crawlable <a href> links to money pages',
      status: moneyPagesPass ? 'pass' : 'warn',
      detail: keyPathsFound.size
        ? `Raw HTML links expose: ${Array.from(keyPathsFound).join(', ')}.`
        : 'No crawlable <a href> links to /pricing, /docs, /about, or /compare found on this page.'
    }
  ];

  return {
    title,
    h1,
    leadExcerpt: leadParagraph.slice(0, 220),
    wordCount,
    scriptKb: Math.round(scriptBytes / 1024),
    headingCount: headings.length,
    tableCount,
    listItemCount,
    priceTokenCount: priceMatches.length,
    metricTokenCount: metricMatches.length,
    keyPathsFound: Array.from(keyPathsFound),
    directives: {
      hasNoindex,
      hasNosnippet,
      hasTightMaxSnippet,
      maxSnippetVal,
      hasNoarchiveOrNocache,
      dataNosnippetCount,
      rawHeader: xRobotsHeader || null,
      metaRobots
    },
    checks
  };
}

export async function auditUrl(rawInput) {
  const targetUrl = normalizeAndValidateUrl(rawInput);
  const origin = targetUrl.origin;
  const targetPath = targetUrl.pathname || '/';

  // Run robots.txt, sitemap HEAD/GET, llms.txt informational check, and multi-UA probes in parallel
  const [robotsResp, sitemapResp, llmsResp, ...probeResps] = await Promise.all([
    safeFetchText(`${origin}/robots.txt`, { timeoutMs: 4500, maxBytes: 200_000 }),
    safeFetchText(`${origin}/sitemap.xml`, { timeoutMs: 4500, maxBytes: 60_000 }),
    safeFetchText(`${origin}/llms.txt`, { timeoutMs: 3500, maxBytes: 40_000 }),
    ...PROBE_AGENTS.map((agent) => safeFetchText(targetUrl.href, { ua: agent.ua, timeoutMs: 5500, maxBytes: 800_000 }))
  ]);

  const robotsValid =
    robotsResp.ok &&
    robotsResp.status === 200 &&
    !/^\s*<!doctype html|^\s*<html/i.test(robotsResp.text);

  const parsedRobots = robotsValid ? parseRobotsTxt(robotsResp.text) : { groups: [], sitemaps: [] };

  const botAccess = BOT_CATALOG.map((bot) => {
    const rule = evaluateRobotsForBot(parsedRobots, bot.token, targetPath);
    return {
      ...bot,
      allowedInRobots: rule.allowed,
      matchedGroup: rule.matchedGroup,
      matchedRule: robotsValid ? rule.matchedRule : 'No robots.txt (Default Allow)'
    };
  });

  // Evaluate WAF Probes against Browser Control
  const browserResp = probeResps[0];
  const browserWaf = classifyWafResponse(browserResp);
  const controlBlocked = browserWaf.verdict !== 'open';

  const probes = PROBE_AGENTS.map((agent, idx) => {
    const r = probeResps[idx];
    const waf = classifyWafResponse(r);
    let finalVerdict = waf.verdict;
    let note = waf.reason;
    if (idx > 0 && controlBlocked && waf.verdict !== 'open') {
      finalVerdict = 'inconclusive';
      note = `Inconclusive from edge IP (browser control also returned ${browserWaf.reason})`;
    }
    return {
      id: agent.id,
      label: agent.label,
      status: r.status,
      bytes: r.bytes,
      durationMs: r.durationMs,
      verdict: finalVerdict,
      note
    };
  });

  // Choose best HTML payload (Browser control if 200, else first 200 probe)
  const htmlSource = [browserResp, ...probeResps].find((r) => r.ok && r.status >= 200 && r.status < 400 && r.text) || browserResp;
  const quotability = analyzeRawHtmlQuotability(htmlSource.text, htmlSource.headers || {}, targetUrl);

  const sitemapPresent =
    (sitemapResp.ok && sitemapResp.status === 200 && /<(urlset|sitemapindex)\b/i.test(sitemapResp.text)) ||
    parsedRobots.sitemaps.length > 0;

  const llmsPresent =
    llmsResp.ok &&
    llmsResp.status === 200 &&
    !/^\s*<!doctype html|^\s*<html/i.test(llmsResp.text) &&
    llmsResp.text.trim().length > 20;

  // Transparent Scoring (0 - 100)
  // 1. Search Bot Access & WAF (40 pts)
  const searchBots = botAccess.filter((b) => b.group === 'search');
  const blockedSearchBots = searchBots.filter((b) => !b.allowedInRobots);
  const wafBlockedBots = probes.slice(1).filter((p) => p.verdict === 'blocked' || p.verdict === 'paywall');

  let accessScore = 40;
  accessScore -= blockedSearchBots.length * 10;
  accessScore -= wafBlockedBots.length * 9;
  accessScore = Math.max(0, accessScore);

  // 2. Grounding & Snippet Directives (15 pts)
  let directiveScore = 15;
  if (quotability.directives.hasNoindex) directiveScore = 0;
  else {
    if (quotability.directives.hasNosnippet) directiveScore -= 12;
    if (quotability.directives.hasTightMaxSnippet) directiveScore -= 8;
    if (quotability.directives.hasNoarchiveOrNocache) directiveScore -= 5;
  }
  directiveScore = Math.max(0, directiveScore);

  // 3. Raw HTML 7-Point Quotability (45 pts)
  const weights = {
    in_raw_html: 12,
    answer_first: 7,
    specific_facts: 8,
    question_headings: 5,
    tables_or_lists: 5,
    dated_attributed: 4,
    money_pages_linked: 4
  };
  let quotabilityScore = 0;
  for (const c of quotability.checks) {
    const w = weights[c.id] || 5;
    if (c.status === 'pass') quotabilityScore += w;
    else if (c.status === 'warn') quotabilityScore += Math.round(w * 0.45);
  }

  let totalScore = Math.max(0, Math.min(100, accessScore + directiveScore + quotabilityScore));
  if (quotability.wordCount < 80) {
    totalScore = Math.min(totalScore, 48);
  }

  // Build prioritized, evidence-backed recommendations (strictly following Dec-2026 evidence)
  const priorities = [];

  if (blockedSearchBots.length > 0) {
    priorities.push({
      severity: 'critical',
      title: `Unblock ${blockedSearchBots.map((b) => b.token).join(', ')} in robots.txt`,
      why: 'Blocking Search Bots (unlike GPTBot/ClaudeBot training tokens) removes your domain directly from live ChatGPT Search, Claude, Perplexity, or Google AI answers.',
      fix: 'Explicitly Allow OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, and Bingbot in robots.txt even if you disallow GPTBot/ClaudeBot for training.'
    });
  }

  if (wafBlockedBots.length > 0) {
    priorities.push({
      severity: 'critical',
      title: `CDN/WAF firewall refused ${wafBlockedBots.map((p) => p.id).join(', ')} despite robots.txt`,
      why: 'robots.txt only states preference; your CDN/Cloudflare bot rules returned a challenge/403 to live AI search user-agents.',
      fix: 'Check Cloudflare Security -> Bots / AI Scrapers & Crawlers and allow verified Search Bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot, Bingbot).'
    });
  }

  if (quotability.directives.hasNoindex || quotability.directives.hasNosnippet || quotability.directives.hasTightMaxSnippet) {
    priorities.push({
      severity: 'critical',
      title: 'Remove noindex / nosnippet restrictions blocking AI answer extraction',
      why: 'Google AI Overviews & AI Mode obey nosnippet and tight max-snippet rules; noindex removes the page completely.',
      fix: 'Remove nosnippet/noindex from meta robots and X-Robots-Tag headers on public money and documentation pages.'
    });
  }

  if (quotability.directives.hasNoarchiveOrNocache) {
    priorities.push({
      severity: 'high',
      title: 'Remove noarchive / nocache tags limiting Microsoft Copilot & Bing AI',
      why: 'Bing and Copilot honour noarchive (excludes page content from Copilot answers) and nocache (restricts grounding to URL/title only).',
      fix: 'Strip noarchive/nocache from public landing pages unless you deliberately want to opt out of Copilot citations.'
    });
  }

  const rawCheck = quotability.checks.find((c) => c.id === 'in_raw_html');
  if (rawCheck && rawCheck.status !== 'pass') {
    priorities.push({
      severity: rawCheck.status === 'fail' ? 'critical' : 'high',
      title: `Pre-render core copy & pricing into Raw SSR HTML (currently ${quotability.wordCount} raw words)`,
      why: 'ChatGPT-User, Claude-User, Perplexity-User, and most AI crawlers do NOT execute JavaScript and do NOT read JSON-LD. Facts injected after hydration are invisible.',
      fix: 'Enable SSR / static pre-rendering so >=80% of visible words, pricing numbers, and product specs exist in the initial HTML response.'
    });
  }

  const factsCheck = quotability.checks.find((c) => c.id === 'specific_facts');
  if (factsCheck && factsCheck.status !== 'pass') {
    priorities.push({
      severity: 'high',
      title: 'Surface explicit plain-text pricing, numbers, and specs on key pages',
      why: 'Answer engines lift checkable facts (prices with units, plan limits, latency/capacity numbers) from plain text, not vague slogans or script blocks.',
      fix: 'State exact starting price, free-tier scope, target audience, and 3+ concrete numeric specs in visible HTML text and comparison tables.'
    });
  }

  const answerCheck = quotability.checks.find((c) => c.id === 'answer_first');
  if (answerCheck && answerCheck.status !== 'pass') {
    priorities.push({
      severity: 'medium',
      title: 'Rewrite hero opening to be Answer-First (first 2-3 sentences)',
      why: 'Pages whose plain-English definition is buried below animations or marketing metaphors get skipped in favor of clearer third-party summaries.',
      fix: 'Place a self-contained 25-60 word paragraph directly below H1 stating what the product is, who uses it, and what measurable job it completes.'
    });
  }

  const tableCheck = quotability.checks.find((c) => c.id === 'tables_or_lists');
  const qHeadingCheck = quotability.checks.find((c) => c.id === 'question_headings');
  if ((tableCheck && tableCheck.status !== 'pass') || (qHeadingCheck && qHeadingCheck.status !== 'pass')) {
    priorities.push({
      severity: 'medium',
      title: 'Add buyer-question H2s and a native HTML <table> comparison block',
      why: 'AI assistants answer "best X for Y" and "X vs Y" prompts by lifting structured HTML tables and question-matched sections.',
      fix: 'Add 3-5 buyer-question H2 headings and a semantic <table> comparing tiers, specs, or alternatives in raw HTML.'
    });
  }

  if (!sitemapPresent) {
    priorities.push({
      severity: 'low',
      title: 'Expose /sitemap.xml and declare Sitemap: in robots.txt',
      why: 'Helps Googlebot and Bingbot (which feed AI Overviews, Copilot, and ChatGPT Search) discover newly shipped money and comparison pages faster.',
      fix: `Publish ${origin}/sitemap.xml and append "Sitemap: ${origin}/sitemap.xml" to robots.txt.`
    });
  }

  const recommendedRobotsSnippet = [
    '# Allow AI Search & Live Answer Citation Bots',
    'User-agent: OAI-SearchBot',
    'User-agent: ChatGPT-User',
    'User-agent: Claude-SearchBot',
    'User-agent: Claude-User',
    'User-agent: PerplexityBot',
    'User-agent: Googlebot',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    '# Optional: Block Model-Training Scrapers Without Losing Search Citations',
    '# Uncomment below if you want to opt out of foundation model training:',
    '# User-agent: GPTBot',
    '# User-agent: ClaudeBot',
    '# User-agent: CCBot',
    '# Disallow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`
  ].join('\n');

  return {
    tool: 'citecheck',
    version: '1.0.0',
    checkedAt: new Date().toISOString(),
    targetUrl: targetUrl.href,
    finalUrl: htmlSource.finalUrl || targetUrl.href,
    origin,
    scores: {
      total: totalScore,
      access: { score: accessScore, max: 40 },
      directives: { score: directiveScore, max: 15 },
      quotability: { score: quotabilityScore, max: 45 },
      grade: totalScore >= 82 ? 'Strong' : totalScore >= 60 ? 'Needs Work' : 'At Risk'
    },
    summary: buildSummaryLine(targetUrl.hostname, totalScore, blockedSearchBots, wafBlockedBots, quotability),
    robots: {
      found: robotsValid,
      status: robotsResp.status,
      sitemapsDeclared: parsedRobots.sitemaps,
      bots: botAccess
    },
    probes,
    sitemap: {
      found: sitemapPresent,
      status: sitemapResp.status
    },
    mythCheck: {
      llmsTxtFound: llmsPresent,
      note: 'Informational only: OpenAI, Google, Anthropic, and Perplexity do not use /llms.txt to rank or select citations. Missing llms.txt does not penalize your score.'
    },
    quotability,
    priorities: priorities.slice(0, 5),
    recommendedRobotsSnippet
  };
}

function buildSummaryLine(host, score, blockedSearchBots, wafBlockedBots, quotability) {
  if (blockedSearchBots.length > 0) {
    return `${host} blocks ${blockedSearchBots.map((b) => b.token).join(', ')} in robots.txt, preventing those AI search engines from indexing or citing it.`;
  }
  if (wafBlockedBots.length > 0) {
    return `${host} allows AI bots in robots.txt, but its firewall/WAF blocked or challenged ${wafBlockedBots.map((b) => b.id).join(', ')} during live HTTP probes.`;
  }
  if (quotability.directives.hasNoindex || quotability.directives.hasNosnippet) {
    return `${host} carries page-level noindex/nosnippet directives that prevent AI Overviews and search assistants from quoting it.`;
  }
  if (quotability.wordCount < 90) {
    return `AI search bots can reach ${host}, but raw HTML contains only ${quotability.wordCount} words (client-side JS shell), leaving non-JS AI fetchers blind.`;
  }
  if (score >= 82) {
    return `${host} is open to major AI search crawlers and exposes ${quotability.wordCount.toLocaleString()} raw SSR words; next leverage comes from multi-page prompt & third-party citation benchmarking.`;
  }
  return `AI search bots can reach ${host} (${quotability.wordCount.toLocaleString()} raw words), but gaps in plain-text facts, question headings, or structured tables reduce citation odds.`;
}
