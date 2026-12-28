#!/usr/bin/env node
/**
 * Zero-network offline pre-deploy verifier auditing dist/public against the
 * 7 offline Dec-2026 AI-crawler GEO checks (Grok W3-33):
 *   Check 1: robots.txt RFC 9309 longest-match & explicit AI crawler policies
 *   Check 3: Facts in first-byte HTML (>=80 words, no empty SPA shell, raw <table> beside datasets)
 *   Check 4: Single canonical inside first 64 KB matching exact public route & host
 *   Check 5: Zero accidental production noindex in <meta name="robots"> / X-Robots-Tag
 *   Check 6: /llms.txt valid Markdown (<100 KB, starts with "# ", not HTML, local links resolve)
 *   Check 7: datapackage.json, *.json, *.csv parse cleanly (never soft-200 HTML)
 *   Check 8: sitemap.xml valid XML, canonical existing routes, every URL linked via raw <a href=...>
 *
 * Usage:
 *   node scripts/verify-ai-crawler-geo.mjs [--dist=dist/public] [--origin=https://bhbtc.xyz] [--json]
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CURRENT_DIR =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CURRENT_DIR, "..");

const DEFAULT_ORIGIN = "https://bhbtc.xyz";
const MAX_LLMS_TXT_BYTES = 100 * 1024;
const CANONICAL_HEAD_BYTES = 65536;
const MIN_VISIBLE_WORDS = 80;

const SEARCH_CRAWLERS = [
  "OAI-SearchBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "Googlebot",
];
const TRAINING_CRAWLERS = ["GPTBot", "ClaudeBot"];
const LEGACY_NON_CANONICAL_PATHS = new Set(["/blog", "/ai", "/lab"]);

function sha256Hex(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results.sort();
}

function toPosixRelative(rootDir, filePath) {
  return path.relative(rootDir, filePath).split(path.sep).join("/");
}

function decodeBasicEntities(text) {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : " ";
    });
}

function stripNonVisibleHtml(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ");
}

function extractBodyHtml(html) {
  const match = String(html).match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  if (match) return match[1];
  return String(html).replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, " ");
}

function extractVisibleWords(htmlFragment) {
  const noCode = stripNonVisibleHtml(htmlFragment);
  const noTags = noCode.replace(/<[^>]+>/g, " ");
  const decoded = decodeBasicEntities(noTags);
  const normalized = decoded.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

function extractElementInnerHtmlById(html, idValue) {
  const openRe = new RegExp(
    `<([a-zA-Z0-9-]+)\\b[^>]*\\bid\\s*=\\s*(?:"${idValue}"|'${idValue}'|${idValue}(?=[\\s>]))[^>]*>`,
    "i"
  );
  const openMatch = openRe.exec(html);
  if (!openMatch) return null;
  const tagName = openMatch[1].toLowerCase();
  const startInner = openMatch.index + openMatch[0].length;
  const tokenRe = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, "gi");
  tokenRe.lastIndex = startInner;
  let depth = 1;
  let m;
  while ((m = tokenRe.exec(html)) !== null) {
    if (m[1]) {
      depth -= 1;
      if (depth === 0) {
        return html.slice(startInner, m.index);
      }
    } else if (!m[0].endsWith("/>")) {
      depth += 1;
    }
  }
  return html.slice(startInner);
}

function parseTagAttributes(tagStr) {
  const attrs = Object.create(null);
  const inner = tagStr
    .replace(/^<\s*[a-zA-Z0-9-]+\s*/, "")
    .replace(/\/?\s*>$/, "");
  const attrRe =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = attrRe.exec(inner)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[name] = decodeBasicEntities(val);
  }
  return attrs;
}

function extractTags(html, tagName) {
  const tags = [];
  const re = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
  let m;
  while ((m = re.exec(html)) !== null) {
    tags.push(parseTagAttributes(m[0]));
  }
  return tags;
}

function expectedPathForHtmlRel(relPosix) {
  if (relPosix === "index.html") return "/";
  if (relPosix.endsWith("/index.html")) {
    return `/${relPosix.slice(0, -"/index.html".length)}`;
  }
  return `/${relPosix}`;
}

