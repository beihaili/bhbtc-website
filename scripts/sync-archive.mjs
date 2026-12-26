#!/usr/bin/env node
/**
 * Syncs read-only 2008-2010 Satoshi Nakamoto forum posts & mailing list emails
 * into three lean, deterministic JSON datasets for client-side instant search,
 * forensics analysis, and the Aug 15, 2010 Overflow War Room replay:
 *   - client/public/data/satoshi-archive.json
 *   - client/public/data/satoshi-forensics.json
 *   - client/public/data/overflow-warroom.json
 *
 * Zero external dependencies (pure Node ESM).
 * Source files are opened strictly read-only and never modified.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const DEFAULT_SOURCE_DIR = path.join(
  os.homedir(),
  "code",
  "Bitcoin",
  "bitcoinstory",
  "Stories-about-Bitcoin",
  "资料"
);
const SOURCE_DIR = process.env.SATOSHI_ARCHIVE_SOURCE_DIR || DEFAULT_SOURCE_DIR;
const DATA_DIR = path.join(REPO_ROOT, "client", "public", "data");

const ARCHIVE_OUTPUT_PATH = path.join(DATA_DIR, "satoshi-archive.json");
const FORENSICS_OUTPUT_PATH = path.join(DATA_DIR, "satoshi-forensics.json");
const WARROOM_OUTPUT_PATH = path.join(DATA_DIR, "overflow-warroom.json");

const GENESIS_UTC_MS = Date.UTC(2009, 0, 3, 0, 0, 0);

/** Classic controversial Bitcointalk topics included with full surrounding replies */
const KEY_DEBATE_TOPICS = new Set([191, 198, 202, 360, 532, 571, 823, 1735]);

/** Canonical landmark quotes highlighted in featured presets */
const FEATURED_IDS = new Set([
  "email-1", // Whitepaper announcement (2008-10-31)
  "email-3", // Proof-of-work & scaling early reply
  "email-5", // Honest nodes CPU power
  "email-33", // Bitcoin v0.1 released
  "email-34", // Hal Finney thought experiment
  "email-61", // Aug 15 2010 ALERT - we are investigating a problem
  "p2p-post1", // Root problem with conventional currency
  "topic48-msg329", // In 20 years: very large volume or no volume
  "topic191-msg1585", // Dealing with SHA-256 collisions
  "topic198-msg1647", // Lost coins are a donation to everyone
  "topic202-msg2133", // Quantum computers & signature upgrade transition
  "topic286-msg2947", // Simplified Payment Verification (SPV)
  "topic360-msg3520", // SHA-256 32-bit vs 64-bit analogy
  "topic571-msg5724", // Bitcoin address hides public key until spent
  "topic571-msg5778", // ECDSA vs RSA clarification
  "topic532-msg6306", // Scalability / "don't have time to try to convince you"
  "topic823-msg9530", // Aug 15 2010 CheckTransaction overflow patch
  "topic823-msg9548", // Aug 15 2010 SVN rev 132 uploaded (2h 36m)
  "topic1347-msg15366", // Phasing in block size limit increase
  "topic1735-msg26999", // Dec 5 2010 09:08 UTC WikiLeaks sleep breach
  "topic2216-msg29280", // WikiLeaks hornet's nest
  "topic2228-msg29479", // Dec 12 2010 Final Bitcointalk post (0.3.19)
]);

/** Landmark quotes that get static pre-rendered /q/<id>/index.html + 1200x630 PNG OG cards */
const STATIC_OG_IDS = new Set([
  ...FEATURED_IDS,
  "p2p-post4",
  "p2p-post7",
  "p2p-post14",
  "email-9", // Hal Finney first reply to whitepaper
  "email-11", // Satoshi replying to Hal Finney
  "email-58", // Bitcoin 0.2 released
  "email-59", // Bitcoin 0.3 released
  "topic12-msg45", // Mobile clients / Moore's law
  "topic191-msg1555", // lachesis SHA-256 challenge
  "topic198-msg1640", // laszlo ocean analogy
  "topic202-msg1920", // llama quantum computer challenge
  "topic532-msg6269", // bytemaster (Dan Larimer) scalability challenge
  "topic823-msg9494", // lfm block 74638 overflow detection
  "topic823-msg9531", // Satoshi stop generating call
  "topic823-msg9734", // Satoshi reorg overtake at 74689
  "topic1735-msg26876", // RHorning WikiLeaks challenge
]);

/** Classic 2-panel Thread Duels: [primaryId, challengerId] */
const CLASSIC_DUEL_PAIRS = [
  ["topic532-msg6306", "topic532-msg6269"], // Satoshi vs bytemaster (Dan Larimer)
  ["topic198-msg1647", "topic198-msg1640"], // Satoshi vs laszlo (Lost coins)
  ["topic1735-msg26999", "topic1735-msg26876"], // Satoshi vs RHorning (WikiLeaks 09:08 UTC)
  ["email-34", "email-33"], // Hal Finney vs Satoshi (v0.1 release)
  ["topic202-msg2133", "topic202-msg1920"], // Satoshi vs llama (Quantum / Meltdown)
  ["topic191-msg1585", "topic191-msg1555"], // Satoshi vs lachesis (SHA-256 collisions)
  ["topic823-msg9530", "topic823-msg9494"], // Satoshi patch vs lfm detection (184B BTC overflow)
];

