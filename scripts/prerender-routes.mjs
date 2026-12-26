#!/usr/bin/env node
/**
 * Build-time static HTML pre-renderer for bhbtc.xyz public routes.
 *
 * Reads Vite-emitted dist/public/index.html (preserving exact hashed CSS/JS assets)
 * and populates real first-byte semantic HTML + route-specific metadata & <link rel="canonical">
 * (within the first 64 KB) for:
 *   - / (dist/public/index.html)
 *   - /writing
 *   - /projects
 *   - /about
 *   - /contact
 *   - /writing/<id> for all posts in client/src/data/blogPosts.ts
 *
 * Zero external dependencies beyond repo's installed esbuild devDependency.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CURRENT_DIR =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CURRENT_DIR, "..");
const DIST_PUBLIC = path.join(REPO_ROOT, "dist", "public");
const SITE_ORIGIN = "https://bhbtc.xyz";

const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

export const SAFE_POST_SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
const DISALLOWED_PRERENDER_URL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\\]/;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function assertSafePostSlug(id) {
  if (typeof id !== "string" || !SAFE_POST_SLUG_RE.test(id)) {
    throw new Error(`Invalid post id: ${String(id)}`);
  }
  return id;
}

export function assertSafePrerenderUrl(rawUrl, label = "url") {
  if (
    typeof rawUrl !== "string" ||
    !rawUrl.trim() ||
    rawUrl.includes("\\") ||
    DISALLOWED_PRERENDER_URL_CHARS_RE.test(rawUrl)
  ) {
    throw new Error(`Unsafe URL for ${label}: ${String(rawUrl)}`);
  }
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/")) {
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("/\\") ||
      trimmed.includes("\\")
    ) {
      throw new Error(`Protocol-relative URL rejected for ${label}: ${rawUrl}`);
    }
    let resolvedRelative;
    try {
      resolvedRelative = new URL(trimmed, SITE_ORIGIN);
    } catch {
      throw new Error(`Malformed relative URL for ${label}: ${rawUrl}`);
    }
    if (resolvedRelative.origin !== SITE_ORIGIN) {
      throw new Error(
        `Cross-origin relative URL rejected for ${label}: ${rawUrl}`
      );
    }
    return trimmed;
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Malformed URL for ${label}: ${rawUrl}`);
  }
  if (parsed.protocol === "mailto:") {
    if (/%0[ad]/i.test(trimmed) || !parsed.pathname) {
      throw new Error(`Unsafe mailto URL for ${label}: ${rawUrl}`);
    }
    return trimmed;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(
      `Disallowed URL protocol "${parsed.protocol}" for ${label}: ${rawUrl}`
    );
  }
  if (
    parsed.username ||
    parsed.password ||
    parsed.port === "0" ||
    !parsed.hostname
  ) {
    throw new Error(`Unsafe HTTP(S) URL for ${label}: ${rawUrl}`);
  }
  return parsed.href;
}

export function resolvePrerenderOutFile(distRoot, routePath) {
  const resolvedRoot = path.resolve(distRoot);
  let relSegments;
  if (routePath === "/") {
    relSegments = ["index.html"];
  } else {
    if (
      typeof routePath !== "string" ||
      !routePath.startsWith("/") ||
      routePath.startsWith("//") ||
      routePath.includes("\\") ||
      routePath.includes("\0")
    ) {
      throw new Error(`Invalid prerender routePath: ${String(routePath)}`);
    }
    const relRoute = routePath.slice(1);
    const segments = relRoute.split("/");
    if (
      segments.length === 0 ||
      segments.some((seg) => !seg || seg === "." || seg === "..")
    ) {
      throw new Error(`Unsafe prerender route segments: ${routePath}`);
    }
    relSegments = [...segments, "index.html"];
  }

  const outFile = path.resolve(resolvedRoot, ...relSegments);
  const relFromRoot = path.relative(resolvedRoot, outFile);
  if (
    !relFromRoot ||
    relFromRoot.startsWith("..") ||
    path.isAbsolute(relFromRoot)
  ) {
    throw new Error(
      `Prerender output escaped dist root: ${routePath} -> ${outFile}`
    );
  }

  // Enforce fs.realpathSync containment on the nearest existing ancestor directory
  // and reject any symlink component along distRoot -> outFile.
  let rootLstat;
  try {
    rootLstat = fs.lstatSync(resolvedRoot);
  } catch (err) {
    if (err?.code === "ENOENT") {
      return outFile;
    }
    throw new Error(
      `Cannot inspect prerender dist root ${resolvedRoot}: ${err.message}`
    );
  }
  if (rootLstat.isSymbolicLink() || !rootLstat.isDirectory()) {
    throw new Error(
      `Prerender dist root must be a real directory (not a symlink): ${resolvedRoot}`
    );
  }

  const realRoot = fs.realpathSync(resolvedRoot);
  const realRootPrefix = realRoot.endsWith(path.sep)
    ? realRoot
    : `${realRoot}${path.sep}`;

  let current = resolvedRoot;
  let nearestExistingDir = resolvedRoot;
  for (let i = 0; i < relSegments.length; i += 1) {
    const isFinalFile = i === relSegments.length - 1;
    current = path.join(current, relSegments[i]);
    let st;
    try {
      st = fs.lstatSync(current);
    } catch (err) {
      if (err?.code === "ENOENT") {
        break;
      }
      throw new Error(
        `Cannot inspect prerender path component ${current}: ${err.message}`
      );
    }
    if (st.isSymbolicLink()) {
      throw new Error(
        `Prerender path contains forbidden symlink component: ${current}`
      );
    }
    if (isFinalFile) {
      if (!st.isFile()) {
        throw new Error(
          `Prerender output target is not a regular file: ${current}`
        );
      }
      const realOutFile = fs.realpathSync(current);
      if (!realOutFile.startsWith(realRootPrefix)) {
        throw new Error(
          `Prerender output target escaped dist root via realpath: ${current} -> ${realOutFile}`
        );
      }
    } else {
      if (!st.isDirectory()) {
        throw new Error(
          `Prerender ancestor component is not a directory: ${current}`
        );
      }
      nearestExistingDir = current;
    }
  }

  const realNearestDir = fs.realpathSync(nearestExistingDir);
  if (
    realNearestDir !== realRoot &&
    !realNearestDir.startsWith(realRootPrefix)
  ) {
    throw new Error(
      `Prerender ancestor directory escaped dist root via realpath: ${nearestExistingDir} -> ${realNearestDir}`
    );
  }

  return outFile;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceMetaOrLink(html, pattern, replacement) {
  if (pattern.test(html)) {
    return html.replace(pattern, () => replacement);
  }
  return html.replace("</head>", () => `  ${replacement}\n  </head>`);
}

function applyRouteHead(templateHtml, { routePath, title, description }) {
  const canonicalUrl = `${SITE_ORIGIN}${routePath}`;
  let out = templateHtml;

  out = out.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtml(title)}</title>`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  // Remove any duplicate canonical tags before emitting exactly one
  out = out.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>\s*/gi, "");
  out = out.replace(
    "</head>",
    () => `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n  </head>`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = replaceMetaOrLink(
    out,
    /<meta\b[^>]*name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  return out;
}

function loadTypeScriptDataModules() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-prerender-"));
  try {
    const entryPath = path.join(tmpDir, "export-data.ts");
    const outPath = path.join(tmpDir, "export-data.cjs");
    const blogPostsPath = path.join(REPO_ROOT, "client/src/data/blogPosts.ts");
    const profilePath = path.join(REPO_ROOT, "client/src/site/profile.ts");
    const wsConfigPath = path.join(
      REPO_ROOT,
      "client/src/data/workstationConfig.ts"
    );

    fs.writeFileSync(
      entryPath,
      `
import { blogPosts } from ${JSON.stringify(blogPostsPath)};
import { profile, socialLinks, projectLinks } from ${JSON.stringify(profilePath)};
import { HERO_COPY, HERO_METRICS } from ${JSON.stringify(wsConfigPath)};
export { blogPosts, profile, socialLinks, projectLinks, HERO_COPY, HERO_METRICS };
`,
      "utf8"
    );

    const esbuildBin = path.join(REPO_ROOT, "node_modules", ".bin", "esbuild");
    execFileSync(
      esbuildBin,
      [
        entryPath,
        "--bundle",
        "--platform=node",
        "--format=cjs",
        `--alias:@=${path.join(REPO_ROOT, "client", "src")}`,
        `--outfile=${outPath}`,
      ],
      { cwd: REPO_ROOT }
    );

    // Load via vm-free dynamic import / createRequire
    return execFileSync(
      process.execPath,
      ["-e", `console.log(JSON.stringify(require(${JSON.stringify(outPath)})))`],
      { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function markdownToSemanticHtml(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let inCode = false;
  let codeLines = [];
  let listItems = [];
  let paraLines = [];

  const flushPara = () => {
    if (paraLines.length > 0) {
      blocks.push(`<p>${escapeHtml(paraLines.join(" "))}</p>`);
      paraLines = [];
    }
  };
  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        `<ul>${listItems.map((li) => `<li>${escapeHtml(li)}</li>`).join("")}</ul>`
      );
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.trim().startsWith("```")) {
      flushPara();
      flushList();
      if (inCode) {
        blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushList();
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      blocks.push(`<h${level}>${escapeHtml(headingMatch[2])}</h${level}>`);
      continue;
    }
    const listMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      flushPara();
      listItems.push(listMatch[1]);
      continue;
    }
    if (trimmed.startsWith("> ")) {
      flushPara();
      flushList();
      blocks.push(
        `<blockquote><p>${escapeHtml(trimmed.slice(2))}</p></blockquote>`
      );
      continue;
    }
    paraLines.push(trimmed);
  }
  flushPara();
  flushList();
  if (inCode && codeLines.length > 0) {
    blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }
  return blocks.join("\n");
}

function renderSiteShell({ activePath, mainHtml }) {
  const navLinks = [
    { path: "/", label: "工作站 · Workstation" },
    { path: "/writing", label: "研究写作 · Research Writing" },
    { path: "/projects", label: "开源项目 · Open-Source Projects" },
    { path: "/about", label: "关于 · About" },
    { path: "/contact", label: "联系 · Contact" },
  ];

  const navHtml = navLinks
    .map((item) => {
      const current = item.path === activePath ? ' aria-current="page"' : "";
      return `<a href="${escapeHtml(item.path)}"${current}>${escapeHtml(item.label)}</a>`;
    })
    .join(" · ");

  return `<div data-prerendered="true" class="min-h-screen bg-[#0F141C] text-[#E6EDF3]">
  <header class="border-b border-[#2B374A] px-4 py-4">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
      <a href="/" class="font-mono text-sm font-bold text-[#F7931A]">@bhbtc1337 · bhbtc.xyz</a>
      <nav aria-label="Primary Navigation" class="flex flex-wrap gap-3 text-sm text-[#CBD5E1]">
        ${navHtml}
      </nav>
    </div>
  </header>
  <main class="mx-auto max-w-6xl px-4 py-8">
    ${mainHtml}
  </main>
  <footer class="border-t border-[#2B374A] px-4 py-6 text-xs text-[#94A3B8]">
    <div class="mx-auto max-w-6xl space-y-2">
      <p>Beihai (@bhbtc1337 / GitHub beihaili) — Verify, Don't Trust · No trade calls, no price shills, no paid ads (不带单、不喊涨跌、不接广告).</p>
      <p>
        Routes: <a href="/">/</a> · <a href="/writing">/writing</a> · <a href="/projects">/projects</a> · <a href="/about">/about</a> · <a href="/contact">/contact</a>
        | Machine Endpoints: <a href="/llms.txt">/llms.txt</a> · <a href="/ai/profile.json">/ai/profile.json</a> · <a href="/data/datapackage.json">/data/datapackage.json</a>
        | Static Data Tables: <a href="/data/datapackage.html">/data/datapackage.html</a> · <a href="/data/whitepapers.html">/data/whitepapers.html</a> · <a href="/data/satoshi-archive-index.html">/data/satoshi-archive-index.html</a> · <a href="/data/satoshi-archive.html">/data/satoshi-archive.html</a> · <a href="/data/satoshi-forensics.html">/data/satoshi-forensics.html</a> · <a href="/data/overflow-warroom.html">/data/overflow-warroom.html</a> · <a href="/data/satoshi-topic-atlas.html">/data/satoshi-topic-atlas.html</a>
      </p>
    </div>
  </footer>
</div>`;
}

function buildHomeBody({ blogPosts, profile, HERO_COPY, HERO_METRICS, whitepapers, archive, forensics, warroom }) {
  const staticOgItems = archive.items.filter((i) => i.hasStaticOg);
  const metricItemsHtml = HERO_METRICS.map(
    (m) => `<li><strong>${escapeHtml(m.value)}</strong> — ${escapeHtml(m.label.en)} (${escapeHtml(m.sub.en)})</li>`
  ).join("\n");

  const wpRowsHtml = whitepapers.stages
    .map(
      (s) => `<tr>
        <td><code>${escapeHtml(s.stage_id)}</code></td>
        <td>${escapeHtml(s.label)}</td>
        <td><code>${escapeHtml(s.timestamp_utc)}</code></td>
        <td>${escapeHtml(s.page_count ?? "N/A")}</td>
        <td>${escapeHtml(s.size_bytes ?? "N/A")}</td>
        <td><code>${escapeHtml(s.sha256 ?? "N/A")}</code></td>
      </tr>`
    )
    .join("\n");

  const writingLinksHtml = blogPosts
    .map((p) => {
      const safeId = assertSafePostSlug(p.id);
      return `<li><a href="/writing/${escapeHtml(safeId)}">${escapeHtml(p.title)}</a> — ${escapeHtml(p.date)} (${escapeHtml(p.category)}, ${escapeHtml(p.readTime)}): ${escapeHtml(p.excerpt)}</li>`;
    })
    .join("\n");

  const quoteLinksHtml = staticOgItems
    .map(
      (q) => `<a href="/q/${escapeHtml(q.id)}">${escapeHtml(q.id)}</a>`
    )
    .join(" · ");

  return `<section>
  <p class="font-mono text-xs text-[#F9BA56]">${escapeHtml(HERO_COPY.en.eyebrow)}</p>
  <h1 class="mt-2 text-3xl font-bold text-[#F8FAFC]">${escapeHtml(HERO_COPY.zh.titleLine1)} ${escapeHtml(HERO_COPY.zh.titleLine2)} · ${escapeHtml(HERO_COPY.en.titleLine1)} ${escapeHtml(HERO_COPY.en.titleLine2)}</h1>
  <p class="mt-3 text-sm text-[#CBD5E1]">${escapeHtml(HERO_COPY.en.subtitle)}</p>
  <p class="mt-2 text-sm text-[#94A3B8]">${escapeHtml(HERO_COPY.zh.subtitle)}</p>
  <ul class="mt-4 list-disc pl-5 text-sm">${metricItemsHtml}</ul>
</section>

<section class="mt-8">
  <h2 class="text-xl font-bold text-[#F8FAFC]">Wave 1 · sats4tokens (Bitcoin-Native HTTP 402 &amp; Cashu LLM Gateway)</h2>
  <p class="mt-2 text-sm text-[#CBD5E1]">Mainnet Key Shop at <a href="https://sats4tokens.bhbtc.xyz/" rel="noopener noreferrer">sats4tokens.bhbtc.xyz</a> (Lightning NUT-04/17, Cashu NUT-03/07/09/13, NWC NIP-47, BIP-137/322 /claim) and v2 per-request HTTP 402 (<code>POST /api/402/v1/chat/completions</code>, <code>GET /.well-known/sats4tokens.json</code>, Ed25519 receipts, Write-Ahead Log + NUT-13/NUT-09 crash recovery with 0 sats lost and 0 double-pay, 135+ unit tests + 15 testnut E2E checks). Born 2026-10-02 at bitcoin++ Berlin 2026 (first mainnet call: 1,161 sats); reposted 2026-10-06 by @CashuBTC.</p>
</section>

<section class="mt-8">
  <h2 class="text-xl font-bold text-[#F8FAFC]">Module 2 · 2008–2010 Satoshi Primary Archive, Whitepaper Stages &amp; Forensics</h2>
  <p class="mt-2 text-sm text-[#CBD5E1]">Indexes ${escapeHtml(archive.stats.verifiedSatoshi2008To2010)} verified 2008–2010 Satoshi Nakamoto primary writings (539 Bitcointalk posts, 39 emails, 3 P2P Foundation posts) plus 1 isolated 2014 outlier (<code>p2p-post14</code>). Forensics highlights: 07:00–11:59 UTC silence window, single Dec 5, 2010 09:08:08 UTC WikiLeaks sleep breach (<code>topic1735-msg26999</code>), ${escapeHtml(forensics.stylometry.doubleSpace.satoshiForum.percent)}% forum / ${escapeHtml(forensics.stylometry.doubleSpace.satoshiEmail.percent)}% email double-space stylometry vs ${escapeHtml(forensics.stylometry.doubleSpace.earlyPeers.percent)}% peers, and Aug 15, 2010 CVE-2010-5139 block #${escapeHtml(warroom.incident.badBlockHeight)} 184.46B BTC overflow resolved in ${escapeHtml(warroom.incident.patchDurationLabel)} (SVN rev ${escapeHtml(warroom.incident.svnRevision)}).</p>
  <h3 class="mt-4 text-base font-semibold text-[#F9BA56]">Bitcoin Whitepaper Version History (4 Documented Stages)</h3>
  <table>
    <thead>
      <tr>
        <th>stage_id</th>
        <th>label</th>
        <th>timestamp_utc</th>
        <th>pages</th>
        <th>size_bytes</th>
        <th>sha256</th>
      </tr>
    </thead>
    <tbody>
      ${wpRowsHtml}
    </tbody>
  </table>
  <p class="mt-3 text-sm">Full Static HTML Tables: <a href="/data/whitepapers.html">Whitepapers Table</a> · <a href="/data/satoshi-archive-index.html">582-Entry Archive Index Table</a> · <a href="/data/satoshi-archive.html">Landmark Quote Directory</a> · <a href="/data/satoshi-forensics.html">Forensics Histogram &amp; Stylometry Table</a> · <a href="/data/overflow-warroom.html">Aug 15, 2010 War Room Timeline Table</a> · <a href="/data/satoshi-topic-atlas.html">Topic Atlas Table</a> · <a href="/data/datapackage.html">Frictionless Data Package Table</a></p>
</section>

<section class="mt-8">
  <h2 class="text-xl font-bold text-[#F8FAFC]">Wave 2 &amp; 3 · Stories-about-Bitcoin, Get-Started-with-Web3 &amp; Research Writing</h2>
  <p class="mt-2 text-sm text-[#CBD5E1]"><strong>Stories-about-Bitcoin (《比特币那些事儿》)</strong>: 39 chapters across 9 eras (1976–2025), ~270,000 Chinese characters, v3.0 bilingual PDF &amp; EPUB, CC BY-SA 4.0 / MIT. <strong>Get-Started-with-Web3 + Bitcoin-Study-Quests</strong>: 585+ GitHub Stars, 11 modules, 62 lessons, 63 glossary terms, 124 bilingual AI entries, 6-tool local read-only MCP Server, and 14-day Signet/Testnet quest track. Proof of Work: Chaincode Labs BOSS Challenge completed; independent Bitcoin mainnet full node (761GB+, block 902,873+); Podcast 《发现比特币》 #97.</p>
  <h3 class="mt-4 text-base font-semibold text-[#F9BA56]">Research Writing Directory (${blogPosts.length} Articles)</h3>
  <ul class="mt-2 list-disc pl-5 text-sm">${writingLinksHtml}</ul>
  <h3 class="mt-4 text-base font-semibold text-[#F9BA56]">Pre-Rendered Archival Quote Cards (${staticOgItems.length} Pages)</h3>
  <p class="mt-2 text-xs">${quoteLinksHtml}</p>
</section>`;
}

function buildWritingIndexBody(blogPosts) {
  const rows = blogPosts
    .map((post) => {
      const safeId = assertSafePostSlug(post.id);
      return `<article class="mb-6 border-b border-[#2B374A] pb-4">
  <h2 class="text-xl font-bold"><a href="/writing/${escapeHtml(safeId)}">${escapeHtml(post.title)}</a></h2>
  <p class="text-xs text-[#94A3B8]">${escapeHtml(post.date)} · ${escapeHtml(post.category)} · ${escapeHtml(post.readTime)} · Tags: ${escapeHtml(post.tags.join(", "))}</p>
  <p class="mt-2 text-sm text-[#CBD5E1]">${escapeHtml(post.excerpt)}</p>
</article>`;
    })
    .join("\n");

  return `<section>
  <h1 class="text-3xl font-bold text-[#F8FAFC]">研究写作 · Bitcoin Research &amp; Engineering Notes</h1>
  <p class="mt-3 text-sm text-[#CBD5E1]">Original technical notes by Beihai (@bhbtc1337) covering Chaincode Labs BOSS Challenge engineering tasks (Lightning routing, LND Signet nodes, Coin Selection), self-custody threat modeling, Bitcoin history, and open-source software principles.</p>
  <div class="mt-6">${rows}</div>
</section>`;
}

function buildBlogPostBody(post, allPosts) {
  const safePostId = assertSafePostSlug(post.id);
  const related = allPosts
    .filter((p) => p.id !== post.id)
    .slice(0, 4)
    .map((p) => {
      const safeRelId = assertSafePostSlug(p.id);
      return `<li><a href="/writing/${escapeHtml(safeRelId)}">${escapeHtml(p.title)}</a> (${escapeHtml(p.date)})</li>`;
    })
    .join("\n");

  return `<article>
  <p class="text-xs font-mono text-[#F9BA56]"><a href="/writing">← Back to Research Writing</a> · ${escapeHtml(post.category)} · ${escapeHtml(post.date)} · ${escapeHtml(post.readTime)}</p>
  <h1 class="mt-3 text-3xl font-bold text-[#F8FAFC]">${escapeHtml(post.title)}</h1>
  <p class="mt-3 text-base text-[#CBD5E1]">${escapeHtml(post.excerpt)}</p>
  <p class="mt-2 text-xs text-[#94A3B8]">Author: ${escapeHtml(post.author.name)} (@bhbtc1337) · Tags: ${escapeHtml(post.tags.join(", "))} · Published on https://bhbtc.xyz/writing/${escapeHtml(safePostId)}</p>
  <hr class="my-6 border-[#2B374A]" />
  <div class="space-y-4 text-sm leading-relaxed text-[#E2E8F0]">
    ${markdownToSemanticHtml(post.content)}
  </div>
  <hr class="my-6 border-[#2B374A]" />
  <section>
    <h2 class="text-lg font-bold">More Research Writing &amp; Primary Datasets</h2>
    <ul class="mt-2 list-disc pl-5 text-sm">${related}</ul>
  </section>
</article>`;
}

function buildProjectsBody({ profile, projectLinks }) {
  return `<section>
  <h1 class="text-3xl font-bold text-[#F8FAFC]">开源项目 · Open-Source Protocols, Chronicle &amp; AI Knowledge Layer</h1>
  <p class="mt-3 text-sm text-[#CBD5E1]">Core open-source repositories maintained by Beihai (@${escapeHtml(profile.handle)} / GitHub ${escapeHtml(profile.githubUsername)}). Zero paywalls, reproducible test suites, and machine-readable agent interfaces. Policy: ${escapeHtml(profile.policyEn)}</p>
  <table class="mt-6">
    <thead>
      <tr>
        <th>Project</th>
        <th>Wave &amp; License</th>
        <th>Key Metrics &amp; Verification</th>
        <th>Repository / Live Endpoint</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>sats4tokens</td>
        <td>Wave 1 · MIT</td>
        <td>Bitcoin-native LLM gateway: Key Shop (Lightning NUT-04/17, Cashu NUT-03/07/09/13, NWC NIP-47, BIP-137/322 /claim) + v2 HTTP 402 + Ed25519 receipts + WAL/NUT-13/09 crash recovery (0 sats lost). 135+ unit tests + 15 testnut E2E. Born 2026-10-02 bitcoin++ Berlin (1,161 sats first mainnet call).</td>
        <td><a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.sats4tokens.mainnet, "projectLinks.sats4tokens.mainnet"))}" rel="noopener noreferrer">Mainnet</a> · <a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.sats4tokens.github, "projectLinks.sats4tokens.github"))}" rel="noopener noreferrer">GitHub</a></td>
      </tr>
      <tr>
        <td>Stories-about-Bitcoin (比特币那些事儿)</td>
        <td>Wave 2 · CC BY-SA 4.0 / MIT</td>
        <td>39 chapters across 9 eras (1976–2025), ~270,000 Chinese characters, v3.0 bilingual PDF &amp; EPUB, plus "The Garden" anthology. Zero paywall.</td>
        <td><a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.storiesAboutBitcoin.zh, "projectLinks.storiesAboutBitcoin.zh"))}" rel="noopener noreferrer">ZH Edition</a> · <a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.storiesAboutBitcoin.en, "projectLinks.storiesAboutBitcoin.en"))}" rel="noopener noreferrer">EN Edition</a> · <a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.storiesAboutBitcoin.github, "projectLinks.storiesAboutBitcoin.github"))}" rel="noopener noreferrer">GitHub</a></td>
      </tr>
      <tr>
        <td>Get-Started-with-Web3 &amp; Bitcoin-Study-Quests</td>
        <td>Wave 3 · MIT / CC BY 4.0</td>
        <td>585+ GitHub Stars, 11 modules, 62 lessons, 63 glossary terms, 124 bilingual AI entries, 6-tool local read-only MCP Server, and 14-day Signet/Testnet quest track with zero exchange referrals.</td>
        <td><a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.getStartedWithWeb3.demo, "projectLinks.getStartedWithWeb3.demo"))}" rel="noopener noreferrer">Course Site</a> · <a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.getStartedWithWeb3.github, "projectLinks.getStartedWithWeb3.github"))}" rel="noopener noreferrer">GitHub</a> · <a href="${escapeHtml(assertSafePrerenderUrl(projectLinks.bitcoinStudyQuests.github, "projectLinks.bitcoinStudyQuests.github"))}" rel="noopener noreferrer">Signet Quests</a></td>
      </tr>
      <tr>
        <td>Satoshi Nakamoto 2008–2010 Primary Archive</td>
        <td>Archive · CC BY 4.0 Index</td>
        <td>581 verified writings + 1 disputed 2014 outlier, 4 Bitcoin whitepaper stages, 38 static OG quote cards, forensics &amp; CVE-2010-5139 war room datasets.</td>
        <td><a href="/data/datapackage.html">Data Package Table</a> · <a href="/data/whitepapers.html">Whitepapers Table</a> · <a href="/data/satoshi-archive-index.html">Archive Index Table</a></td>
      </tr>
    </tbody>
  </table>
</section>`;
}

function buildAboutBody({ profile, socialLinks }) {
  return `<section>
  <h1 class="text-3xl font-bold text-[#F8FAFC]">关于北海 · About Beihai (@${escapeHtml(profile.handle)})</h1>
  <p class="mt-3 text-sm text-[#CBD5E1]">Beihai (北海, @${escapeHtml(profile.xHandle)} on X, ${escapeHtml(profile.githubUsername)} on GitHub) is a Bitcoin protocol builder, primary archival curator, and open-source technical writer. Standing boundary: ${escapeHtml(profile.policyEn)} (${escapeHtml(profile.policyZh)}).</p>
  <h2 class="mt-6 text-xl font-bold">Proof-of-Work &amp; Public Timeline</h2>
  <table class="mt-3">
    <thead>
      <tr>
        <th>Period</th>
        <th>Milestone</th>
        <th>Verifiable Artifact &amp; Metrics</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>2023</td><td>Get Started with Web3</td><td>11 modules, 62 lessons, 63 glossary terms, 124 bilingual AI entries, 6-tool read-only MCP Server (585+ GitHub Stars).</td></tr>
      <tr><td>2024</td><td>Stories about Bitcoin</td><td>39-chapter bilingual Bitcoin chronicle spanning 1976–2025 (~270,000 Chinese characters, v3.0 PDF/EPUB).</td></tr>
      <tr><td>2025</td><td>Chaincode Labs BOSS Challenge</td><td>Completed Signet wallet, Taproot 2-of-2 multisig (OP_CHECKSIGADD), 6-strategy Coin Selection, and LND multi-hop routing &amp; onion packets.</td></tr>
      <tr><td>2026.04</td><td>Podcast 《发现比特币》 #97</td><td>2026-04-25 50-minute interview covering the transition from Mar 12, 2020 liquidation to Bitcoin Core study and open-source writing.</td></tr>
      <tr><td>2026.10</td><td>sats4tokens (bitcoin++ Berlin 2026)</td><td>2026-10-02 first 1,161 sats mainnet HTTP 402 call; 2026-10-06 reposted by @CashuBTC and listed in awesome-cashu.</td></tr>
      <tr><td>Full Node</td><td>Bitcoin Mainnet Verification</td><td>Independent Bitcoin Mainnet full node running 761GB+ chain data at block height 902,873+.</td></tr>
    </tbody>
  </table>
  <p class="mt-4 text-sm">Profiles: <a href="${escapeHtml(assertSafePrerenderUrl(socialLinks.github, "socialLinks.github"))}" rel="noopener noreferrer">GitHub</a> · <a href="${escapeHtml(assertSafePrerenderUrl(socialLinks.xPinnedDirectory, "socialLinks.xPinnedDirectory"))}" rel="noopener noreferrer">X Pinned Directory</a> · <a href="/llms.txt">/llms.txt</a> · <a href="/ai/profile.json">/ai/profile.json</a></p>
</section>`;
}

function buildContactBody({ profile, socialLinks }) {
  return `<section>
  <h1 class="text-3xl font-bold text-[#F8FAFC]">联系 · Contact Beihai (@${escapeHtml(profile.handle)})</h1>
  <p class="mt-3 text-sm text-[#CBD5E1]">Open to technical discussions on sats4tokens, HTTP 402 and Cashu NUT-24 integration, Bitcoin Core study, primary-source archival verification, and open-source writing. Standing editorial boundary: ${escapeHtml(profile.policyEn)} (${escapeHtml(profile.policyZh)}).</p>
  <table class="mt-6">
    <thead>
      <tr>
        <th>Channel</th>
        <th>Purpose</th>
        <th>Link</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Email</td><td>Direct technical collaboration, research inquiries, podcast interviews</td><td><a href="${escapeHtml(assertSafePrerenderUrl(socialLinks.email, "socialLinks.email"))}">${escapeHtml(profile.email)}</a></td></tr>
      <tr><td>GitHub</td><td>Issues, pull requests, protocol review, dataset corrections</td><td><a href="${escapeHtml(assertSafePrerenderUrl(socialLinks.github, "socialLinks.github"))}" rel="noopener noreferrer">github.com/${escapeHtml(profile.githubUsername)}</a></td></tr>
      <tr><td>X (@${escapeHtml(profile.xHandle)})</td><td>Public project directory, sats4tokens updates, archival quote cards</td><td><a href="${escapeHtml(assertSafePrerenderUrl(socialLinks.xPinnedDirectory, "socialLinks.xPinnedDirectory"))}" rel="noopener noreferrer">X Pinned Directory</a></td></tr>
    </tbody>
  </table>
  <p class="mt-4 text-sm text-[#94A3B8]">Recommended context to include: specific repository or protocol issue, reproduction steps or primary archive record ID, timeline, and open-source goal.</p>
</section>`;
}

function writeRouteHtml(templateHtml, { routePath, title, description, activePath, mainHtml }) {
  const withHead = applyRouteHead(templateHtml, {
    routePath,
    title,
    description,
  });
  const shellHtml = `<!-- prerender:start -->\n${renderSiteShell({ activePath, mainHtml })}\n<!-- prerender:end -->`;
  const cleanedTemplate = withHead.replace(
    /<div\s+id=["']root["']\s*>[\s\S]*?<\/div>\s*(?=<script\b)/i,
    '<div id="root"></div>\n    '
  );
  const finalHtml = cleanedTemplate.replace(
    /<div\s+id=["']root["']\s*><\/div>/i,
    () => `<div id="root">\n${shellHtml}\n    </div>`
  );
  if (!finalHtml.includes(shellHtml)) {
    throw new Error(`Failed to inject pre-rendered HTML into #root for ${routePath}`);
  }

  const outFile = resolvePrerenderOutFile(DIST_PUBLIC, routePath);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const verifiedOutFile = resolvePrerenderOutFile(DIST_PUBLIC, routePath);
  const openFlags =
    fs.constants.O_WRONLY |
    fs.constants.O_CREAT |
    fs.constants.O_TRUNC |
    (fs.constants.O_NOFOLLOW ?? 0);
  const fd = fs.openSync(verifiedOutFile, openFlags, 0o644);
  try {
    fs.writeFileSync(fd, finalHtml, "utf8");
  } finally {
    fs.closeSync(fd);
  }
  return verifiedOutFile;
}

function main() {
  const baseHtmlPath = path.join(DIST_PUBLIC, "index.html");
  if (!fs.existsSync(baseHtmlPath)) {
    throw new Error(`Missing ${baseHtmlPath} — run vite build first.`);
  }
  const templateHtml = fs.readFileSync(baseHtmlPath, "utf8");
  const { blogPosts, profile, socialLinks, projectLinks, HERO_COPY, HERO_METRICS } =
    JSON.parse(loadTypeScriptDataModules());

  const dataDir = path.join(REPO_ROOT, "client", "public", "data");
  const whitepapers = JSON.parse(
    fs.readFileSync(path.join(dataDir, "whitepapers.json"), "utf8")
  );
  const archive = JSON.parse(
    fs.readFileSync(path.join(dataDir, "satoshi-archive.json"), "utf8")
  );
  const forensics = JSON.parse(
    fs.readFileSync(path.join(dataDir, "satoshi-forensics.json"), "utf8")
  );
  const warroom = JSON.parse(
    fs.readFileSync(path.join(dataDir, "overflow-warroom.json"), "utf8")
  );

  const written = [];
  written.push(
    writeRouteHtml(templateHtml, {
      routePath: "/",
      title: "北海 @bhbtc1337 · Bitcoin Archive & Protocol Workstation",
      description:
        "北海 (@bhbtc1337 / GitHub beihaili) 的比特币交互式档案与协议工作站：sats4tokens 协议工作台、2008–2010 中本聪原档与时区法医、184B 溢出战情室、《比特币那些事儿》39 章通史与 AI 可读知识层。",
      activePath: "/",
      mainHtml: buildHomeBody({
        blogPosts,
        profile,
        HERO_COPY,
        HERO_METRICS,
        whitepapers,
        archive,
        forensics,
        warroom,
      }),
    })
  );

  written.push(
    writeRouteHtml(templateHtml, {
      routePath: "/writing",
      title: "研究写作 · Research Writing | 北海 @bhbtc1337",
      description:
        "Chaincode Labs BOSS Challenge 工程笔记、闪电网络路由与节点实践、自托管原则及比特币通史写作记录。",
      activePath: "/writing",
      mainHtml: buildWritingIndexBody(blogPosts),
    })
  );

  written.push(
    writeRouteHtml(templateHtml, {
      routePath: "/projects",
      title: "开源项目 · Open-Source Projects | 北海 @bhbtc1337",
      description:
        "sats4tokens HTTP 402 网关、《比特币那些事儿》39 章双语通史、Get-Started-with-Web3 MCP 知识层与 Bitcoin-Study-Quests Signet 任务轨。",
      activePath: "/projects",
      mainHtml: buildProjectsBody({ profile, projectLinks }),
    })
  );

  written.push(
    writeRouteHtml(templateHtml, {
      routePath: "/about",
      title: "关于北海 · About @bhbtc1337 | bhbtc.xyz",
      description:
        "北海 (@bhbtc1337 / beihaili) 的比特币协议开发、BOSS Challenge、全节点验证、播客对谈与开源公开边界。",
      activePath: "/about",
      mainHtml: buildAboutBody({ profile, socialLinks }),
    })
  );

  written.push(
    writeRouteHtml(templateHtml, {
      routePath: "/contact",
      title: "联系 · Contact @bhbtc1337 | bhbtc.xyz",
      description:
        "联系北海 (@bhbtc1337) 进行开源协作、sats4tokens / HTTP 402 交流或中本聪原档数据核对。",
      activePath: "/contact",
      mainHtml: buildContactBody({ profile, socialLinks }),
    })
  );

  for (const post of blogPosts) {
    const safePostId = assertSafePostSlug(post.id);
    written.push(
      writeRouteHtml(templateHtml, {
        routePath: `/writing/${safePostId}`,
        title: `${post.title} | 北海 @bhbtc1337`,
        description: post.excerpt,
        activePath: "/writing",
        mainHtml: buildBlogPostBody(post, blogPosts),
      })
    );
  }

  console.log(
    `[prerender-routes] Pre-rendered ${written.length} static route HTML pages into ${DIST_PUBLIC}.`
  );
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
  main();
}