function inspectContainedRealFile(rootDir, realRootDir, targetPath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  const rootPrefix = resolvedRoot.endsWith(path.sep)
    ? resolvedRoot
    : `${resolvedRoot}${path.sep}`;
  const realRootPrefix = realRootDir.endsWith(path.sep)
    ? realRootDir
    : `${realRootDir}${path.sep}`;

  if (!resolvedTarget.startsWith(rootPrefix)) {
    return { ok: false, reason: "outside" };
  }

  const relFromRoot = path.relative(resolvedRoot, resolvedTarget);
  const segments = relFromRoot.split(path.sep).filter(Boolean);
  if (segments.length === 0) {
    return { ok: false, reason: "outside" };
  }

  let current = resolvedRoot;
  for (let i = 0; i < segments.length; i += 1) {
    current = path.join(current, segments[i]);
    let st;
    try {
      st = fs.lstatSync(current);
    } catch (err) {
      if (err?.code === "ENOENT" || err?.code === "ENOTDIR") {
        return { ok: false, reason: "missing" };
      }
      return { ok: false, reason: "unreadable" };
    }
    if (st.isSymbolicLink()) {
      try {
        const realResolved = fs.realpathSync(resolvedTarget);
        if (!realResolved.startsWith(realRootPrefix)) {
          return { ok: false, reason: "symlink-escape", realPath: realResolved };
        }
      } catch {
        return { ok: false, reason: "symlink-escape" };
      }
      return { ok: false, reason: "symlink" };
    }
    if (i < segments.length - 1 && !st.isDirectory()) {
      return { ok: false, reason: "missing" };
    }
    if (i === segments.length - 1 && !st.isFile()) {
      return { ok: false, reason: "not-file" };
    }
  }

  let realTarget;
  try {
    realTarget = fs.realpathSync(resolvedTarget);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (!realTarget.startsWith(realRootPrefix)) {
    return { ok: false, reason: "symlink-escape", realPath: realTarget };
  }
  try {
    if (!fs.statSync(realTarget).isFile()) {
      return { ok: false, reason: "not-file" };
    }
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  return { ok: true, realPath: realTarget };
}

function resolveLocalUrlToFile(distDir, siteOrigin, rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let parsed;
  try {
    parsed = new URL(rawUrl, siteOrigin);
  } catch {
    return null;
  }
  const expectedOrigin = new URL(siteOrigin).origin;
  if (parsed.origin !== expectedOrigin) return null;

  let pathname = parsed.pathname || "/";
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (pathname.includes("..") || pathname.includes("\\")) return null;

  const trimmed = pathname.replace(/^\/+/, "");
  const resolvedDist = path.resolve(distDir);
  let realDist;
  try {
    realDist = fs.realpathSync(resolvedDist);
  } catch {
    return null;
  }
  if (!trimmed) {
    const rootIndex = path.join(resolvedDist, "index.html");
    const check = inspectContainedRealFile(resolvedDist, realDist, rootIndex);
    return check.ok ? rootIndex : null;
  }

  const exactCandidate = path.resolve(resolvedDist, trimmed);
  if (inspectContainedRealFile(resolvedDist, realDist, exactCandidate).ok) {
    return exactCandidate;
  }

  const dirIndexCandidate = path.resolve(resolvedDist, trimmed, "index.html");
  if (inspectContainedRealFile(resolvedDist, realDist, dirIndexCandidate).ok) {
    return dirIndexCandidate;
  }

  return null;
}

// ---------------------------------------------------------------------------
// Check 1: robots.txt (RFC 9309 longest-match)
// ---------------------------------------------------------------------------

export function parseRobotsTxt(content) {
  const lines = String(content).replace(/^\uFEFF/, "").split(/\r?\n/);
  const groups = [];
  const sitemaps = [];
  let currentGroup = null;
  let sawRuleInCurrentGroup = false;

  for (const rawLine of lines) {
    const trimmedRaw = rawLine.trim();
    if (!trimmedRaw) {
      // Blank line terminates preceding User-agent group (prevents rule bleed across groups)
      if (currentGroup) {
        groups.push(currentGroup);
        currentGroup = null;
        sawRuleInCurrentGroup = false;
      }
      continue;
    }
    // Comment-only lines inside a group must NOT terminate the active User-agent group
    if (trimmedRaw.startsWith("#")) {
      continue;
    }
    const cleanLine = rawLine.replace(/#.*$/, "").trim();
    if (!cleanLine) {
      continue;
    }
    const colonIdx = cleanLine.indexOf(":");
    if (colonIdx === -1) continue;
    const directive = cleanLine.slice(0, colonIdx).trim().toLowerCase();
    const value = cleanLine.slice(colonIdx + 1).trim();

    if (directive === "sitemap") {
      if (value) sitemaps.push(value);
      continue;
    }

    if (directive === "user-agent") {
      if (!currentGroup || sawRuleInCurrentGroup) {
        if (currentGroup) groups.push(currentGroup);
        currentGroup = { userAgents: [], rules: [] };
        sawRuleInCurrentGroup = false;
      }
      if (value) currentGroup.userAgents.push(value);
      continue;
    }

    if (directive === "allow" || directive === "disallow") {
      if (!currentGroup) continue;
      sawRuleInCurrentGroup = true;
      currentGroup.rules.push({
        type: directive,
        pattern: value,
      });
      continue;
    }

    if (currentGroup) {
      sawRuleInCurrentGroup = true;
    }
  }

  if (currentGroup) {
    groups.push(currentGroup);
  }

  return { groups, sitemaps };
}

function robotsPatternToRegex(pattern) {
  const endsWithDollar = pattern.endsWith("$");
  const core = endsWithDollar ? pattern.slice(0, -1) : pattern;
  let regexSrc = "^";
  for (const ch of core) {
    if (ch === "*") {
      regexSrc += ".*";
    } else {
      regexSrc += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  if (endsWithDollar) regexSrc += "$";
  return new RegExp(regexSrc);
}

export function evaluateRobotsAccess(parsedRobots, userAgent, requestPath) {
  const targetUa = String(userAgent).toLowerCase().split("/", 1)[0].trim();
  const specificRules = [];
  const wildcardRules = [];
  let hasExplicitGroup = false;

  for (const group of parsedRobots.groups) {
    let matchedSpecific = false;
    let matchedWildcard = false;
    for (const ua of group.userAgents) {
      const normalizedUa = ua.toLowerCase().split("/", 1)[0].trim();
      if (normalizedUa === targetUa) {
        matchedSpecific = true;
      } else if (normalizedUa === "*") {
        matchedWildcard = true;
      }
    }
    if (matchedSpecific) {
      hasExplicitGroup = true;
      specificRules.push(...group.rules);
    } else if (matchedWildcard) {
      wildcardRules.push(...group.rules);
    }
  }

  const activeRules = hasExplicitGroup ? specificRules : wildcardRules;
  let bestMatch = null;

  for (const rule of activeRules) {
    // RFC 9309: empty Allow/Disallow rule values are ignored
    if (rule.pattern === "") {
      continue;
    }
    const pattern = rule.pattern.startsWith("/")
      ? rule.pattern
      : `/${rule.pattern}`;
    const re = robotsPatternToRegex(pattern);
    if (!re.test(requestPath)) continue;

    const matchLen = pattern.length;
    if (
      !bestMatch ||
      matchLen > bestMatch.matchLen ||
      (matchLen === bestMatch.matchLen &&
        rule.type === "allow" &&
        bestMatch.type === "disallow")
    ) {
      bestMatch = {
        type: rule.type,
        pattern,
        matchLen,
      };
    }
  }

  return {
    allowed: bestMatch ? bestMatch.type === "allow" : true,
    hasExplicitGroup,
    matchedRule: bestMatch,
  };
}

export function checkRobotsTxt(distDir, options = {}) {
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;
  const allowExplicitTrainingDisallow = Boolean(
    options.allowExplicitTrainingDisallow
  );
  const robotsPath = path.join(distDir, "robots.txt");
  const failures = [];

  if (!fs.existsSync(robotsPath)) {
    return {
      check: "Check 1 (robots.txt)",
      ok: false,
      failures: ["Missing robots.txt in dist/"],
      details: {},
    };
  }

  const raw = fs.readFileSync(robotsPath, "utf8");
  const parsed = parseRobotsTxt(raw);
  const testPaths = options.testPaths || [
    "/",
    "/writing",
    "/projects",
    "/about",
    "/contact",
    "/data/whitepapers.html",
    "/q/email-1",
    "/llms.txt",
  ];

  // Check wildcard * has no accidental Disallow: /
  const wildcardGroups = parsed.groups.filter((g) =>
    g.userAgents.some((ua) => ua.trim() === "*")
  );
  if (wildcardGroups.length === 0) {
    failures.push("robots.txt is missing a User-agent: * fallback group");
  }
  const wildcardRoot = evaluateRobotsAccess(parsed, "__unknown_bot__", "/");
  if (!wildcardRoot.allowed) {
    failures.push(
      `robots.txt User-agent: * accidentally blocks "/" (${wildcardRoot.matchedRule?.pattern || "Disallow"})`
    );
  }

  // Search crawlers MUST be explicitly allowed (or allowed under RFC 9309 without Disallow: /)
  // and on bhbtc.xyz we enforce explicit entries for all 4 search bots too.
  for (const bot of SEARCH_CRAWLERS) {
    const rootEval = evaluateRobotsAccess(parsed, bot, "/");
    if (!rootEval.hasExplicitGroup) {
      failures.push(`robots.txt is missing explicit User-agent: ${bot} policy`);
    }
    for (const p of testPaths) {
      const res = evaluateRobotsAccess(parsed, bot, p);
      if (!res.allowed) {
        failures.push(
          `robots.txt disallows ${bot} on ${p} via ${res.matchedRule?.pattern}`
        );
      }
    }
  }

  // Training crawlers GPTBot & ClaudeBot MUST have explicit policy (zero accidental Disallow: /)
  const trainingPolicies = {};
  for (const bot of TRAINING_CRAWLERS) {
    const res = evaluateRobotsAccess(parsed, bot, "/");
    trainingPolicies[bot] = {
      explicit: res.hasExplicitGroup,
      policy: res.allowed ? "allow" : "disallow",
    };
    if (!res.hasExplicitGroup) {
      failures.push(
        `robots.txt is missing explicit User-agent: ${bot} policy (must be explicit allow or disallow, not inherited)`
      );
    } else if (!res.allowed && !allowExplicitTrainingDisallow) {
      failures.push(
        `robots.txt blocks ${bot} on "/" (${res.matchedRule?.pattern}); expected explicit Allow: / (zero accidental Disallow: /)`
      );
    }
  }

  const expectedSitemap = `${new URL(siteOrigin).origin}/sitemap.xml`;
  if (!parsed.sitemaps.includes(expectedSitemap)) {
    failures.push(
      `robots.txt missing Sitemap: ${expectedSitemap} (found: ${parsed.sitemaps.join(", ") || "none"})`
    );
  }

  return {
    check: "Check 1 (robots.txt)",
    ok: failures.length === 0,
    failures,
    details: {
      groupsCount: parsed.groups.length,
      sitemaps: parsed.sitemaps,
      trainingPolicies,
    },
  };
}

// ---------------------------------------------------------------------------
// Check 3: Facts in first-byte HTML
// ---------------------------------------------------------------------------

export function checkFirstByteHtmlFacts(distDir, options = {}) {
  const minWords = options.minWords ?? MIN_VISIBLE_WORDS;
  const requiredDatasets = options.requiredDatasets || [
    "whitepapers",
    "satoshi-archive-index",
  ];
  const failures = [];
  const allFiles = walkFiles(distDir);
  const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));

  if (htmlFiles.length === 0) {
    return {
      check: "Check 3 (first-byte HTML facts)",
      ok: false,
      failures: ["No HTML files found in dist/"],
      details: {},
    };
  }

  const wordCounts = {};
  for (const file of htmlFiles) {
    const rel = toPosixRelative(distDir, file);
    const raw = fs.readFileSync(file, "utf8");
    const bodyHtml = extractBodyHtml(raw);
    const words = extractVisibleWords(bodyHtml);
    wordCounts[rel] = words.length;

    if (words.length < minWords) {
      failures.push(
        `${rel}: only ${words.length} visible non-script/style words in first-byte HTML (required >= ${minWords})`
      );
    }

    for (const mountId of ["root", "app"]) {
      const mountInner = extractElementInnerHtmlById(bodyHtml, mountId);
      if (mountInner !== null) {
        const mountWords = extractVisibleWords(mountInner);
        if (mountWords.length < minWords) {
          failures.push(
            `${rel}: empty/thin SPA mount #${mountId} (${mountWords.length} visible words; required >= ${minWords})`
          );
        }
      }
    }
  }

  // Every public JSON/CSV dataset under data/ must have a sibling static HTML page
  // containing raw <table>, <thead>, and <th> (not JS-hydrated).
  const dataDir = path.join(distDir, "data");
  const datasetStems = new Set(requiredDatasets);
  if (fs.existsSync(dataDir)) {
    for (const f of fs.readdirSync(dataDir)) {
      if (f.endsWith(".json") || f.endsWith(".csv")) {
        datasetStems.add(f.replace(/\.(json|csv)$/i, ""));
      }
    }
  }

  const checkedDatasetPages = [];
  for (const stem of [...datasetStems].sort()) {
    const siblingHtmlPath = path.join(dataDir, `${stem}.html`);
    if (!fs.existsSync(siblingHtmlPath)) {
      failures.push(
        `Dataset "${stem}" is missing sibling static HTML table page at data/${stem}.html`
      );
      continue;
    }
    const rawSibling = fs.readFileSync(siblingHtmlPath, "utf8");
    const nonScriptSibling = stripNonVisibleHtml(rawSibling);
    const hasTable = /<table\b/i.test(nonScriptSibling);
    const hasThead = /<thead\b/i.test(nonScriptSibling);
    const hasTh = /<th\b/i.test(nonScriptSibling);
    const hasTbody = /<tbody\b/i.test(nonScriptSibling);
    if (!hasTable || !hasThead || !hasTh || !hasTbody) {
      failures.push(
        `data/${stem}.html missing raw static table markup (table=${hasTable}, thead=${hasThead}, th=${hasTh}, tbody=${hasTbody})`
      );
    }
    checkedDatasetPages.push(`data/${stem}.html`);
  }

  return {
    check: "Check 3 (first-byte HTML facts)",
    ok: failures.length === 0,
    failures,
    details: {
      htmlCount: htmlFiles.length,
      minWordsFound: Math.min(...Object.values(wordCounts)),
      datasetHtmlPages: checkedDatasetPages,
    },
  };
}

// ---------------------------------------------------------------------------
// Check 4: Single canonical inside first 64 KB
// ---------------------------------------------------------------------------

export function checkCanonicals(distDir, options = {}) {
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;
  const expectedHost = new URL(siteOrigin).hostname.toLowerCase();
  const failures = [];
  const htmlFiles = walkFiles(distDir).filter((f) => f.endsWith(".html"));
  const seenCanonicals = new Map();

  for (const file of htmlFiles) {
    const rel = toPosixRelative(distDir, file);
    const buf = fs.readFileSync(file);
    const fullHtml = buf.toString("utf8");
    const first64KbHtml = buf
      .subarray(0, CANONICAL_HEAD_BYTES)
      .toString("utf8");

    const stripHeadNoise = (htmlFragment, stripUnclosed) => {
      let cleaned = stripNonVisibleHtml(htmlFragment);
      if (stripUnclosed) {
        cleaned = cleaned
          .replace(/<!--[\s\S]*$/g, " ")
          .replace(/<(?:script|style|noscript)\b[\s\S]*$/gi, " ");
      }
      return cleaned;
    };

    const visibleFullHtml = stripHeadNoise(fullHtml, false);
    const visibleFirst64KbHtml = stripHeadNoise(first64KbHtml, true);

    const isCanonicalLink = (attrs) => {
      if (!attrs.rel) return false;
      const tokens = attrs.rel.toLowerCase().split(/\s+/).filter(Boolean);
      return tokens.includes("canonical");
    };

    const fullLinks = extractTags(visibleFullHtml, "link").filter(
      isCanonicalLink
    );
    const headMatch = visibleFullHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    const canonicalInHead = headMatch
      ? extractTags(headMatch[1], "link").filter(isCanonicalLink)
      : [];
    const headLinks = extractTags(visibleFirst64KbHtml, "link").filter(
      isCanonicalLink
    );

    if (fullLinks.length !== 1) {
      failures.push(
        `${rel}: expected exactly 1 <link rel="canonical"> in document, found ${fullLinks.length}`
      );
      continue;
    }
    if (canonicalInHead.length !== 1) {
      failures.push(
        `${rel}: <link rel="canonical"> must appear inside <head>...</head>`
      );
      continue;
    }
    if (headLinks.length !== 1) {
      failures.push(
        `${rel}: <link rel="canonical"> must appear completely inside first ${CANONICAL_HEAD_BYTES} bytes`
      );
      continue;
    }

    const href = fullLinks[0].href || "";
    let parsed;
    try {
      parsed = new URL(href);
    } catch {
      failures.push(`${rel}: invalid canonical href ${JSON.stringify(href)}`);
      continue;
    }

    if (parsed.protocol !== "https:") {
      failures.push(`${rel}: canonical must use https://, got ${href}`);
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host !== expectedHost ||
      host.endsWith(".github.io") ||
      host.endsWith(".pages.dev")
    ) {
      failures.push(
        `${rel}: canonical host must be ${expectedHost} (never github.io/pages.dev), got ${host}`
      );
    }

    const expectedPath = expectedPathForHtmlRel(rel);
    if (parsed.pathname !== expectedPath || parsed.search || parsed.hash) {
      failures.push(
        `${rel}: canonical URL path mismatch — expected ${siteOrigin}${expectedPath}, got ${href}`
      );
    }

    const prevOwner = seenCanonicals.get(href);
    if (prevOwner) {
      failures.push(
        `Duplicate canonical "${href}" shared by ${prevOwner} and ${rel}`
      );
    } else {
      seenCanonicals.set(href, rel);
    }
  }

  return {
    check: "Check 4 (single canonical in first 64 KB)",
    ok: failures.length === 0,
    failures,
    details: {
      htmlCount: htmlFiles.length,
      uniqueCanonicals: seenCanonicals.size,
      canonicalMap: Object.fromEntries(
        [...seenCanonicals.entries()].map(([u, r]) => [r, u])
      ),
    },
  };
}

// ---------------------------------------------------------------------------
// Check 5: No accidental production noindex
// ---------------------------------------------------------------------------

export function checkNoindex(distDir) {
  const failures = [];
  const htmlFiles = walkFiles(distDir).filter((f) => f.endsWith(".html"));
  const ROBOT_META_NAMES = new Set([
    "robots",
    "googlebot",
    "bingbot",
    "oai-searchbot",
    "perplexitybot",
    "claudebot",
    "claude-searchbot",
    "gptbot",
    "slurp",
    "duckduckbot",
  ]);

  for (const file of htmlFiles) {
    const rel = toPosixRelative(distDir, file);
    const html = stripNonVisibleHtml(fs.readFileSync(file, "utf8"));
    const metas = extractTags(html, "meta");
    for (const meta of metas) {
      const metaName = (meta.name || "").toLowerCase().trim();
      const httpEquiv = (meta["http-equiv"] || "").toLowerCase().trim();
      if (ROBOT_META_NAMES.has(metaName) || httpEquiv === "x-robots-tag") {
        const tokens = (meta.content || "")
          .toLowerCase()
          .split(/[\s,;]+/)
          .filter(Boolean);
        if (tokens.includes("noindex") || tokens.includes("none")) {
          failures.push(
            `${rel}: accidental production noindex in <meta ${metaName ? `name="${metaName}"` : `http-equiv="${httpEquiv}"`} content="${meta.content}">`
          );
        }
      }
    }
  }

  return {
    check: "Check 5 (no production noindex)",
    ok: failures.length === 0,
    failures,
    details: { htmlCount: htmlFiles.length },
  };
}

// ---------------------------------------------------------------------------
// Check 6: /llms.txt valid Markdown & local URL resolution
// ---------------------------------------------------------------------------

export function checkLlmsTxt(distDir, options = {}) {
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;
  const expectedHost = new URL(siteOrigin).hostname.toLowerCase();
  const llmsPath = path.join(distDir, "llms.txt");
  const failures = [];

  if (!fs.existsSync(llmsPath)) {
    return {
      check: "Check 6 (/llms.txt)",
      ok: false,
      failures: ["Missing /llms.txt in dist/"],
      details: {},
    };
  }

  const buf = fs.readFileSync(llmsPath);
  const text = buf.toString("utf8");
  const trimmed = text.trimStart();

  if (buf.byteLength === 0) {
    failures.push("/llms.txt is empty");
  }
  if (buf.byteLength >= MAX_LLMS_TXT_BYTES) {
    failures.push(
      `/llms.txt is ${buf.byteLength} bytes (must be < ${MAX_LLMS_TXT_BYTES} bytes)`
    );
  }
  if (/^<!doctype\b|^<html\b/i.test(trimmed)) {
    failures.push("/llms.txt is HTML instead of Markdown");
  }
  if (!trimmed.startsWith("# ")) {
    failures.push('/llms.txt must start with a Markdown H1 ("# ")');
  }

  // Extract concrete local URLs (skipping template placeholders containing < or {)
  const candidateUrls = new Set();
  for (const m of text.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
    candidateUrls.add(m[1]);
  }
  for (const m of text.matchAll(/https?:\/\/[^\s)>\]|"']+/g)) {
    const cleaned = m[0].replace(/[.,;:]+$/, "");
    candidateUrls.add(cleaned);
  }

  const checkedLocalUrls = [];
  for (const rawUrl of candidateUrls) {
    if (/[<>{}]/.test(rawUrl)) continue;
    let parsed;
    try {
      parsed = new URL(rawUrl, siteOrigin);
    } catch {
      continue;
    }
    const isLocal =
      rawUrl.startsWith("/") || parsed.hostname.toLowerCase() === expectedHost;
    if (!isLocal) continue;

    checkedLocalUrls.push(rawUrl);
    const resolvedFile = resolveLocalUrlToFile(distDir, siteOrigin, rawUrl);
    if (!resolvedFile) {
      failures.push(`/llms.txt local URL does not resolve in dist/: ${rawUrl}`);
    }
  }

  return {
    check: "Check 6 (/llms.txt)",
    ok: failures.length === 0,
    failures,
    details: {
      bytes: buf.byteLength,
      checkedLocalUrlsCount: checkedLocalUrls.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Check 7: datapackage.json, *.json, *.csv clean parsing (no soft-200 HTML)
// ---------------------------------------------------------------------------

export function parseStrictCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let atFieldStart = true;
  let justClosedQuote = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (justClosedQuote) {
      if (ch === ",") {
        row.push(field);
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else if (ch === "\r") {
        if (text[i + 1] !== "\n") {
          throw new Error(`Stray CR after closing quote at index ${i}`);
        }
        i += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else {
        throw new Error(
          `Unexpected char ${JSON.stringify(ch)} after closing quote at index ${i}`
        );
      }
      continue;
    }

    if (ch === '"') {
      if (!atFieldStart) {
        throw new Error(`Unexpected mid-field quote at index ${i}`);
      }
      inQuotes = true;
      atFieldStart = false;
    } else if (ch === ",") {
      row.push(field);
      field = "";
      atFieldStart = true;
    } else if (ch === "\r") {
      if (text[i + 1] !== "\n") {
        throw new Error(`Bare CR in unquoted field at index ${i}`);
      }
      i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      atFieldStart = true;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      atFieldStart = true;
    } else {
      field += ch;
      atFieldStart = false;
    }
  }

  if (inQuotes) {
    throw new Error("Unclosed quoted field at EOF");
  }
  if (!atFieldStart || justClosedQuote || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function checkDatasets(distDir, options = {}) {
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;
  const failures = [];
  const allFiles = walkFiles(distDir);
  const jsonFiles = allFiles.filter((f) => f.endsWith(".json"));
  const csvFiles = allFiles.filter((f) => f.endsWith(".csv"));

  if (jsonFiles.length === 0 && csvFiles.length === 0) {
    return {
      check: "Check 7 (JSON/CSV datasets)",
      ok: false,
      failures: ["No .json or .csv dataset files found in dist/"],
      details: {},
    };
  }

  for (const file of [...jsonFiles, ...csvFiles]) {
    const rel = toPosixRelative(distDir, file);
    const raw = fs.readFileSync(file, "utf8");
    const trimmed = raw.trimStart();
    if (
      /^<!doctype\b|^<html\b|^<head\b|^<body\b|^</i.test(trimmed) ||
      /^"\s*<(?:!doctype|html|head|body|script)\b/i.test(trimmed)
    ) {
      failures.push(`${rel}: contains HTML markup (soft-200 HTML shell)`);
      continue;
    }

    if (file.endsWith(".json")) {
      try {
        JSON.parse(raw);
      } catch (err) {
        failures.push(`${rel}: invalid JSON (${err.message})`);
      }
    } else {
      try {
        const rows = parseStrictCsv(raw);
        if (rows.length < 2) {
          failures.push(`${rel}: CSV must contain a header and >=1 data row`);
          continue;
        }
        const width = rows[0].length;
        for (let r = 1; r < rows.length; r += 1) {
          if (rows[r].length !== width) {
            failures.push(
              `${rel}: CSV row ${r + 1} has ${rows[r].length} columns (expected ${width})`
            );
            break;
          }
        }
      } catch (err) {
        failures.push(`${rel}: invalid RFC 4180 CSV (${err.message})`);
      }
    }
  }

  // Validate Frictionless datapackage.json integrity
  const resolvedDist = path.resolve(distDir);
  const resolvedDataDir = path.resolve(resolvedDist, "data");
  const dpPath = path.join(resolvedDataDir, "datapackage.json");
  let dataDirLstat = null;
  try {
    dataDirLstat = fs.lstatSync(resolvedDataDir);
  } catch {
    dataDirLstat = null;
  }
  if (!dataDirLstat || dataDirLstat.isSymbolicLink() || !dataDirLstat.isDirectory()) {
    failures.push(
      dataDirLstat?.isSymbolicLink()
        ? "data/ directory must not be a symlink"
        : "Missing data/datapackage.json in dist/"
    );
  } else {
    const realDist = fs.realpathSync(resolvedDist);
    const realDistPrefix = realDist.endsWith(path.sep)
      ? realDist
      : `${realDist}${path.sep}`;
    const realDataDir = fs.realpathSync(resolvedDataDir);
    const dpCheck = inspectContainedRealFile(resolvedDataDir, realDataDir, dpPath);
    if (!realDataDir.startsWith(realDistPrefix)) {
      failures.push("data/ directory escapes dist/ via realpath");
    } else if (!dpCheck.ok) {
      failures.push(
        dpCheck.reason === "symlink-escape" || dpCheck.reason === "symlink"
          ? "data/datapackage.json must not be a symlink"
          : "Missing data/datapackage.json in dist/"
      );
    } else {
      try {
        const dp = JSON.parse(fs.readFileSync(dpCheck.realPath, "utf8"));
        if (dp.profile !== "data-package") {
          failures.push(
            `data/datapackage.json invalid profile: ${String(dp.profile)}`
          );
        }
        if (!Array.isArray(dp.resources) || dp.resources.length === 0) {
          failures.push("data/datapackage.json has no resources");
        } else {
          for (const res of dp.resources) {
            const rawResPath = typeof res?.path === "string" ? res.path : "";
            const resSegments = rawResPath.split("/");
            const hasUnsafeRelPath =
              !rawResPath ||
              rawResPath.startsWith("/") ||
              rawResPath.includes("\\") ||
              rawResPath.includes("\0") ||
              resSegments.some((seg) => !seg || seg === "." || seg === "..");
            const targetPath = path.resolve(resolvedDataDir, rawResPath);
            if (hasUnsafeRelPath) {
              failures.push(
                `datapackage.json resource missing on disk: data/${res?.path}`
              );
              continue;
            }
            const targetCheck = inspectContainedRealFile(
              resolvedDataDir,
              realDataDir,
              targetPath
            );
            if (!targetCheck.ok) {
              if (targetCheck.reason === "symlink-escape") {
                failures.push(
                  `datapackage.json resource escapes data directory via symlink: data/${res.path}`
                );
              } else if (targetCheck.reason === "symlink") {
                failures.push(
                  `datapackage.json resource must not be a symlink: data/${res.path}`
                );
              } else {
                failures.push(
                  `datapackage.json resource missing on disk: data/${res.path}`
                );
              }
              continue;
            }
            const buf = fs.readFileSync(targetCheck.realPath);
            if (res.bytes !== buf.byteLength) {
              failures.push(
                `datapackage.json bytes mismatch for ${res.path}: expected ${buf.byteLength}, got ${res.bytes}`
              );
            }
            const actualHash = `sha256:${sha256Hex(buf)}`;
            if (res.hash !== actualHash) {
              failures.push(
                `datapackage.json hash mismatch for ${res.path}: expected ${actualHash}, got ${res.hash}`
              );
            }
            const expectedUrl = `${new URL(siteOrigin).origin}/data/${res.path}`;
            if (res.url !== expectedUrl) {
              failures.push(
                `datapackage.json URL mismatch for ${res.path}: expected ${expectedUrl}, got ${res.url}`
              );
            }
            if (res.format === "csv" && Array.isArray(res.schema?.fields)) {
              const parsedRows = parseStrictCsv(buf.toString("utf8"));
              const expectedCols = res.schema.fields.map((f) => f.name);
              const actualCols = parsedRows[0] || [];
              if (
                actualCols.length !== expectedCols.length ||
                expectedCols.some((col, idx) => actualCols[idx] !== col)
              ) {
                failures.push(
                  `datapackage.json CSV schema header mismatch for ${res.path}: expected [${expectedCols.join(",")}], got [${actualCols.join(",")}]`
                );
              }
            }
            if (typeof res.row_count === "number") {
              const text = buf.toString("utf8");
              let actualRows = null;
              if (res.format === "csv") {
                actualRows = Math.max(0, parseStrictCsv(text).length - 1);
              } else if (res.format === "json") {
                const parsed = JSON.parse(text);
                if (Array.isArray(parsed.stages)) actualRows = parsed.stages.length;
                else if (Array.isArray(parsed.entries)) {
                  actualRows = parsed.entries.length;
                }
              }
              if (actualRows !== null && actualRows !== res.row_count) {
                failures.push(
                  `datapackage.json row_count mismatch for ${res.path}: expected ${actualRows}, got ${res.row_count}`
                );
              }
            }
          }
        }
      } catch (err) {
        failures.push(`data/datapackage.json parse error: ${err.message}`);
      }
    }
  }

  return {
    check: "Check 7 (JSON/CSV datasets)",
    ok: failures.length === 0,
    failures,
    details: {
      jsonCount: jsonFiles.length,
      csvCount: csvFiles.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Check 8: sitemap.xml valid XML, canonical existing routes, raw HTML <a href>
// ---------------------------------------------------------------------------

export function checkSitemapAndLinks(distDir, options = {}) {
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;
  const expectedOrigin = new URL(siteOrigin).origin;
  const sitemapPath = path.join(distDir, "sitemap.xml");
  const failures = [];

  if (!fs.existsSync(sitemapPath)) {
    return {
      check: "Check 8 (sitemap.xml + raw HTML links)",
      ok: false,
      failures: ["Missing sitemap.xml in dist/"],
      details: {},
    };
  }

  const xml = fs.readFileSync(sitemapPath, "utf8").replace(/^\uFEFF/, "");
  const trimmed = xml.trim();
  if (!trimmed.startsWith("<?xml")) {
    failures.push("sitemap.xml missing XML declaration <?xml ...?>");
  }
  const urlsetStart = trimmed.match(/<urlset\b[^>]*>/);
  const urlsetEnd = trimmed.endsWith("</urlset>");
  if (!urlsetStart || !urlsetEnd) {
    failures.push("sitemap.xml missing valid <urlset>...</urlset> wrapper");
  }

  // Strip XML declaration and <urlset> wrapper, then strictly validate <url><loc>...</loc></url> blocks
  const bodyXml = trimmed
    .replace(/^<\?xml[^>]*\?>\s*/i, "")
    .replace(/^<urlset\b[^>]*>/i, "")
    .replace(/<\/urlset>\s*$/i, "");

  // Reject unescaped & (not &amp; &lt; &gt; &quot; &apos; &#...;)
  if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(bodyXml)) {
    failures.push("sitemap.xml contains unescaped '&' XML entity");
  }

  const urlBlockRe = /<url>([\s\S]*?)<\/url>/g;
  const locs = [];
  let cursor = 0;
  let m;
  while ((m = urlBlockRe.exec(bodyXml)) !== null) {
    const gap = bodyXml.slice(cursor, m.index).trim();
    if (gap) {
      failures.push(`sitemap.xml unexpected content outside <url>: ${gap.slice(0, 80)}`);
    }
    cursor = m.index + m[0].length;
    const inner = m[1];
    const ALLOWED_URL_CHILDREN = new Set([
      "loc",
      "lastmod",
      "changefreq",
      "priority",
    ]);
    const childRe = /<([a-zA-Z0-9_-]+)>([^<]*)<\/([a-zA-Z0-9_-]+)>/g;
    let childCursor = 0;
    let cm;
    const locValues = [];
    while ((cm = childRe.exec(inner)) !== null) {
      const childGap = inner.slice(childCursor, cm.index).trim();
      if (childGap) {
        failures.push(
          `sitemap.xml malformed XML inside <url>: ${childGap.slice(0, 80)}`
        );
      }
      childCursor = cm.index + cm[0].length;
      if (cm[1] !== cm[3] || !ALLOWED_URL_CHILDREN.has(cm[1])) {
        failures.push(
          `sitemap.xml mismatched or unsupported tag <${cm[1]}>...</${cm[3]}> inside <url>`
        );
        continue;
      }
      if (cm[1] === "loc") {
        locValues.push(decodeBasicEntities(cm[2].trim()));
      }
    }
    const childTail = inner.slice(childCursor).trim();
    if (childTail) {
      failures.push(
        `sitemap.xml unclosed or trailing XML inside <url>: ${childTail.slice(0, 80)}`
      );
    }
    if (locValues.length !== 1 || !locValues[0]) {
      failures.push(
        `sitemap.xml <url> block must contain exactly one non-empty <loc>, found ${locValues.length}`
      );
      continue;
    }
    locs.push(locValues[0]);
  }
  const tailGap = bodyXml.slice(cursor).trim();
  if (tailGap) {
    failures.push(`sitemap.xml trailing malformed XML: ${tailGap.slice(0, 80)}`);
  }
  if (locs.length === 0) {
    failures.push("sitemap.xml contains zero <loc> URLs");
  }

  // Extract all raw <a href=...> targets across HTML pages in dist/
  const htmlFiles = walkFiles(distDir).filter((f) => f.endsWith(".html"));
  const htmlHrefSet = new Set();
  const canonicalByFile = new Map();

  for (const file of htmlFiles) {
    const rawHtml = fs.readFileSync(file, "utf8");
    const canonicalTags = extractTags(rawHtml, "link").filter((attrs) =>
      (attrs.rel || "").toLowerCase().split(/\s+/).includes("canonical")
    );
    if (canonicalTags[0]?.href) {
      canonicalByFile.set(path.resolve(file), canonicalTags[0].href);
    }

    const visibleHtml = stripNonVisibleHtml(rawHtml);
    for (const anchor of extractTags(visibleHtml, "a")) {
      const href = (anchor.href || "").trim();
      if (!href || href.startsWith("#")) continue;
      try {
        const parsed = new URL(href, expectedOrigin);
        if (parsed.origin === expectedOrigin) {
          htmlHrefSet.add(`${parsed.origin}${parsed.pathname}`);
        }
      } catch {
        // Ignore non-URL hrefs
      }
    }
  }

  const seenLocs = new Set();
  const allowedNonHtmlPaths = new Set(
    options.allowedNonHtmlSitemapPaths ?? [
      "/llms.txt",
      "/ai/profile.json",
    ]
  );
  for (const loc of locs) {
    if (seenLocs.has(loc)) {
      failures.push(`sitemap.xml duplicate <loc>: ${loc}`);
      continue;
    }
    seenLocs.add(loc);

    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      failures.push(`sitemap.xml invalid URL: ${loc}`);
      continue;
    }

    if (parsed.origin !== expectedOrigin) {
      failures.push(
        `sitemap.xml URL host/scheme mismatch (expected ${expectedOrigin}): ${loc}`
      );
      continue;
    }

    if (parsed.search || parsed.hash) {
      failures.push(
        `sitemap.xml URL must not include query string or fragment: ${loc}`
      );
      continue;
    }

    if (LEGACY_NON_CANONICAL_PATHS.has(parsed.pathname)) {
      failures.push(`sitemap.xml contains legacy non-canonical route: ${loc}`);
    }

    const resolvedFile = resolveLocalUrlToFile(distDir, expectedOrigin, loc);
    if (!resolvedFile) {
      failures.push(`sitemap.xml URL does not resolve in dist/: ${loc}`);
      continue;
    }

    if (resolvedFile.endsWith(".html")) {
      const pageCanonical = canonicalByFile.get(path.resolve(resolvedFile));
      if (pageCanonical !== loc) {
        failures.push(
          `sitemap.xml URL ${loc} disagrees with page canonical ${pageCanonical || "(missing)"}`
        );
      }
    } else if (!allowedNonHtmlPaths.has(parsed.pathname)) {
      failures.push(
        `sitemap.xml target is not an HTML page with canonical (unexpected non-HTML target): ${loc}`
      );
    }

    const normalizedLoc = `${parsed.origin}${parsed.pathname}`;
    if (!htmlHrefSet.has(normalizedLoc)) {
      failures.push(
        `sitemap.xml URL is NOT linked via raw <a href=...> in any HTML document: ${loc}`
      );
    }
  }

  return {
    check: "Check 8 (sitemap.xml + raw HTML links)",
    ok: failures.length === 0,
    failures,
    details: {
      sitemapUrlsCount: locs.length,
      rawHtmlUniqueLinksCount: htmlHrefSet.size,
    },
  };
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

export function verifyDistGeo(options = {}) {
  const distDir = path.resolve(
    options.distDir || path.join(REPO_ROOT, "dist", "public")
  );
  const siteOrigin = options.siteOrigin || DEFAULT_ORIGIN;

  if (!fs.existsSync(distDir)) {
    return {
      ok: false,
      distDir,
      siteOrigin,
      checks: [],
      failures: [`Build directory does not exist: ${distDir}`],
    };
  }

  const checks = [
    checkRobotsTxt(distDir, { siteOrigin, ...options }),
    checkFirstByteHtmlFacts(distDir, options),
    checkCanonicals(distDir, { siteOrigin, ...options }),
    checkNoindex(distDir),
    checkLlmsTxt(distDir, { siteOrigin, ...options }),
    checkDatasets(distDir, { siteOrigin, ...options }),
    checkSitemapAndLinks(distDir, { siteOrigin, ...options }),
  ];

  const failures = checks.flatMap((c) =>
    c.failures.map((f) => `[${c.check}] ${f}`)
  );

  return {
    ok: checks.every((c) => c.ok),
    distDir,
    siteOrigin,
    checks,
    failures,
  };
}

const isDirectExecution = (() => {
  if (!process.argv[1]) return false;
  try {
    return (
      fs.realpathSync(process.argv[1]) ===
      fs.realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return (
      path.resolve(process.argv[1]) ===
      path.resolve(fileURLToPath(import.meta.url))
    );
  }
})();

if (isDirectExecution) {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const m = a.match(/^--([^=]+)=(.*)$/);
      return m ? [m[1], m[2]] : [a.replace(/^--/, ""), "true"];
    })
  );
  const distDir = args.dist
    ? path.resolve(REPO_ROOT, args.dist)
    : path.join(REPO_ROOT, "dist", "public");
  const siteOrigin = args.origin || DEFAULT_ORIGIN;
  const result = verifyDistGeo({ distDir, siteOrigin });

  if (args.json === "true") {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const c of result.checks) {
      const badge = c.ok ? "PASS" : "FAIL";
      console.log(`[verify-ai-crawler-geo] ${badge} ${c.check}`);
      for (const f of c.failures) {
        console.log(`  - ${f}`);
      }
    }
    if (result.failures.length === 0) {
      console.log(
        `[verify-ai-crawler-geo] ALL 7 OFFLINE GEO CHECKS PASSED (${result.distDir})`
      );
    } else {
      console.error(
        `[verify-ai-crawler-geo] FAILED (${result.failures.length} violations)`
      );
    }
  }
  process.exit(result.ok ? 0 : 1);
}