const EMOTICON_MAP = {
  smiley: ":)",
  wink: ";)",
  tongue: ":P",
  cheesy: ":D",
  grin: ":D",
  sad: ":(",
  angry: ">:(",
  shocked: ":o",
  cool: "8)",
  huh: "???",
  rolleyes: "",
  embarrassed: ":$",
  cry: ":'(",
  undecided: ":-/",
  lipsrsealed: ":-X",
  kiss: ":-*",
};

const KNOWN_HTML_TAG_RE =
  /<\/?(?:div|br|p|a|ul|ol|li|img|b|i|strong|em|del|span|tt|hr|sub|sup|table|thead|tbody|tr|td|th|blockquote|pre|code)\b[^>]*>/gi;

function safeFromCodePoint(cp, rawMatch) {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) {
    return rawMatch;
  }
  return String.fromCodePoint(cp);
}

const NAMED_HTML_ENTITIES = Object.freeze({
  nbsp: " ",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  amp: "&",
});

const HTML_ENTITY_RE =
  /\u00a0|&(nbsp|quot|apos|lt|gt|amp);|&#(\d+);|&#x([0-9a-f]+);/gi;
const CRLF_RE = /\r\n?/g;
const POST_DIV_OPEN_RE = /^\s*<div\s+class="post">\s*/i;
const POST_DIV_CLOSE_RE = /\s*<\/div>\s*$/i;
const IMG_ALT_RE = /<img\b[^>]*alt="([^"]*)"[^>]*\/?>/gi;
const STRUCTURAL_TAG_RE =
  /<br\s*\/?>|<hr\s*\/?>|<\/(?:p|li|tr)>|<li\b[^>]*>|<\/td>\s*<td\b[^>]*>/gi;
const QUOTEHEADER_DIV_RE = /<div\s+class="quoteheader">([\s\S]*?)<\/div>/gi;
const CODEHEADER_DIV_RE = /<div\s+class="codeheader">([\s\S]*?)<\/div>/gi;
const INNER_QUOTE_DIV_RE =
  /<div\s+class="quote">((?:(?!<div\b)[\s\S])*?)<\/div>/gi;
const CODE_DIV_RE = /<div\s+class="code">([\s\S]*?)<\/div>/gi;
const HORIZ_WS_RE = /[ \t]+/g;
const LINE_TRAIL_SPACE_RE = / (?=\n|$)/g;
const MULTI_NL_RE = /\n{3,}/g;

function decodeHtmlEntities(input) {
  const s = String(input || "");
  if (!s.includes("&") && !s.includes("\u00a0")) return s;
  return s.replace(
    HTML_ENTITY_RE,
    (match, named, dec, hex) => {
      if (match === "\u00a0") return " ";
      if (named) return NAMED_HTML_ENTITIES[named.toLowerCase()];
      if (dec) return safeFromCodePoint(Number(dec), match);
      if (hex) return safeFromCodePoint(parseInt(hex, 16), match);
      return match;
    }
  );
}

/**
 * Converts Bitcointalk HTML post bodies into clean, readable plain text.
 * Preserves quote blocks prefixed with `> ` so quoted context is clearly
 * separated from the author's own words.
 */
const IMG_QUICK_RE = /<img\b/i;
const QUOTEHEADER_QUICK_RE = /quoteheader/i;
const CODEHEADER_QUICK_RE = /codeheader/i;
const QUOTE_QUICK_RE = /class="quote"/i;
const CODE_QUICK_RE = /class="code"/i;
const TRAILING_WS_NL_RE = /[ \t]+\n/g;

function cleanForumHtml(rawHtml) {
  if (!rawHtml) return "";

  let html = String(rawHtml);
  if (html.includes("\r")) html = html.replace(CRLF_RE, "\n");
  if (html.includes("<")) {
    html = html.replace(POST_DIV_OPEN_RE, "");
    html = html.replace(POST_DIV_CLOSE_RE, "");

    if (IMG_QUICK_RE.test(html)) {
      html = html.replace(IMG_ALT_RE, (_, alt) => {
        const mapped = EMOTICON_MAP[alt.toLowerCase()];
        return mapped !== undefined ? ` ${mapped} ` : " ";
      });
    }

    html = html.replace(STRUCTURAL_TAG_RE, (tag) => {
      const c1 = tag.charCodeAt(1) | 32;
      if (c1 === 104) return "\n---\n"; // <hr
      if (c1 === 108) return "- "; // <li
      if (tag.charCodeAt(1) === 47 && (tag.charCodeAt(2) | 32) === 116 && (tag.charCodeAt(3) | 32) === 100) {
        return " | "; // </td...
      }
      return "\n";
    });

    if (QUOTEHEADER_QUICK_RE.test(html)) {
      html = html.replace(QUOTEHEADER_DIV_RE, (_, inner) => {
        const label = inner.replace(KNOWN_HTML_TAG_RE, "").trim();
        return label ? `\n> [${label}]\n` : "\n";
      });
    }

    if (CODEHEADER_QUICK_RE.test(html)) {
      html = html.replace(CODEHEADER_DIV_RE, (_, inner) => {
        const label = inner.replace(KNOWN_HTML_TAG_RE, "").trim();
        return label ? `\n${label}\n` : "\n";
      });
    }

    if (QUOTE_QUICK_RE.test(html)) {
      for (let safety = 0; safety < 20; safety += 1) {
        const next = html.replace(INNER_QUOTE_DIV_RE, (_, inner) => {
          const lines = inner
            .replace(KNOWN_HTML_TAG_RE, "")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => (line.startsWith(">") ? `>${line}` : `> ${line}`));
          return lines.length ? `\n${lines.join("\n")}\n\n` : "\n";
        });
        if (next === html) break;
        html = next;
      }
    }

    if (CODE_QUICK_RE.test(html)) {
      html = html.replace(CODE_DIV_RE, (_, inner) => `\n${inner.trim()}\n\n`);
    }

    html = html.replace(KNOWN_HTML_TAG_RE, "");
  }

  let text = decodeHtmlEntities(html);
  text = text.replace(HORIZ_WS_RE, " ");
  text = text.replace(TRAILING_WS_NL_RE, "\n");
  text = text.replace(MULTI_NL_RE, "\n\n");
  return text.trim();
}

