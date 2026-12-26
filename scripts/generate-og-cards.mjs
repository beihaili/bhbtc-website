#!/usr/bin/env node
/**
 * Pre-renders static 1200x630 PNG OG cards and static /q/<id>/index.html pages
 * for landmark Satoshi Nakamoto quotes + the flagship site OG card.
 *
 * Zero external npm dependencies (pure Node ESM + local Chromium/Chrome via CDP).
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const HTML_ONLY = process.argv.includes("--html-only");
const REPO_ROOT = path.resolve(__dirname, "..");

const ARCHIVE_JSON_PATH = path.join(
  REPO_ROOT,
  "client",
  "public",
  "data",
  "satoshi-archive.json"
);
const OG_DIR = path.join(REPO_ROOT, "client", "public", "og");
const OG_QUOTES_DIR = path.join(OG_DIR, "q");
const Q_PAGES_DIR = path.join(REPO_ROOT, "client", "public", "q");
const SITE_ORIGIN = "https://bhbtc.xyz";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function formatBitcoinDayStamp(bitcoinDay, disputedOutlier) {
  if (disputedOutlier) return "2014 DISPUTED OUTLIER";
  if (typeof bitcoinDay !== "number" || Number.isNaN(bitcoinDay)) {
    return "PRIMARY ARCHIVE";
  }
  if (bitcoinDay < 0) return `T-${Math.abs(bitcoinDay)}D TO GENESIS`;
  return `BITCOIN DAY ${bitcoinDay}`;
}

function getPlatformLabel(entry) {
  if (entry.sourcePlatform === "p2pfoundation") return "P2P FOUNDATION";
  if (entry.sourcePlatform === "email") return "MAILING LIST";
  return "BITCOINTALK";
}

function getYearArchiveStamp(entry) {
  if (entry.disputedOutlier) return "2014 DISPUTED OUTLIER · P2P FOUNDATION";
  const year = entry.timestampUtc.slice(0, 4);
  if (entry.sourcePlatform === "p2pfoundation") {
    return `${year} P2P FOUNDATION ARCHIVE`;
  }
  if (entry.sourcePlatform === "email") {
    return `${year} CYPHERPUNKS / MAILING LIST`;
  }
  return `${year} BITCOINTALK ORIGINAL ARCHIVE`;
}

function extractBestExcerpt(entry, maxLen = 250) {
  // Prefer author's own non-quoted paragraphs
  const paragraphs = entry.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith(">"));

  const ownText = (paragraphs.length > 0 ? paragraphs.join(" ") : entry.text)
    .replace(/^>\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  if (ownText.length <= maxLen) return ownText;

  // Try to cut cleanly at sentence boundary
  const slice = ownText.slice(0, maxLen);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf("! ")
  );
  if (lastSentenceEnd >= Math.floor(maxLen * 0.45)) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }
  return `${slice.replace(/\s+\S*$/, "").trim()}…`;
}

function formatUtcShort(isoUtc) {
  const m = isoUtc.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return m ? `${m[1]} ${m[2]} UTC` : isoUtc;
}

function buildQuoteOgCardHtml(entry) {
  const excerpt = extractBestExcerpt(entry, 240);
  const dayStamp = formatBitcoinDayStamp(
    entry.bitcoinDay,
    entry.disputedOutlier
  );
  const platformLabel = getPlatformLabel(entry);
  const footerRight = getYearArchiveStamp(entry);

  let fontSize = 31;
  if (excerpt.length > 200) fontSize = 25;
  else if (excerpt.length > 135) fontSize = 28;

  const authorColor = entry.isSatoshi ? "#F9BA56" : "#E2E8F0";
  const authorBg = entry.isSatoshi
    ? "rgba(247,147,26,0.16)"
    : "rgba(148,163,184,0.14)";
  const authorBorder = entry.isSatoshi
    ? "rgba(247,147,26,0.45)"
    : "#2B374A";
  const dotColor = entry.isSatoshi ? "#F7931A" : "#94A3B8";
  const dayBg = entry.disputedOutlier
    ? "rgba(239,68,68,0.16)"
    : "rgba(247,147,26,0.12)";
  const dayBorder = entry.disputedOutlier
    ? "rgba(239,68,68,0.45)"
    : "rgba(247,147,26,0.35)";
  const dayColor = entry.disputedOutlier ? "#FCA5A5" : "#F9BA56";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${OG_WIDTH}px;
    height: ${OG_HEIGHT}px;
    overflow: hidden;
    background-color: #0F141C;
    background-image:
      linear-gradient(to right, rgba(148,163,184,0.045) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(148,163,184,0.045) 1px, transparent 1px);
    background-size: 36px 36px;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", sans-serif;
    color: #F8FAFC;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .card {
    width: 1120px;
    height: 558px;
    background: #161D29;
    border: 1.5px solid #2B374A;
    border-radius: 14px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .top-bar {
    height: 8px;
    width: 100%;
    background: #F7931A;
    flex-shrink: 0;
  }
  .inner {
    flex: 1;
    padding: 30px 44px 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .badges {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .author-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 7px;
    background: ${authorBg};
    border: 1px solid ${authorBorder};
    color: ${authorColor};
    font-size: 15px;
    font-weight: 600;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${dotColor};
  }
  .platform-pill {
    padding: 6px 11px;
    border-radius: 6px;
    background: #0F141C;
    border: 1px solid #2B374A;
    color: #94A3B8;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.04em;
  }
  .day-pill {
    padding: 6px 11px;
    border-radius: 6px;
    background: ${dayBg};
    border: 1px solid ${dayBorder};
    color: ${dayColor};
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
  }
  .archive-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
    color: #F7931A;
    font-weight: 600;
  }
  .title {
    margin-top: 16px;
    font-size: 22px;
    font-weight: 600;
    color: #F8FAFC;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .submeta {
    margin-top: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    color: #94A3B8;
    display: flex;
    justify-content: space-between;
  }
  .divider {
    height: 1px;
    background: #2B374A;
    margin: 18px 0;
  }
  .quote-wrap {
    flex: 1;
    display: flex;
    align-items: center;
  }
  .quote-box {
    border-left: 4px solid #F9BA56;
    padding-left: 20px;
    font-size: ${fontSize}px;
    line-height: 1.5;
    font-weight: 500;
    color: #FFF7E8;
  }
  .hl {
    background: rgba(249,186,86,0.26);
    border-bottom: 2px solid rgba(249,186,86,0.55);
    padding: 2px 6px;
    border-radius: 4px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .footer {
    border-top: 1px solid #2B374A;
    padding-top: 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    color: #8B9BB4;
  }
  .footer-right {
    color: #64748B;
    font-size: 12px;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="top-bar"></div>
    <div class="inner">
      <div>
        <div class="meta-row">
          <div class="badges">
            <span class="author-pill"><span class="dot"></span>${escapeHtml(entry.author)}</span>
            <span class="platform-pill">${escapeHtml(platformLabel)}</span>
            <span class="day-pill">${escapeHtml(dayStamp)}</span>
          </div>
          <span class="archive-id">#${escapeHtml(entry.id)}</span>
        </div>
        <div class="title">${escapeHtml(entry.threadTitle)}</div>
        <div class="submeta">
          <span>${escapeHtml(entry.timestampBeijing)} · ${escapeHtml(formatUtcShort(entry.timestampUtc))}</span>
          <span>bhbtc.xyz/q/${escapeHtml(entry.id)}</span>
        </div>
        <div class="divider"></div>
      </div>

      <div class="quote-wrap">
        <div class="quote-box"><span class="hl">${escapeHtml(excerpt)}</span></div>
      </div>

      <div class="footer">
        <span>Source: Bitcointalk / Cypherpunks  |  Archive: @bhbtc1337 · bhbtc.xyz</span>
        <span class="footer-right">${escapeHtml(footerRight)}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildSiteOgCardHtml(stats) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${OG_WIDTH}px;
    height: ${OG_HEIGHT}px;
    overflow: hidden;
    background-color: #0F141C;
    background-image:
      radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px);
    background-size: 24px 24px;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", sans-serif;
    color: #F8FAFC;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .card {
    width: 1120px;
    height: 558px;
    background: #161D29;
    border: 1.5px solid #2B374A;
    border-radius: 14px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .top-bar {
    height: 8px;
    width: 100%;
    background: #F7931A;
  }
  .inner {
    flex: 1;
    padding: 38px 48px 28px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 6px 14px;
    border-radius: 6px;
    border: 1px solid rgba(247,147,26,0.4);
    background: rgba(247,147,26,0.12);
    color: #F9BA56;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    width: fit-content;
  }
  h1 {
    margin-top: 20px;
    font-size: 46px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #F8FAFC;
    line-height: 1.15;
  }
  .accent { color: #F7931A; }
  .subtitle {
    margin-top: 14px;
    font-size: 20px;
    color: #94A3B8;
    line-height: 1.5;
    max-width: 960px;
  }
  .grid {
    margin-top: 28px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .tile {
    background: #0F141C;
    border: 1px solid #2B374A;
    border-radius: 10px;
    padding: 16px 18px;
  }
  .tile-k {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    color: #64748B;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .tile-v {
    margin-top: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 18px;
    font-weight: 700;
    color: #F8FAFC;
  }
  .tile-v.orange { color: #F9BA56; }
  .tile-s {
    margin-top: 4px;
    font-size: 12px;
    color: #94A3B8;
  }
  .footer {
    border-top: 1px solid #2B374A;
    padding-top: 16px;
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
    color: #8B9BB4;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="top-bar"></div>
    <div class="inner">
      <div>
        <div class="eyebrow">@bhbtc1337 · bhbtc.xyz · INTERACTIVE ARCHIVE &amp; PROTOCOL WORKSTATION</div>
        <h1>Bitcoin Protocol Lab <span class="accent">&amp;</span> Satoshi Primary Archive</h1>
        <p class="subtitle">sats4tokens HTTP 402 / Cashu 协议工坊 · 2008–2010 中本聪原档检索与高亮制卡台 · 1844 亿溢出战情复盘 · 比特币通史与 MCP 开源资产</p>
        <div class="grid">
          <div class="tile">
            <div class="tile-k">WAVE 1 · PROTOCOL</div>
            <div class="tile-v orange">sats4tokens</div>
            <div class="tile-s">HTTP 402 · Cashu · kill -9</div>
          </div>
          <div class="tile">
            <div class="tile-k">PRIMARY ARCHIVE</div>
            <div class="tile-v">${stats.verifiedSatoshi2008To2010} Verified</div>
            <div class="tile-s">543 Forum + 72 Emails</div>
          </div>
          <div class="tile">
            <div class="tile-k">FORENSICS &amp; CVE</div>
            <div class="tile-v">09:08 UTC · #74638</div>
            <div class="tile-s">95.6% Style · 2h 36m Fix</div>
          </div>
          <div class="tile">
            <div class="tile-k">OPEN KNOWLEDGE</div>
            <div class="tile-v">39 Ch · 585+ ★</div>
            <div class="tile-s">llms.txt · 6-Tool MCP</div>
          </div>
        </div>
      </div>
      <div class="footer">
        <span>Verify, Don't Trust  |  HODL &amp; BUILD BITCOIN</span>
        <span>https://bhbtc.xyz · /llms.txt</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

const SAFE_QUOTE_ID_RE = /^[a-zA-Z0-9-]+$/;

function assertSafeQuoteId(id) {
  if (typeof id !== "string" || !SAFE_QUOTE_ID_RE.test(id)) {
    throw new Error(`Invalid quote entry id: ${String(id)}`);
  }
  return id;
}

function sanitizeHttpSourceUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ""));
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    // fall through
  }
  return `${SITE_ORIGIN}/#archive`;
}

function buildQuoteStaticHtmlPage(entry) {
  const safeId = assertSafeQuoteId(entry.id);
  const safeSourceUrl = sanitizeHttpSourceUrl(entry.sourceUrl);
  const excerpt = extractBestExcerpt(entry, 190);
  const canonicalUrl = `${SITE_ORIGIN}/q/${safeId}`;
  const ogImageUrl = `${SITE_ORIGIN}/og/q/${safeId}.png`;
  const redirectTarget = `/#archive?id=${encodeURIComponent(safeId)}`;
  const safeRedirectJs = JSON.stringify(redirectTarget).replace(/</g, "\\u003c");
  const title = `${entry.author} (${entry.timestampUtc.slice(0, 10)}) — ${entry.threadTitle} | bhbtc.xyz`;
  const description = `"${excerpt}" — ${entry.timestampBeijing} (${safeId}) · 2008–2010 Satoshi Primary Source Archive`;
  const dayStamp = formatBitcoinDayStamp(
    entry.bitcoinDay,
    entry.disputedOutlier
  );
  const platformLabel = getPlatformLabel(entry);
  const fullParagraphs = String(entry.text || excerpt)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 12px;color:#E2E8F0;white-space:pre-line;">${escapeHtml(p)}</p>`
    )
    .join("\n      ");
  const verificationStatus = entry.disputedOutlier
    ? "Disputed 2014 outlier (isolated from 2008–2010 Satoshi baseline statistics; suspected account compromise on P2P Foundation)."
    : entry.isSatoshi
      ? "Verified 2008–2010 Satoshi Nakamoto primary writing included in the 581-record baseline archive."
      : "Peer primary-source reply preserved alongside Satoshi Nakamoto threads for historical debate context.";
  const tagsLine =
    Array.isArray(entry.tags) && entry.tags.length > 0
      ? entry.tags.join(", ")
      : "primary-archive";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="bhbtc.xyz · Satoshi Archive" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />
  <meta property="og:image:width" content="${OG_WIDTH}" />
  <meta property="og:image:height" content="${OG_HEIGHT}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:creator" content="@bhbtc1337" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />

  <script>window.location.replace(${safeRedirectJs});</script>
</head>
<body style="margin:0;padding:32px 16px;background:#0F141C;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;line-height:1.65;">
  <main style="max-width:820px;margin:0 auto;background:#161D29;border:1px solid #2B374A;border-top:4px solid #F7931A;border-radius:12px;padding:28px;">
    <nav aria-label="Archive navigation" style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;margin:0 0 18px;padding-bottom:12px;border-bottom:1px solid #2B374A;">
      <a href="/" style="color:#F9BA56;text-decoration:none;">Home Workstation</a>
      <a href="/data/satoshi-archive.html" style="color:#CBD5E1;text-decoration:none;">Archive Quote Directory</a>
      <a href="/data/satoshi-archive-index.html" style="color:#CBD5E1;text-decoration:none;">582-Entry Metadata Table</a>
      <a href="/data/whitepapers.html" style="color:#CBD5E1;text-decoration:none;">Whitepaper History Table</a>
      <a href="/writing" style="color:#CBD5E1;text-decoration:none;">Research Writing</a>
      <a href="/llms.txt" style="color:#CBD5E1;text-decoration:none;">llms.txt</a>
    </nav>
    <p style="font-family:monospace;font-size:13px;color:#F9BA56;margin:0 0 8px;">${escapeHtml(entry.author)} · ${escapeHtml(entry.timestampBeijing)} · #${escapeHtml(safeId)}</p>
    <h1 style="font-size:22px;margin:0 0 16px;">${escapeHtml(entry.threadTitle)}</h1>
    <blockquote style="margin:0 0 20px;padding:14px 18px;border-left:3px solid #F9BA56;background:#0F141C;color:#FFF7E8;">${escapeHtml(excerpt)}</blockquote>
    <section aria-label="Full Primary Record Text" style="margin:0 0 22px;padding:16px 18px;background:#111722;border:1px solid #2B374A;border-radius:8px;font-size:14px;">
      <h2 style="font-size:14px;margin:0 0 10px;color:#F9BA56;font-family:monospace;text-transform:uppercase;">Primary Source Transcript</h2>
      ${fullParagraphs}
    </section>
    <section aria-label="Archival Provenance" style="margin:0 0 22px;">
      <h2 style="font-size:14px;margin:0 0 10px;color:#F9BA56;font-family:monospace;text-transform:uppercase;">Archival Provenance &amp; Verification Record</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#0F141C;border:1px solid #2B374A;">
        <thead>
          <tr>
            <th style="text-align:left;padding:8px 10px;border:1px solid #2B374A;color:#F9BA56;">Field</th>
            <th style="text-align:left;padding:8px 10px;border:1px solid #2B374A;color:#F9BA56;">Value</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Archive ID</td><td style="padding:8px 10px;border:1px solid #2B374A;"><code>${escapeHtml(safeId)}</code></td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Author</td><td style="padding:8px 10px;border:1px solid #2B374A;">${escapeHtml(entry.author)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Canonical UTC Time</td><td style="padding:8px 10px;border:1px solid #2B374A;"><code>${escapeHtml(entry.timestampUtc)}</code> (${escapeHtml(dayStamp)})</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Beijing Time (+08:00)</td><td style="padding:8px 10px;border:1px solid #2B374A;">${escapeHtml(entry.timestampBeijing)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Source Platform</td><td style="padding:8px 10px;border:1px solid #2B374A;">${escapeHtml(platformLabel)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Topic Tags</td><td style="padding:8px 10px;border:1px solid #2B374A;">${escapeHtml(tagsLine)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #2B374A;">Verification Status</td><td style="padding:8px 10px;border:1px solid #2B374A;">${escapeHtml(verificationStatus)}</td></tr>
        </tbody>
      </table>
    </section>
    <p style="font-size:13px;color:#94A3B8;margin:0 0 16px;">
      Curated in the bhbtc.xyz 2008–2010 Satoshi Nakamoto Primary Source Archive maintained by Beihai (@bhbtc1337). Index metadata is published under CC BY 4.0 with link-only provenance and makes no identity claim about Satoshi Nakamoto.
    </p>
    <p style="font-size:14px;margin:0;">
      <a href="${escapeHtml(redirectTarget)}" style="color:#F7931A;">Open in Satoshi Archive Workstation →</a>
      &nbsp;·&nbsp;
      <a href="${escapeHtml(safeSourceUrl)}" rel="noopener noreferrer" style="color:#94A3B8;">Original Source</a>
      &nbsp;·&nbsp;
      <a href="/data/satoshi-archive-index.json" style="color:#94A3B8;">Archive Index JSON</a>
    </p>
  </main>
</body>
</html>
`;
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ].filter(Boolean);

  // Also scan Playwright browser cache on macOS/Linux
  const pwRoots = [
    path.join(os.homedir(), "Library", "Caches", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright"),
  ];
  for (const root of pwRoots) {
    if (!fs.existsSync(root)) continue;
    for (const entry of fs.readdirSync(root)) {
      if (entry.startsWith("chromium-")) {
        candidates.push(
          path.join(
            root,
            entry,
            "chrome-mac-arm64",
            "Google Chrome for Testing.app",
            "Contents",
            "MacOS",
            "Google Chrome for Testing"
          ),
          path.join(
            root,
            entry,
            "chrome-mac",
            "Chromium.app",
            "Contents",
            "MacOS",
            "Chromium"
          ),
          path.join(root, entry, "chrome-linux", "chrome")
        );
      }
      if (entry.startsWith("chromium_headless_shell-")) {
        candidates.push(
          path.join(
            root,
            entry,
            "chrome-headless-shell-mac-arm64",
            "chrome-headless-shell"
          ),
          path.join(
            root,
            entry,
            "chrome-headless-shell-linux64",
            "chrome-headless-shell"
          )
        );
      }
    }
  }

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    "No local Chrome/Chromium binary found for OG PNG rendering. Set CHROME_PATH."
  );
}

async function launchCdpBrowser(chromeBin) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "og-cdp-"));
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      `--window-size=${OG_WIDTH},${OG_HEIGHT}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chrome DevTools WS. stderr: ${stderr}`));
    }, 15000);

    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });

    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely (${code}). stderr: ${stderr}`));
    });
  });

  // Discover the page target WebSocket
  const httpBase = wsUrl.replace(/^ws:/, "http:").replace(/\/devtools\/browser\/.*$/, "");
  const targetsRes = await fetch(`${httpBase}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget =
    targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl) ||
    targets[0];

  if (!pageTarget?.webSocketDebuggerUrl) {
    proc.kill("SIGKILL");
    throw new Error("Could not find a debuggable CDP page target.");
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve(), { once: true });
    ws.addEventListener("error", (err) => reject(err), { once: true });
  });

  let nextId = 1;
  const pending = new Map();

  ws.addEventListener("message", (event) => {
    const payload = JSON.parse(String(event.data));
    if (payload.id && pending.has(payload.id)) {
      const { resolve, reject } = pending.get(payload.id);
      pending.delete(payload.id);
      if (payload.error) reject(new Error(payload.error.message));
      else resolve(payload.result);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const { frameTree } = await send("Page.getFrameTree");
  const frameId = frameTree.frame.id;

  async function renderHtmlToPng(html, outPath) {
    await send("Page.setDocumentContent", { frameId, html });
    await send("Runtime.evaluate", {
      expression: "document.fonts ? document.fonts.ready : Promise.resolve()",
      awaitPromise: true,
    });
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width: OG_WIDTH, height: OG_HEIGHT, scale: 1 },
    });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(data, "base64"));
  }

  async function close() {
    try {
      ws.close();
    } catch {}
    proc.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 150));
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }

  return { renderHtmlToPng, close };
}

async function main() {
  if (!fs.existsSync(ARCHIVE_JSON_PATH)) {
    throw new Error(
      `Missing ${ARCHIVE_JSON_PATH}. Run node scripts/sync-archive.mjs first.`
    );
  }

  const dataset = JSON.parse(fs.readFileSync(ARCHIVE_JSON_PATH, "utf8"));
  const ogEntries = dataset.items.filter((item) => item.hasStaticOg);

  fs.mkdirSync(OG_QUOTES_DIR, { recursive: true });
  fs.mkdirSync(Q_PAGES_DIR, { recursive: true });

  if (HTML_ONLY) {
    for (const entry of ogEntries) {
      const safeId = assertSafeQuoteId(entry.id);
      const htmlPath = path.join(Q_PAGES_DIR, safeId, "index.html");
      fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
      fs.writeFileSync(htmlPath, buildQuoteStaticHtmlPage(entry), "utf8");
    }
    console.log(
      `[generate-og-cards] Regenerated ${ogEntries.length} static /q/<id>/index.html pages (--html-only).`
    );
    return;
  }

  const chromeBin = findChromeBinary();
  const browser = await launchCdpBrowser(chromeBin);

  try {
    // 1. Flagship 1200x630 site OG image
    const siteOgPath = path.join(OG_DIR, "site-og.png");
    await browser.renderHtmlToPng(
      buildSiteOgCardHtml(dataset.stats),
      siteOgPath
    );

    // 2. Per-quote 1200x630 PNG OG cards + static /q/<id>/index.html pages
    for (const entry of ogEntries) {
      const safeId = assertSafeQuoteId(entry.id);
      const pngPath = path.join(OG_QUOTES_DIR, `${safeId}.png`);
      const htmlPath = path.join(Q_PAGES_DIR, safeId, "index.html");

      await browser.renderHtmlToPng(buildQuoteOgCardHtml(entry), pngPath);
      fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
      fs.writeFileSync(htmlPath, buildQuoteStaticHtmlPage(entry), "utf8");
    }

    console.log(
      `[generate-og-cards] Rendered site-og.png + ${ogEntries.length} quote OG PNGs (${OG_WIDTH}x${OG_HEIGHT}) & static /q/<id>/index.html pages.`
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("[generate-og-cards] FAILED:", err);
  process.exit(1);
});