/**
 * Strips quoted blocks & code blocks from raw forum HTML while preserving
 * exact internal spacing (including decoded &nbsp; / \u00a0) for stylometry.
 */
function extractOwnForumProseForStylometry(rawHtml) {
  if (!rawHtml) return "";
  let html = String(rawHtml).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  html = html.replace(/<div\s+class="quoteheader">[\s\S]*?<\/div>/gi, "\n");
  let safety = 0;
  const innerQuoteRe =
    /<div\s+class="quote">((?:(?!<div\b)[\s\S])*?)<\/div>/gi;
  while (innerQuoteRe.test(html) && safety < 20) {
    safety += 1;
    html = html.replace(innerQuoteRe, "\n");
  }
  html = html.replace(/<div\s+class="codeheader">[\s\S]*?<\/div>/gi, "\n");
  html = html.replace(/<div\s+class="code">[\s\S]*?<\/div>/gi, "\n");
  html = html.replace(/<br\s*\/?>/gi, "\n");
  html = html.replace(KNOWN_HTML_TAG_RE, "");
  return decodeHtmlEntities(html);
}

/**
 * Strips quoted lines (`> ...`) from raw email text while preserving exact
 * internal spacing for stylometry.
 */
function extractOwnEmailProseForStylometry(rawText) {
  if (!rawText) return "";
  const lines = String(rawText)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => !/^\s*>/.test(line));
  return decodeHtmlEntities(lines.join("\n").replace(KNOWN_HTML_TAG_RE, ""));
}

function cleanEmailText(rawText) {
  if (!rawText) return "";

  let text = String(rawText).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  text = text.replace(KNOWN_HTML_TAG_RE, "");
  text = decodeHtmlEntities(text);

  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatBeijingTime(isoUtc) {
  const ms = Date.parse(isoUtc);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid UTC timestamp: ${isoUtc}`);
  }
  const bj = new Date(ms + 8 * 60 * 60 * 1000);
  const yyyy = bj.getUTCFullYear();
  const mm = String(bj.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(bj.getUTCDate()).padStart(2, "0");
  const hh = String(bj.getUTCHours()).padStart(2, "0");
  const min = String(bj.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min} +08:00`;
}

function normalizeUtcIso(rawDate) {
  const ms = Date.parse(rawDate);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid UTC timestamp: ${rawDate}`);
  }
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
}

function computeBitcoinDay(isoUtc) {
  const ms = Date.parse(isoUtc);
  return Math.floor((ms - GENESIS_UTC_MS) / 86400000);
}

function formatTimeDeltaLabel(earlierIso, laterIso) {
  const diffMs = Math.abs(Date.parse(laterIso) - Date.parse(earlierIso));
  const totalMinutes = Math.max(1, Math.round(diffMs / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  if (days >= 1) {
    return hours > 0 ? `+${days}d ${hours}h` : `+${days}d`;
  }
  if (hours >= 1) {
    return `+${hours}h ${String(mins).padStart(2, "0")}m`;
  }
  return `+${mins}m`;
}

function parseBitcointalkUrl(url) {
  if (!url) return { topicId: null, msgId: null };
  const match = url.match(/topic=(\d+)\.msg(\d+)/);
  if (!match) return { topicId: null, msgId: null };
  return {
    topicId: Number(match[1]),
    msgId: Number(match[2]),
  };
}

function deriveTags({ threadTitle, text, topicId }) {
  const haystack = `${threadTitle}\n${text}`;
  const tags = [];

  if (
    topicId === 191 ||
    topicId === 202 ||
    topicId === 360 ||
    topicId === 571 ||
    /\bquantum\b|sha-?256.*broken|completely broken|signatures were compromised|elliptic curve|\becdsa\b|ripemd-160/i.test(
      haystack
    )
  ) {
    tags.push("quantum");
  }

  if (
    topicId === 198 ||
    /lost coins|dying bitcoins|donation to everyone|lose.{0,20}wallet|lost.{0,20}(?:private )?keys/i.test(
      haystack
    )
  ) {
    tags.push("lost-coins");
  }

  if (
    topicId === 532 ||
    /\bscal(?:e|ing|ability)\b|block\s*size|max_?block_?size|bandwidth|\bvisa\b|100\s*mb|1\s*mb|moore'?s law|server farms|data\s*cent/i.test(
      haystack
    )
  ) {
    tags.push("scaling");
  }

  if (
    /in 20 years|20 years|few decades|several decades|transition.{0,30}transaction fees|21 million|very large transaction volume|or no volume/i.test(
      haystack
    )
  ) {
    tags.push("20-years");
  }

  if (
    /central bank|fiat currenc|fractional reserve|trusted third part|conventional currenc|credit bubbles|financial institution/i.test(
      haystack
    )
  ) {
    tags.push("banks");
  }

  if (
    /simplified payment verification|\bspv\b|lightweight client|merkle\s*(?:branch|tree|root)|headers\s*only|block headers|pruning/i.test(
      haystack
    )
  ) {
    tags.push("spv");
  }

  return tags;
}

function normalizeAuthor(rawName, isSatoshi) {
  if (isSatoshi) return "Satoshi Nakamoto";
  return String(rawName || "Unknown").replace(/\s+/g, " ").trim();
}

function countDoubleSpaces(texts) {
  let doubleCount = 0;
  let singleCount = 0;

  for (const text of texts) {
    const dMatches = text.match(/[.!?] {2,}[A-Z]/g) || [];
    const sMatches = text.match(/[.!?] [A-Z]/g) || [];
    doubleCount += dMatches.length;
    singleCount += sMatches.length;
  }

  const total = doubleCount + singleCount;
  const percent = total > 0 ? Number(((doubleCount / total) * 100).toFixed(1)) : 0;
  return { doubleCount, singleCount, percent };
}

function buildForensicsPayload(rawForum, rawEmails, archiveById, generatedAt) {
  const bctSatRaw = rawForum.filter(
    (p) => p.satoshi_id != null && (p.url || "").includes("bitcointalk.org")
  );
  const p2pSatRaw = rawForum.filter(
    (p) => p.satoshi_id != null && (p.url || "").includes("p2pfoundation")
  );
  const p2pVerifiedRaw = p2pSatRaw.filter((p) => p.date < "2011");
  const p2pOutlierRaw = p2pSatRaw.find((p) => p.date >= "2011");
  const emailSatRaw = rawEmails.filter((e) => e.satoshi_id != null);
  const peerForumRaw = rawForum.filter((p) => p.satoshi_id == null);

  const verifiedItems = [
    ...bctSatRaw.map((p) => {
      const { topicId, msgId } = parseBitcointalkUrl(p.url);
      return {
        id: `topic${topicId}-msg${msgId}`,
        timestampUtc: normalizeUtcIso(p.date),
      };
    }),
    ...p2pVerifiedRaw.map((p) => ({
      id: `p2p-post${p.id}`,
      timestampUtc: normalizeUtcIso(p.date),
    })),
    ...emailSatRaw.map((e) => ({
      id: `email-${e.id}`,
      timestampUtc: normalizeUtcIso(e.date),
    })),
  ].sort((a, b) => a.timestampUtc.localeCompare(b.timestampUtc));

  const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    count: 0,
    sampleIds: [],
  }));

  for (const item of verifiedItems) {
    const h = new Date(Date.parse(item.timestampUtc)).getUTCHours();
    hourlyBuckets[h].count += 1;
    // Prioritize featured posts and keep deterministic representative samples
    hourlyBuckets[h].sampleIds.push(item.id);
  }

  for (const bucket of hourlyBuckets) {
    bucket.sampleIds.sort((a, b) => {
      const ea = archiveById.get(a);
      const eb = archiveById.get(b);
      const fa = ea?.featured ? 1 : 0;
      const fb = eb?.featured ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return a.localeCompare(b);
    });
    bucket.sampleIds = bucket.sampleIds.slice(0, 6);
  }

  // Stylometry from raw un-normalized own prose
  const satForumProse = [...bctSatRaw, ...p2pVerifiedRaw].map((p) =>
    extractOwnForumProseForStylometry(p.text)
  );
  const satEmailProse = emailSatRaw.map((e) =>
    extractOwnEmailProseForStylometry(e.text)
  );
  const peerProse = peerForumRaw.map((p) =>
    extractOwnForumProseForStylometry(p.text)
  );

  const doubleSpace = {
    satoshiForum: countDoubleSpaces(satForumProse),
    satoshiEmail: countDoubleSpaces(satEmailProse),
    earlyPeers: countDoubleSpaces(peerProse),
  };

  const combined581Prose = [...satForumProse, ...satEmailProse].join("\n");
  const countWordFamily = (stem) => {
    const re = new RegExp(`\\b${stem}[a-z]*\\b`, "gi");
    return (combined581Prose.match(re) || []).length;
  };

  const spellingLedger = [
    {
      uk: "neighbour",
      ukCount: countWordFamily("neighbour"),
      us: "neighbor",
      usCount: countWordFamily("neighbor"),
      noteEn: "100% British spelling across networking discussions.",
      noteZh: "网络节点讨论中全部采用英式拼写。",
    },
    {
      uk: "grey",
      ukCount: countWordFamily("grey"),
      us: "gray",
      usCount: countWordFamily("gray"),
      noteEn: "Consistent UK spelling for UI state descriptions.",
      noteZh: "界面状态描述中稳定使用英式拼写。",
    },
    {
      uk: "favour",
      ukCount: countWordFamily("favour"),
      us: "favor",
      usCount: countWordFamily("favor"),
    },
    {
      uk: "analyse",
      ukCount: countWordFamily("analyse"),
      us: "analyze",
      usCount: countWordFamily("analyze"),
    },
    {
      uk: "defence",
      ukCount: countWordFamily("defence"),
      us: "defense",
      usCount: countWordFamily("defense"),
    },
    {
      uk: "bloody",
      ukCount: countWordFamily("bloody"),
      us: "damn",
      usCount: countWordFamily("damn"),
      noteEn: 'British colloquialism ("bloody hard") alongside neutral prose.',
      noteZh: '出现典型英式口语 "bloody hard"。',
    },
    {
      uk: "colour",
      ukCount: countWordFamily("colour"),
      us: "color",
      usCount: countWordFamily("color"),
      noteEn: "Genuine UK + US mix: American form appears in CSS/UI and prose.",
      noteZh: "真实呈现英美混用，美式拼写同时出现在界面与正文中。",
    },
    {
      uk: "catalogue",
      ukCount: countWordFamily("catalogue"),
      us: "catalog",
      usCount: countWordFamily("catalog"),
      noteEn: "All US instances reference poedit / gettext translation catalog UI.",
      noteZh: "美式拼写均出现在引用 poedit 翻译目录菜单的语境中。",
    },
  ];

  const breachEntry = archiveById.get("topic1735-msg26999");
  const challengerEntry = archiveById.get("topic1735-msg26876");
  const finalPostEntry = archiveById.get("topic2228-msg29479");

  const daysBeforeFinalPost =
    breachEntry && finalPostEntry
      ? Math.round(
          (Date.parse(finalPostEntry.timestampUtc) -
            Date.parse(breachEntry.timestampUtc)) /
            86400000
        )
      : 7;

  return {
    generatedAt,
    verifiedCount: verifiedItems.length,
    breakdown: {
      bitcointalk: bctSatRaw.length,
      p2pfoundation: p2pVerifiedRaw.length,
      email: emailSatRaw.length,
    },
    disputedOutlier: {
      id: p2pOutlierRaw ? `p2p-post${p2pOutlierRaw.id}` : "p2p-post14",
      timestampUtc: p2pOutlierRaw
        ? normalizeUtcIso(p2pOutlierRaw.date)
        : "2014-03-07T01:17:00Z",
      excerpt: "I am not Dorian Nakamoto.",
      reasonEn:
        "Posted 3.2 years after Satoshi's Dec 2010 departure on a P2P Foundation account later suspected of compromise; excluded from 2008–2010 baseline statistics.",
      reasonZh:
        "发布于中本聪 2010 年 12 月淡出后 3.2 年，对应 P2P Foundation 账号后来存在争议，因此从 2008–2010 基准统计中单独隔离。",
    },
    hourlyUtc: hourlyBuckets,
    silenceWindowUtc: { startHour: 7, endHour: 11 },
    sleepBreach: {
      id: breachEntry?.id || "topic1735-msg26999",
      timestampUtc: breachEntry?.timestampUtc || "2010-12-05T09:08:08Z",
      timestampBeijing:
        breachEntry?.timestampBeijing || "2010-12-05 17:08 +08:00",
      threadTitle: breachEntry?.threadTitle || "Re: Wikileaks contact info?",
      quote:
        'No, don\'t "bring it on". The project needs to grow gradually so the software can be strengthened along the way. I make this appeal to WikiLeaks not to try to use Bitcoin.',
      challengerAuthor: challengerEntry?.author || "RHorning",
      challengerQuote:
        "Basically, bring it on. Let's encourage Wikileaks to use Bitcoins and I'm willing to face any risk or fallout from that act.",
      daysBeforeFinalPost,
      finalPostId: finalPostEntry?.id || "topic2228-msg29479",
      finalPostUtc: finalPostEntry?.timestampUtc || "2010-12-12T18:22:33Z",
      sourceUrl:
        breachEntry?.sourceUrl ||
        "https://bitcointalk.org/index.php?topic=1735.msg26999#msg26999",
    },
    stylometry: {
      doubleSpace,
      spellingLedger,
    },
  };
}

function buildWarRoomPayload(archiveById, allTopic823Items, generatedAt) {
  const curatedMeta = {
    "topic823-msg9494": {
      phase: "detect",
      milestone: true,
      headlineEn: "Block #74638 Overflow Detected (184.46B BTC)",
      headlineZh: "发现第 74638 区块整数溢出（凭空增发 1844.67 亿 BTC）",
      excerpt:
        "seems a block at height 74638 has expoited a bug in the net. It uses an integer overflow to make a negative total transaction. The two transaction outputs are both ~92 billion BTC.",
      badChainHeight: 74638,
      patchedChainHeight: 74637,
    },
    "topic823-msg9518": {
      phase: "detect",
      milestone: false,
      headlineEn: "Community Debates Halting Mining",
      headlineZh: "社区讨论是否暂停挖矿并准备硬分叉回滚",
      excerpt:
        "Whether to stop generating depends on the possible solution. If there are ever bad blocks, an officially patched Bitcoin could reject the exploit chain.",
      badChainHeight: 74647,
      patchedChainHeight: 74637,
    },
    "email-61": {
      phase: "alert",
      milestone: true,
      headlineEn: "Satoshi Issues Mailing List Emergency Alert",
      headlineZh: "中本聪通过邮件列表发布全网紧急警报",
      excerpt:
        "*** WARNING *** We are investigating a problem. DO NOT TRUST ANY TRANSACTIONS THAT HAPPENED AFTER 15.08.2010 17:05 UTC (block 74638) until the issue is resolved.",
      badChainHeight: 74649,
      patchedChainHeight: 74637,
    },
    "topic823-msg9524": {
      phase: "patch",
      milestone: false,
      headlineEn: "Gavin Andresen Posts First Emergency Diff",
      headlineZh: "Gavin Andresen 提交首个临时防御补丁",
      excerpt:
        "Until there is a better fix... after a very small amount of testing this patch rejects outputs exceeding 21 million BTC.",
      badChainHeight: 74649,
      patchedChainHeight: 74637,
    },
    "topic823-msg9526": {
      phase: "patch",
      milestone: false,
      headlineEn: "Jeff Garzik Mirrors Raw Patch Gist",
      headlineZh: "Jeff Garzik 同步分发原始补丁便于快速编译",
      excerpt:
        "Or the same patch from GitHub gist which gives us the raw patch that can be applied directly.",
      badChainHeight: 74650,
      patchedChainHeight: 74637,
    },
    "topic823-msg9530": {
      phase: "patch",
      milestone: true,
      headlineEn: "Satoshi Publishes CheckTransaction() C++ Fix",
      headlineZh: "中本聪发布 CheckTransaction() 核心 C++ 修复代码",
      excerpt:
        "Here's the preliminary change. Look right? Checking txout.nValue > MAX_MONEY and nValueOut > MAX_MONEY in CheckTransaction(). Will SVN shortly.",
      badChainHeight: 74652,
      patchedChainHeight: 74637,
    },
    "topic823-msg9531": {
      phase: "freeze",
      milestone: true,
      headlineEn: "Satoshi Calls on Miners to Stop Generating",
      headlineZh: "中本聪呼吁矿工暂停在问题链上继续出块",
      excerpt:
        "It would help if people stop generating. We will probably need to re-do a branch around the current one, and the less you generate the faster that will be.",
      badChainHeight: 74654,
      patchedChainHeight: 74637,
    },
    "topic823-msg9539": {
      phase: "freeze",
      milestone: false,
      headlineEn: "Satoshi Coordinates Pre-74000 Chain Snapshot",
      headlineZh: "中本聪协调使用 74000 区块前的干净链快照",
      excerpt:
        "Once you have an update, you could download knightmb's block chain ending before block 74000 so the most recent security lockin checks it.",
      badChainHeight: 74657,
      patchedChainHeight: 74637,
    },
    "topic823-msg9548": {
      phase: "commit",
      milestone: true,
      headlineEn: "SVN rev 132 Uploaded (2h 36m Response)",
      headlineZh: "修复补丁提交至 SVN rev 132（全程仅 2 小时 36 分）",
      excerpt:
        "Patch is uploaded to SVN rev 132! Recommended steps: 1) Shut down. 2) Replace blk0001.dat and blkindex.dat. 3) Upgrade to patched client.",
      badChainHeight: 74659,
      patchedChainHeight: 74637,
    },
    "topic823-msg9573": {
      phase: "commit",
      milestone: false,
      headlineEn: "Satoshi Advises Older Snapshots + SSE2 Speedup",
      headlineZh: "中本聪提醒勿用尾部快照并准备集成 4-way SSE2",
      excerpt:
        "Don't update the block chain download right up to the end. A somewhat old one is better so it can download and verify the most recent blocks.",
      badChainHeight: 74664,
      patchedChainHeight: 74637,
    },
    "topic823-msg9576": {
      phase: "commit",
      milestone: false,
      headlineEn: "Pre-74000 Bootstrap Chain Confirmed",
      headlineZh: "确认小于 74000 高度的引导区块文件",
      excerpt:
        "Confirming knightmb's pre-74000 bootstrap archive so operators can resync cleanly onto the valid fork.",
      badChainHeight: 74666,
      patchedChainHeight: 74637,
    },
    "topic823-msg9584": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Bitcoin 0.3.10 Linux Build Ships with SSE2",
      headlineZh: "0.3.10 Linux 应急版发布并开启良链算力爬坡",
      excerpt:
        "Starting at 67000 is perfect. At the moment you'll stop at 74638. It should start slowly creeping up as more nodes upgrade and generate.",
      badChainHeight: 74667,
      patchedChainHeight: 74638,
    },
    "topic823-msg9586": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Satoshi Discusses Client Safe-Mode Warning",
      headlineZh: "中本聪回应客户端安全预警机制设计",
      excerpt:
        "Evaluating client-side alert display mechanisms so future critical warnings reach operators immediately.",
      badChainHeight: 74667,
      patchedChainHeight: 74638,
    },
    "topic823-msg9623": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Explaining Post-74638 Transaction Replay",
      headlineZh: "解答 74638 区块后正常交易的重播与确认状态",
      excerpt:
        "Legitimate transactions submitted after the bad block remain valid and will be re-included once the clean chain takes over.",
      badChainHeight: 74673,
      patchedChainHeight: 74645,
    },
    "topic823-msg9624": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Troubleshooting Nodes Stuck at #74638",
      headlineZh: "指导停留在 74638 高度的 0.3.10 节点连接良链",
      excerpt:
        "If you still show 74638 blocks then you aren't connected to any 0.3.10 nodes yet.",
      badChainHeight: 74673,
      patchedChainHeight: 74645,
    },
    "topic823-msg9628": {
      phase: "reorg",
      milestone: false,
      headlineEn: "How Legacy Clients Automatically Reorg",
      headlineZh: "解释未升级旧节点在最长链反超后如何自动重组",
      excerpt:
        "Once the patched 0.3.10 chain becomes longer than the bad chain, un-upgraded clients will automatically switch to the valid longer chain.",
      badChainHeight: 74674,
      patchedChainHeight: 74646,
    },
    "topic823-msg9642": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Patched Chain Reaches +14 Clean Blocks",
      headlineZh: "修复链已连续产出 14 个有效区块，超半数节点完成升级",
      excerpt:
        "The bad chain is also slowed down as more nodes upgrade. We've already generated 14 blocks since 74638. More than half of connected nodes are already 0.3.10.",
      badChainHeight: 74676,
      patchedChainHeight: 74652,
    },
    "topic823-msg9648": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Bad Chain at #74678 — Closing the Gap",
      headlineZh: "问题链位于 74678 高度，修复链算力迅速逼近反超",
      excerpt:
        "It looks like the bad chain was on block 74678 recently. Can't wait to overtake it.",
      badChainHeight: 74678,
      patchedChainHeight: 74656,
    },
    "topic823-msg9734": {
      phase: "reorg",
      milestone: true,
      headlineEn: "Clean Chain Overtakes Bad Chain (~#74689)",
      headlineZh: "修复链在约 74689 高度完成反超，1844 亿假币彻底孤立",
      excerpt:
        "It looks like we overtook the bad chain somewhere around 74689. 0.3.9 and lower nodes have been responding with the current block number for some hours now.",
      badChainHeight: 74688,
      patchedChainHeight: 74720,
    },
    "topic823-msg9841": {
      phase: "reorg",
      milestone: false,
      headlineEn: "Post-Reorg Hygiene for Un-Upgraded Nodes",
      headlineZh: "重组完成后提醒旧节点升级以清理内存池中的溢出交易",
      excerpt:
        "Un-upgraded nodes have the correct chain most of the time, but they are still trying to include the overflow transaction in every block.",
      badChainHeight: 74688,
      patchedChainHeight: 74785,
    },
  };

  const t0Ms = Date.parse(
    archiveById.get("topic823-msg9494")?.timestampUtc || "2010-08-15T19:04:11Z"
  );

  const selectedIds = Object.keys(curatedMeta);
  const events = selectedIds
    .map((archiveId) => {
      const entry = archiveById.get(archiveId);
      if (!entry) return null;
      const meta = curatedMeta[archiveId];
      const elapsedMinutes = Math.max(
        0,
        Math.round((Date.parse(entry.timestampUtc) - t0Ms) / 60000)
      );
      return {
        id: `wr-${archiveId}`,
        archiveId: entry.id,
        source: entry.source,
        author: entry.author,
        isSatoshi: entry.isSatoshi,
        timestampUtc: entry.timestampUtc,
        timestampBeijing: entry.timestampBeijing,
        elapsedMinutes,
        phase: meta.phase,
        milestone: meta.milestone,
        headlineEn: meta.headlineEn,
        headlineZh: meta.headlineZh,
        excerpt: meta.excerpt,
        fullText: entry.text,
        sourceUrl: entry.sourceUrl,
        badChainHeight: meta.badChainHeight,
        patchedChainHeight: meta.patchedChainHeight,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.timestampUtc.localeCompare(b.timestampUtc));

  const satoshiTopic823Count = allTopic823Items.filter(
    (item) => item.isSatoshi
  ).length;

  return {
    generatedAt,
    incident: {
      cve: "CVE-2010-5139",
      dateUtc: "2010-08-15",
      bitcoinDay: computeBitcoinDay("2010-08-15T19:04:11Z"),
      badBlockHeight: 74638,
      outputBtcEach: "92233720368.54277039",
      totalCreatedBtc: "184467440737.09551616",
      patchDurationLabel: "2h 36m",
      svnRevision: 132,
      totalTopicPosts: allTopic823Items.length,
      satoshiPostCount: satoshiTopic823Count,
    },
    events,
  };
}

function main() {
  const forumPath = path.join(SOURCE_DIR, "forum_posts.json");
  const emailsPath = path.join(SOURCE_DIR, "emails.json");

  if (!fs.existsSync(forumPath) || !fs.existsSync(emailsPath)) {
    throw new Error(
      `Source files not found in ${SOURCE_DIR}. Expected forum_posts.json and emails.json.`
    );
  }

  const rawForum = JSON.parse(fs.readFileSync(forumPath, "utf8"));
  const rawEmails = JSON.parse(fs.readFileSync(emailsPath, "utf8"));

  const items = [];
  const seenIds = new Set();

  let satoshiForumCount = 0;
  let keyDebateReplyCount = 0;

  for (const post of rawForum) {
    const isSatoshi = post.satoshi_id != null;
    const { topicId, msgId } = parseBitcointalkUrl(post.url);
    const isKeyDebate = topicId !== null && KEY_DEBATE_TOPICS.has(topicId);

    if (!isSatoshi && !isKeyDebate) continue;

    const isP2p = (post.url || "").includes("p2pfoundation");
    const id =
      topicId !== null && msgId !== null
        ? `topic${topicId}-msg${msgId}`
        : `p2p-post${post.id}`;

    if (seenIds.has(id)) {
      throw new Error(`Duplicate archive ID detected: ${id}`);
    }
    seenIds.add(id);

    if (isSatoshi) {
      satoshiForumCount += 1;
    } else {
      keyDebateReplyCount += 1;
    }

    const timestampUtc = normalizeUtcIso(post.date);
    const threadTitle = String(post.subject || "Untitled Thread")
      .replace(/\s+/g, " ")
      .trim();
    const text = cleanForumHtml(post.text);
    const tags = deriveTags({ threadTitle, text, topicId });

    items.push({
      id,
      source: "bitcointalk",
      sourcePlatform: isP2p ? "p2pfoundation" : "bitcointalk",
      author: normalizeAuthor(post.poster_name, isSatoshi),
      isSatoshi,
      isKeyDebate,
      disputedOutlier: id === "p2p-post14",
      bitcoinDay: computeBitcoinDay(timestampUtc),
      topicId,
      msgId,
      threadTitle,
      timestampUtc,
      timestampBeijing: formatBeijingTime(timestampUtc),
      sourceUrl: String(post.url || "").trim(),
      text,
      tags,
      featured: FEATURED_IDS.has(id),
      hasStaticOg: STATIC_OG_IDS.has(id),
    });
  }

  let emailCount = 0;
  let satoshiEmailCount = 0;

  for (const email of rawEmails) {
    const isSatoshi = email.satoshi_id != null;
    const id = `email-${email.id}`;

    if (seenIds.has(id)) {
      throw new Error(`Duplicate archive ID detected: ${id}`);
    }
    seenIds.add(id);

    emailCount += 1;
    if (isSatoshi) satoshiEmailCount += 1;

    const timestampUtc = normalizeUtcIso(email.date);
    const threadTitle = String(email.subject || "Untitled Email")
      .replace(/\s+/g, " ")
      .trim();
    const text = cleanEmailText(email.text);
    const tags = deriveTags({ threadTitle, text, topicId: null });

    items.push({
      id,
      source: "email",
      sourcePlatform: "email",
      author: normalizeAuthor(email.sent_from, isSatoshi),
      isSatoshi,
      isKeyDebate: false,
      disputedOutlier: false,
      bitcoinDay: computeBitcoinDay(timestampUtc),
      topicId: null,
      msgId: null,
      threadTitle,
      timestampUtc,
      timestampBeijing: formatBeijingTime(timestampUtc),
      sourceUrl: String(email.url || "").trim(),
      text,
      tags,
      featured: FEATURED_IDS.has(id),
      hasStaticOg: STATIC_OG_IDS.has(id),
    });
  }

  // Deterministic chronological ordering
  items.sort((a, b) => {
    const cmp = a.timestampUtc.localeCompare(b.timestampUtc);
    return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
  });

  const archiveById = new Map(items.map((item) => [item.id, item]));

  // Wire classic 2-panel duels with exact response time delta
  let duelCount = 0;
  for (const [primaryId, challengerId] of CLASSIC_DUEL_PAIRS) {
    const primary = archiveById.get(primaryId);
    const challenger = archiveById.get(challengerId);
    if (!primary || !challenger) {
      throw new Error(
        `Classic duel partner missing: ${primaryId} <-> ${challengerId}`
      );
    }
    const deltaLabel = formatTimeDeltaLabel(
      challenger.timestampUtc,
      primary.timestampUtc
    );
    primary.duelPartnerId = challenger.id;
    primary.duelDeltaLabel = deltaLabel;
    challenger.duelPartnerId = primary.id;
    challenger.duelDeltaLabel = deltaLabel;
    duelCount += 1;
  }

  const generatedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

  const archivePayload = {
    version: 2,
    stats: {
      total: items.length,
      satoshiForum: satoshiForumCount,
      emails: emailCount,
      satoshiEmails: satoshiEmailCount,
      keyDebateReplies: keyDebateReplyCount,
      satoshiTotal: satoshiForumCount + satoshiEmailCount,
      verifiedSatoshi2008To2010:
        satoshiForumCount + satoshiEmailCount - 1,
      featured: items.filter((item) => item.featured).length,
      staticOgCount: items.filter((item) => item.hasStaticOg).length,
      duelPairs: duelCount,
      keyTopics: [...KEY_DEBATE_TOPICS].sort((a, b) => a - b),
    },
    items,
  };

  const forensicsPayload = buildForensicsPayload(
    rawForum,
    rawEmails,
    archiveById,
    generatedAt
  );

  const topic823Items = items.filter((item) => item.topicId === 823);
  const warRoomPayload = buildWarRoomPayload(
    archiveById,
    topic823Items,
    generatedAt
  );

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(ARCHIVE_OUTPUT_PATH, JSON.stringify(archivePayload), "utf8");
  fs.writeFileSync(
    FORENSICS_OUTPUT_PATH,
    JSON.stringify(forensicsPayload, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    WARROOM_OUTPUT_PATH,
    JSON.stringify(warRoomPayload, null, 2),
    "utf8"
  );

  const archiveKb = (fs.statSync(ARCHIVE_OUTPUT_PATH).size / 1024).toFixed(1);
  const forensicsKb = (fs.statSync(FORENSICS_OUTPUT_PATH).size / 1024).toFixed(1);
  const warroomKb = (fs.statSync(WARROOM_OUTPUT_PATH).size / 1024).toFixed(1);

  console.log(
    `[sync-archive] satoshi-archive.json (${archiveKb} KB): total=${archivePayload.stats.total}, satoshiForum=${archivePayload.stats.satoshiForum}, emails=${archivePayload.stats.emails}, keyDebateReplies=${archivePayload.stats.keyDebateReplies}, duelPairs=${archivePayload.stats.duelPairs}, staticOg=${archivePayload.stats.staticOgCount}`
  );
  console.log(
    `[sync-archive] satoshi-forensics.json (${forensicsKb} KB): verified=${forensicsPayload.verifiedCount} (${forensicsPayload.breakdown.bitcointalk}+${forensicsPayload.breakdown.p2pfoundation}+${forensicsPayload.breakdown.email}), doubleSpace=${forensicsPayload.stylometry.doubleSpace.satoshiForum.percent}%/${forensicsPayload.stylometry.doubleSpace.satoshiEmail.percent}% vs peers ${forensicsPayload.stylometry.doubleSpace.earlyPeers.percent}%`
  );
  console.log(
    `[sync-archive] overflow-warroom.json (${warroomKb} KB): topic823=${warRoomPayload.incident.totalTopicPosts} (satoshi=${warRoomPayload.incident.satoshiPostCount}), curatedEvents=${warRoomPayload.events.length}, bitcoinDay=${warRoomPayload.incident.bitcoinDay}`
  );
}

export { decodeHtmlEntities, cleanForumHtml };

const isMainModule =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  main();
}
