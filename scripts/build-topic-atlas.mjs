#!/usr/bin/env node
/**
 * Deterministic offline semantic topic indexer for Satoshi Nakamoto's archive.
 * Reads client/public/data/satoshi-archive.json and writes
 * client/public/data/satoshi-topic-atlas.json with byte-for-byte reproducibility.
 *
 * Usage:
 *   node scripts/build-topic-atlas.mjs
 *   node scripts/build-topic-atlas.mjs --check
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const INPUT_PATH = path.join(
  REPO_ROOT,
  "client/public/data/satoshi-archive.json"
);
const OUTPUT_PATH = path.join(
  REPO_ROOT,
  "client/public/data/satoshi-topic-atlas.json"
);

const CHECK_MODE = process.argv.includes("--check");

const CORE_TOPICS = [
  "consensus-pow",
  "scaling-spv",
  "privacy",
  "monetary-policy",
  "scripting",
  "governance",
];

const ALL_TOPICS = [...CORE_TOPICS, "general"];

/**
 * Weighted keyword rules scored against threadTitle + Satoshi's own non-quoted text.
 * Terms are ordered deterministically; each rule caps repetitions at 3 so one long
 * repetition cannot drown out secondary semantic dimensions.
 */
const TOPIC_RULES = new Map([
  [
    "consensus-pow",
    [
      ["proof-of-work", /\bproof[- ]of[- ]work\b/gi, 4],
      ["longest chain", /\blongest chain\b/gi, 4],
      ["double-spend", /\bdouble[- ]spend\w*\b/gi, 3.5],
      ["difficulty", /\bdifficulty\b/gi, 3],
      ["51% majority", /\b51%|majority of (?:the )?(?:cpu|network)\b/gi, 3.5],
      ["sha-256", /\bsha-?256\b/gi, 3],
      ["hashcash", /\bhashcash\b/gi, 3.5],
      ["cpu power", /\bcpu power|hashrate|hashing|nonce\b/gi, 2.5],
      ["ecdsa", /\becdsa|elliptic curve|signature algorithm|stronger sig|re-sign\b/gi, 3],
      ["quantum", /\bquantum|collision\b/gi, 3.5],
      ["reorg", /\breorg\w*|orphan|stale block|disconnectblock|connectblock\b/gi, 3],
      ["botnet", /\bbotnet|zombie farm\b/gi, 3],
      ["gpu", /\bgpu\b|\bcuda\b/gi, 3],
      ["overflow", /\boverflow bug|value overflow|74638|cve-2010-5139\b/gi, 3],
      ["6 blocks/hr", /\b6 blocks|10 minutes|block\s+header|timestamp\b/gi, 2],
      ["block chain", /\bblock\s*chain\b/gi, 1.5],
      ["generat", /\bminer\w*|generating\b/gi, 1.2],
      ["attack", /\battacker\b/gi, 1.5],
    ],
  ],
  [
    "scaling-spv",
    [
      ["spv", /\bspv\b|simplified payment verification/gi, 5],
      ["lightweight client", /\blightweight client|client[- ]only|header[- ]only|thin client\b/gi, 4.5],
      ["scalability", /\bscalab\w*|\bscaling\b|transaction rate|throughput\b/gi, 4],
      ["visa", /\bvisa\b/gi, 3.5],
      ["block size", /\bblock\s*size|maxblocksize|1\s*mb\b/gi, 4],
      ["bandwidth", /\bbandwidth\b/gi, 3],
      ["disk pruning", /\bprun\w*|reclaim(?:ing)? disk|disk space (?:needed|requirement|growth|limit|problem)\b/gi, 4],
      ["server farm", /\bserver farm|data ?center|100k nodes\b/gi, 3.5],
      ["snack machine", /\bsnack machine|10 seconds\b/gi, 4],
      ["merkle", /\bmerkle\b/gi, 4],
      ["zero-conf", /\bunconfirmed|zero[- ]conf|pending[- ]tx\b/gi, 2.5],
      ["dos", /\bdos attack|dos control|limitfreerelay|flood(?:ing)?|spam\b/gi, 2.5],
      ["relay", /\bsize limit|bytes per|kb per|megabyte|gigabyte|moore'?s law\b/gi, 2.5],
      ["network node", /\bnetwork node|full node|relay(?:ing)?\b/gi, 2],
    ],
  ],
  [
    "privacy",
    [
      ["anonymous", /\banonym\w*\b/gi, 4],
      ["pseudonymous", /\bpseudonym\w*\b/gi, 4.5],
      ["privacy", /\bprivacy\b/gi, 4],
      ["key pair", /\bnew (?:key|address)|key pair|new public key|fresh address\b/gi, 3.5],
      ["trace", /\btracing|trace\w*|lineage|reuse\b/gi, 3],
      ["tor/proxy", /\btor\b|\bsocks\b|\bproxy\b|\bport 8333\b/gi, 3],
      ["ip address", /\bip address\b/gi, 2.5],
      ["wallet encryption", /\bencrypt\w*|passphrase|wallet\.dat\b/gi, 2.5],
      ["identity", /\bidentity|identities|sock puppet\w*|blinding\b/gi, 2.5],
      ["pgp/gpg", /\bpgp\b|\bgpg\b|surveillance|eavesdrop/gi, 3],
    ],
  ],
  [
    "monetary-policy",
    [
      ["21 million", /\b21\s*million|21,000,000|finite limit|money supply|predetermined\b/gi, 5],
      ["halving", /\bhalving|cut in half|every 4 years|subsidy\b/gi, 4.5],
      ["inflation", /\binflation\b|\bdeflation\b/gi, 4],
      ["central bank", /\bcentral bank|federal reserve|fiat|debase|fractional reserve|credit bubble\b/gi, 4],
      ["gold/scarce", /\bprecious metal|\bgold\b|\bbase metal|intrinsic value|mises|commodity|scarce|scarcity\b/gi, 4],
      ["lost coins", /\blost coins?|dying bitcoins|donation to everyone\b/gi, 4.5],
      ["transaction fee", /\btransaction fee\w*|\bmicropayment\w*|\bfee\b/gi, 2.5],
      ["divisibility", /\bdecimal place\w*|subdivision|bc0\.|0\.01\b/gi, 3],
      ["energy cost", /\bcost of energy|stable-with-respect-to-energy\b/gi, 4.5],
      ["market value", /\bexchange rate|market price|monetary|store of value|reserve\b/gi, 2.5],
      ["economics", /\beconomic\w*|currency|worthless|value\b/gi, 1.8],
    ],
  ],
  [
    "scripting",
    [
      ["bitcoin script", /(?<!configure["']?\s)(?<!build\s)(?<!shell\s)(?<!bash\s)(?<!python\s)(?<!perl\s)(?<!php\s)(?<!startup\s)(?<!init\s)(?<!rc\s)(?<!java)\bscripts?\b(?!\s*(?:on|to)\s+(?:linux|windows|mac))/gi, 3.2],
      ["predicate", /\bpredicate\b/gi, 4.5],
      ["opcode", /\bop_[a-z0-9_]+\b|dup hash160|equalverify|checksig|evalscript\b/gi, 4.5],
      ["escrow", /\bescrow\b/gi, 4.5],
      ["multisig", /\bmultisig\w*|multi[- ]signature\b/gi, 4.5],
      ["nlocktime", /\bnlocktime|sequence number|timelock|time[- ]lock\b/gi, 4.5],
      ["smart contract", /\bsmart contract|template match\b/gi, 4.5],
      ["tx structure", /\btxin|txout|vin\.empty|vout\.empty|checktransaction|scriptpubkey|scriptsig\b/gi, 4],
      ["json-rpc", /\bjson-rpc\b|\braw transaction\b/gi, 2.5],
      ["contract", /\bdeposit|arbitrat\w*|bonded|contract\w*\b/gi, 2.5],
    ],
  ],
  [
    "governance",
    [
      ["set in stone", /\bset in stone|core design\b/gi, 4.5],
      ["compatibility", /\bbackward compatib\w*|hard ?fork|soft ?fork\b/gi, 4],
      ["upgrade", /\bupgrade\w*|cut[- ]?off block|phase(?:d)? in|obsolete\b/gi, 3.5],
      ["alert/safe mode", /\balert system|safe mode|alert to old\b/gi, 3.5],
      ["decentralized", /\bdecentraliz\w*|central authority|trusted third party|no central server\b/gi, 3],
      ["governance", /\bgovern\w*|consensus|dictator|authority|majority version\b/gi, 3],
      ["wikileaks", /\bwikileaks|hornet'?s nest|bring it on\b/gi, 4],
      ["regulation", /\blegal\b|\blaw\b|regulat\w*|tax\w*|government|money transfer\b/gi, 3.5],
      ["gentleman's agreement", /\bgentleman'?s agreement|community|fork a second version\b/gi, 3],
      ["press/media", /\bslashdot\w*|pc world|homepage|press\b/gi, 2.5],
      ["open source", /\bopen source|mit license|license\b/gi, 2],
    ],
  ],
]);

const SCORE_THRESHOLD = 2.0;

// Collapsing /\s{2,}|[^\S ]/g is mathematically identical to /\s+/g -> " " while
// skipping single ASCII spaces (which make up ~95% of prose whitespace).
const WS_COLLAPSE_RE = /\s{2,}|[^\S ]/g;
const NON_ASCII_RE = /[^\x00-\x7f]/;
const ASCII_UPPER_RE = /[A-Z]+/g;

// Exact ECMAScript non-Unicode /i equivalence for ASCII-only patterns:
// non-ASCII code units never fold to ASCII under non-Unicode /i.
function toAsciiLower(str) {
  return NON_ASCII_RE.test(str)
    ? str.replace(ASCII_UPPER_RE, (m) => m.toLowerCase())
    : str.toLowerCase();
}

function isJsWhitespaceCode(c) {
  return (
    c === 32 ||
    c === 9 ||
    c === 13 ||
    c === 11 ||
    c === 12 ||
    c === 160 ||
    c === 0xfeff ||
    (c >= 0x2000 && c <= 0x200a) ||
    c === 0x1680 ||
    c === 0x2028 ||
    c === 0x2029 ||
    c === 0x202f ||
    c === 0x205f ||
    c === 0x3000
  );
}

function stripQuoteLines(text) {
  const raw = String(text || "");
  if (raw.indexOf(">") === -1) {
    return raw.replace(WS_COLLAPSE_RE, " ").trim();
  }
  const len = raw.length;
  let pos = 0;
  let out = "";
  let hasQuote = false;
  while (pos <= len) {
    const nl = raw.indexOf("\n", pos);
    const end = nl === -1 ? len : nl;
    const lineEnd = end > pos && raw.charCodeAt(end - 1) === 13 ? end - 1 : end;
    let first = pos;
    while (first < lineEnd && isJsWhitespaceCode(raw.charCodeAt(first))) {
      first++;
    }
    if (first < lineEnd && raw.charCodeAt(first) === 62) {
      hasQuote = true;
    } else if (first < lineEnd) {
      if (out.length > 0) out += " ";
      out += raw.slice(pos, lineEnd);
    }
    if (nl === -1) break;
    pos = nl + 1;
  }
  if (!hasQuote) {
    return raw.replace(WS_COLLAPSE_RE, " ").trim();
  }
  const joined = out.replace(WS_COLLAPSE_RE, " ").trim();
  return joined || raw.replace(WS_COLLAPSE_RE, " ").trim();
}

function makeVerbatimSnippetFromNormalized(normalized, maxChars = 200) {
  if (normalized.length <= maxChars) return normalized;
  const sliced = normalized.slice(0, maxChars).replace(/\s+\S*$/, "").trim();
  return `${sliced || normalized.slice(0, maxChars).trim()}…`;
}

// Strict canonical HTTP(S) fast-path: ONLY matches already-canonical lowercase hostnames
// with alpha TLD, no port, no userinfo, no percent-encoding, no dot-segments, no quotes/spaces/controls.
// Every non-matching URL falls through to the full WHATWG URL + security validator below.
const CANONICAL_SAFE_HTTP_URL_RE =
  /^https?:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}\/[a-zA-Z0-9._~:/?#=&+-]*$/;
const DISALLOWED_URL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\\]/;
const DISALLOWED_CTRL_INVIS_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
const ZERO_PORT_AUTHORITY_RE = /^https?:\/\/(?:\[[^\]]+\]|[^/:?#]+):0(?:[/?#]|$)/i;
const ENCODED_CTRL_RE = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;
const SAFE_ARCHIVE_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const DISALLOWED_IDS = new Set(["__proto__", "constructor", "prototype"]);
const ISO_UTC_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const VALID_PLATFORMS = new Set(["bitcointalk", "p2pfoundation", "email"]);

function compareCodeUnits(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertSafeHttpUrl(url, id) {
  if (typeof url !== "string") {
    throw new Error(`Entry ${id} has non-string sourceUrl`);
  }
  if (
    CANONICAL_SAFE_HTTP_URL_RE.test(url) &&
    url.indexOf("/.") === -1 &&
    url.indexOf("xn--") === -1
  ) {
    return url;
  }
  if (DISALLOWED_URL_CHARS_RE.test(url)) {
    throw new Error(`Entry ${id} has unsafe chars in sourceUrl: ${id}`);
  }
  const trimmed = url.trim();
  if (!trimmed || ZERO_PORT_AUTHORITY_RE.test(trimmed) || ENCODED_CTRL_RE.test(trimmed)) {
    throw new Error(`Entry ${id} has unsafe sourceUrl authority/encoding`);
  }
  if (trimmed.includes("%")) {
    try {
      if (DISALLOWED_CTRL_INVIS_RE.test(decodeURIComponent(trimmed))) {
        throw new Error(`Entry ${id} has encoded invisible/control chars in sourceUrl`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("encoded invisible")) {
        throw err;
      }
    }
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Entry ${id} has invalid sourceUrl: ${url}`);
  }
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username ||
    parsed.password ||
    parsed.port === "0" ||
    !parsed.hostname
  ) {
    throw new Error(`Entry ${id} has unsafe sourceUrl protocol/auth/port: ${url}`);
  }
  return parsed.toString();
}

function generateContinuousMonths(startMonth, endMonth) {
  const [sy, sm] = startMonth.split("-").map(Number);
  const [ey, em] = endMonth.split("-").map(Number);
  const months = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    months.push(`${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return months;
}

const ARCHIVE_TAG_TOPIC_MAP = new Map([
  ["quantum", [0, "quantum"]],
  ["scaling", [1, "scaling"]],
  ["spv", [1, "spv"]],
  ["lost-coins", [3, "lost coins"]],
  ["banks", [3, "banks/trust"]],
]);

// --- Precompiled Trie-Factored Prefilter + Exact Pure-JS Multi-Branch Matcher ---
// Derived directly from TOPIC_RULES (single source of truth) so every mandatory
// literal trigger is a provably necessary condition (zero false negatives) and
// candidate rules are verified with exact ECMAScript leftmost-first match counts.

const IS_WORD_LUT = new Uint8Array(128);
for (let c = 48; c <= 57; c++) IS_WORD_LUT[c] = 1;
for (let c = 65; c <= 90; c++) IS_WORD_LUT[c] = 1;
for (let c = 97; c <= 122; c++) IS_WORD_LUT[c] = 1;
IS_WORD_LUT[95] = 1;

function splitTopLevelAlt(pattern) {
  const parts = [];
  let depth = 0;
  let inClass = false;
  let start = 0;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (inClass) {
      if (ch === "]") inClass = false;
      continue;
    }
    if (ch === "[") {
      inClass = true;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "|" && depth === 0) {
      parts.push(pattern.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(pattern.slice(start));
  return parts;
}

const GENERIC_LITERAL_PENALTY = new Set([
  "block",
  "time",
  "hard",
  "soft",
  "client",
  "new ",
  "sha",
  "signature",
  "zero",
  "value",
]);

function expandDisjointBranch(branch) {
  const out = [branch];
  const tryExpand = (needle, alts) => {
    for (let k = out.length - 1; k >= 0; k--) {
      if (out.length >= 6) return;
      const idx = out[k].indexOf(needle);
      if (idx !== -1 && out.length - 1 + alts.length <= 6) {
        const pre = out[k].slice(0, idx);
        const suf = out[k].slice(idx + needle.length);
        out.splice(k, 1, ...alts.map((a) => pre + a + suf));
        k += alts.length;
      }
    }
  };
  tryExpand("[- ]?", ["", "-", " "]);
  tryExpand("[- ]", ["-", " "]);
  tryExpand(" ?", ["", " "]);
  tryExpand("-?", ["", "-"]);
  tryExpand("'?", ["", "'"]);
  tryExpand("(?:the )?", ["", "the "]);
  tryExpand("(?:key|address)", ["key", "address"]);
  tryExpand("(?:cpu|network)", ["cpu", "network"]);
  tryExpand("(?:ing)? ", [" ", "ing "]);
  tryExpand("(?:d)? ", [" ", "d "]);
  return out;
}

function extractMandatoryLiteral(b) {
  const runs = [];
  let cur = "";
  let i = 0;
  const n = b.length;
  const flush = () => {
    if (cur.length > 0) {
      runs.push(cur.toLowerCase());
      cur = "";
    }
  };
  while (i < n) {
    const ch = b[i];
    if (ch === "\\") {
      const next = b[i + 1];
      if (next === "b" || next === "B") {
        i += 2;
        continue;
      }
      if (
        next === "w" ||
        next === "W" ||
        next === "d" ||
        next === "D" ||
        next === "s" ||
        next === "S"
      ) {
        flush();
        i += 2;
        while (i < n && (b[i] === "*" || b[i] === "+" || b[i] === "?")) i++;
        continue;
      }
      i += 2;
      if (i < n && (b[i] === "?" || b[i] === "*")) {
        flush();
        i++;
      } else {
        cur += next;
        if (i < n && b[i] === "+") {
          flush();
          i++;
        }
      }
      continue;
    }
    if (ch === "[") {
      flush();
      i++;
      while (i < n && b[i] !== "]") {
        if (b[i] === "\\") i++;
        i++;
      }
      i++;
      while (i < n && (b[i] === "*" || b[i] === "+" || b[i] === "?")) i++;
      continue;
    }
    if (ch === "(") {
      flush();
      let depth = 1;
      i++;
      while (i < n && depth > 0) {
        if (b[i] === "\\") {
          i += 2;
          continue;
        }
        if (b[i] === "(") depth++;
        else if (b[i] === ")") depth--;
        i++;
      }
      while (i < n && (b[i] === "*" || b[i] === "+" || b[i] === "?")) i++;
      continue;
    }
    if (ch === "^" || ch === "$" || ch === ".") {
      flush();
      i++;
      while (i < n && (b[i] === "*" || b[i] === "+" || b[i] === "?")) i++;
      continue;
    }
    const next = b[i + 1];
    if (next === "?" || next === "*") {
      flush();
      i += 2;
    } else if (next === "+") {
      cur += ch;
      flush();
      i += 2;
    } else {
      cur += ch;
      i++;
    }
  }
  flush();
  let best = runs[0] || "";
  let bestScore = -1e9;
  for (let r = 0; r < runs.length; r++) {
    const cand = runs[r];
    const sc = cand.length * 10 - (GENERIC_LITERAL_PENALTY.has(cand) ? 35 : 0) + r;
    if (sc > bestScore) {
      bestScore = sc;
      best = cand;
    }
  }
  return best;
}

function parseSimpleBranch(b) {
  let start = 0;
  let end = b.length;
  let leadWb = false;
  let trailWb = false;
  let trailW = false;
  if (b.startsWith("\\b")) {
    leadWb = true;
    start += 2;
  }
  if (end - start >= 2 && b.endsWith("\\b")) {
    trailWb = true;
    end -= 2;
  }
  if (end - start >= 3 && b.slice(end - 3, end) === "\\w*") {
    trailW = true;
    end -= 3;
  }
  let lit = "";
  for (let i = start; i < end; i++) {
    const ch = b[i];
    if (ch === "\\") {
      if (i + 1 < end && b[i + 1] === ".") {
        lit += ".";
        i++;
        continue;
      }
      return null;
    }
    if (
      ch === "[" ||
      ch === "(" ||
      ch === ")" ||
      ch === "?" ||
      ch === "*" ||
      ch === "+" ||
      ch === "^" ||
      ch === "$" ||
      ch === "."
    ) {
      return null;
    }
    lit += ch;
  }
  if (!lit) return null;
  lit = lit.toLowerCase();
  const c0 = lit.charCodeAt(0);
  const cLast = lit.charCodeAt(lit.length - 1);
  if (leadWb && !(c0 < 128 && IS_WORD_LUT[c0] === 1)) return null;
  if (trailWb && !(cLast < 128 && IS_WORD_LUT[cLast] === 1)) return null;
  return { leadWb, lit, len: lit.length, trailW, trailWb };
}

function findNextSimpleMatch(br, lower, fromPos) {
  const { leadWb, lit, len, trailW, trailWb } = br;
  const n = lower.length;
  let pos = fromPos;
  while (pos <= n - len) {
    const idx = lower.indexOf(lit, pos);
    if (idx === -1) return -1;
    if (leadWb && idx > 0) {
      const pc = lower.charCodeAt(idx - 1);
      if (pc < 128 && IS_WORD_LUT[pc] === 1) {
        pos = idx + 1;
        continue;
      }
    }
    let end = idx + len;
    if (trailW) {
      while (end < n) {
        const ec = lower.charCodeAt(end);
        if (ec >= 128 || IS_WORD_LUT[ec] === 0) break;
        end++;
      }
    } else if (trailWb && end < n) {
      const ec = lower.charCodeAt(end);
      if (ec < 128 && IS_WORD_LUT[ec] === 1) {
        pos = idx + 1;
        continue;
      }
    }
    return idx;
  }
  return -1;
}

function matchEndAt(br, lower, idx) {
  let end = idx + br.len;
  if (br.trailW) {
    const n = lower.length;
    while (end < n) {
      const ec = lower.charCodeAt(end);
      if (ec >= 128 || IS_WORD_LUT[ec] === 0) break;
      end++;
    }
  }
  return end;
}

function countSimpleBranchUpTo3(br, lower) {
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = findNextSimpleMatch(br, lower, pos);
    if (idx === -1) return count;
    count++;
    if (count === 3) return 3;
    pos = matchEndAt(br, lower, idx);
  }
}

const activeBranchesBuf = new Array(16);
const activePosBuf = new Int32Array(16);

function countMultiSimpleBranchesUpTo3(branches, lower) {
  let activeLen = 0;
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const idx = findNextSimpleMatch(br, lower, 0);
    if (idx !== -1) {
      activeBranchesBuf[activeLen] = br;
      activePosBuf[activeLen] = idx;
      activeLen++;
    }
  }
  if (activeLen === 0) return 0;
  if (activeLen === 1) {
    const br = activeBranchesBuf[0];
    let count = 1;
    let pos = matchEndAt(br, lower, activePosBuf[0]);
    while (count < 3) {
      const idx = findNextSimpleMatch(br, lower, pos);
      if (idx === -1) break;
      count++;
      pos = matchEndAt(br, lower, idx);
    }
    return count;
  }
  let count = 0;
  while (count < 3) {
    let bestSlot = -1;
    let bestIdx = 0x7fffffff;
    for (let i = 0; i < activeLen; i++) {
      const p = activePosBuf[i];
      if (p !== -1 && p < bestIdx) {
        bestIdx = p;
        bestSlot = i;
      }
    }
    if (bestSlot === -1) break;
    count++;
    if (count === 3) return 3;
    const nextPos = matchEndAt(activeBranchesBuf[bestSlot], lower, bestIdx);
    for (let i = 0; i < activeLen; i++) {
      const p = activePosBuf[i];
      if (p !== -1 && p < nextPos) {
        activePosBuf[i] = findNextSimpleMatch(activeBranchesBuf[i], lower, nextPos);
      }
    }
  }
  return count;
}

function escapeRegexChar(ch) {
  return ch === "." ||
    ch === "*" ||
    ch === "+" ||
    ch === "?" ||
    ch === "^" ||
    ch === "$" ||
    ch === "{" ||
    ch === "}" ||
    ch === "(" ||
    ch === ")" ||
    ch === "|" ||
    ch === "[" ||
    ch === "]" ||
    ch === "\\"
    ? "\\" + ch
    : ch;
}

function buildTrieRegexSource(lits) {
  const sorted = lits.slice().sort();
  function emitRange(lo, hi, depth) {
    const first = sorted[lo];
    const last = sorted[hi - 1];
    let commonEnd = depth;
    const minLen = first.length < last.length ? first.length : last.length;
    while (
      commonEnd < minLen &&
      first.charCodeAt(commonEnd) === last.charCodeAt(commonEnd)
    ) {
      commonEnd++;
    }
    let prefix = "";
    for (let i = depth; i < commonEnd; i++) prefix += escapeRegexChar(first[i]);
    if (hi - lo === 1) return prefix;

    let hasEmpty = false;
    let cur = lo;
    if (first.length === commonEnd) {
      hasEmpty = true;
      cur++;
    }

    const parts = [];
    while (cur < hi) {
      const ch = sorted[cur].charCodeAt(commonEnd);
      let next = cur + 1;
      while (next < hi && sorted[next].charCodeAt(commonEnd) === ch) next++;
      parts.push(emitRange(cur, next, commonEnd));
      cur = next;
    }

    // Emit longer branches before empty termination so longest prefix at m.index wins.
    if (hasEmpty) {
      if (parts.length === 1) return prefix + "(?:" + parts[0] + ")?";
      parts.push("");
    }
    return prefix + (parts.length === 1 ? parts[0] : "(?:" + parts.join("|") + ")");
  }
  return emitRange(0, sorted.length, 0);
}

function buildClassifier() {
  const rules = [];
  const litMaskMap = new Map();
  let extraPattern = "";
  let extraM0 = 0;
  let extraM1 = 0;
  let extraM2 = 0;

  for (let ti = 0; ti < CORE_TOPICS.length; ti++) {
    const topic = CORE_TOPICS[ti];
    for (const [label, regex, weight] of TOPIC_RULES.get(topic)) {
      const rawBranches = splitTopLevelAlt(regex.source);
      const expandedBranches = [];
      for (let bi = 0; bi < rawBranches.length; bi++) {
        const ex = expandDisjointBranch(rawBranches[bi]);
        for (let k = 0; k < ex.length; k++) expandedBranches.push(ex[k]);
      }
      const rid = rules.length;
      if (rid >= 96) {
        throw new Error(
          `TOPIC_RULES exceeds 96-rule 3-word prefilter bitmask limit (got rule #${rid + 1}: ${label})`
        );
      }
      const word = rid >>> 5;
      const bit = 1 << (rid & 31);
      const parsedSimple = [];
      let allSimple = expandedBranches.length <= activeBranchesBuf.length;
      for (let bi = 0; bi < expandedBranches.length; bi++) {
        const eb = expandedBranches[bi];
        if (eb === "1\\s*mb\\b") {
          extraPattern = "1\\s*mb";
          if (word === 0) extraM0 |= bit;
          else if (word === 1) extraM1 |= bit;
          else extraM2 |= bit;
          allSimple = false;
          continue;
        }
        const lit = extractMandatoryLiteral(eb);
        if (lit) {
          let entry = litMaskMap.get(lit);
          if (entry === undefined) {
            entry = { m0: 0, m1: 0, m2: 0 };
            litMaskMap.set(lit, entry);
          }
          if (word === 0) entry.m0 |= bit;
          else if (word === 1) entry.m1 |= bit;
          else entry.m2 |= bit;
        }
        if (allSimple) {
          const p = parseSimpleBranch(eb);
          if (p === null) allSimple = false;
          else parsedSimple.push(p);
        }
      }
      rules.push({
        id: rid,
        topicIdx: ti,
        label,
        source: regex.source,
        weight,
        simpleBranches: allSimple ? parsedSimple : null,
        csRegex: null,
      });
    }
  }

  // Propagate prefix rule masks into longer literals starting with them so
  // longest-prefix matching at m.index never misses a shorter prefix rule.
  const allLits = Array.from(litMaskMap.keys());
  for (let i = 0; i < allLits.length; i++) {
    const lit = allLits[i];
    const mask = litMaskMap.get(lit);
    for (let k = 2; k < lit.length; k++) {
      const pre = litMaskMap.get(lit.slice(0, k));
      if (pre !== undefined) {
        mask.m0 |= pre.m0;
        mask.m1 |= pre.m1;
        mask.m2 |= pre.m2;
      }
    }
  }

  const trieSrc = buildTrieRegexSource(allLits);
  const prefilterRe = new RegExp(
    extraPattern ? trieSrc + "|" + extraPattern : trieSrc,
    "g"
  );
  return { rules, litMaskMap, prefilterRe, extraM0, extraM1, extraM2 };
}

const CLASSIFIER = buildClassifier();

const scanMasksOut = new Int32Array(3);
function scanPrefilter(lower) {
  const { prefilterRe, litMaskMap, extraM0, extraM1, extraM2 } = CLASSIFIER;
  prefilterRe.lastIndex = 0;
  let m0 = 0;
  let m1 = 0;
  let m2 = 0;
  let m;
  while ((m = prefilterRe.exec(lower)) !== null) {
    const hit = litMaskMap.get(m[0]);
    if (hit !== undefined) {
      m0 |= hit.m0;
      m1 |= hit.m1;
      m2 |= hit.m2;
    } else {
      m0 |= extraM0;
      m1 |= extraM1;
      m2 |= extraM2;
    }
    // Rewind to m.index + 1 so overlapping triggers at any later start index are never skipped.
    prefilterRe.lastIndex = m.index + 1;
  }
  scanMasksOut[0] = m0;
  scanMasksOut[1] = m1;
  scanMasksOut[2] = m2;
}

function countRuleMatchesUpTo3(rule, lower) {
  const sbs = rule.simpleBranches;
  if (sbs !== null) {
    return sbs.length === 1
      ? countSimpleBranchUpTo3(sbs[0], lower)
      : countMultiSimpleBranchesUpTo3(sbs, lower);
  }
  let re = rule.csRegex;
  if (re === null) {
    re = new RegExp(rule.source, "g");
    rule.csRegex = re;
  }
  re.lastIndex = 0;
  let count = 0;
  let m;
  while ((m = re.exec(lower)) !== null) {
    if (++count === 3) break;
    if (m[0].length === 0) re.lastIndex += 1;
  }
  return count;
}

const topicScoresBuf = new Float64Array(CORE_TOPICS.length);
const termNamesBuf = new Array(80);
const termWeightsBuf = new Float64Array(80);
let termCount = 0;

function recordTermScore(label, weight) {
  for (let i = 0; i < termCount; i++) {
    if (termNamesBuf[i] === label) {
      if (weight > termWeightsBuf[i]) termWeightsBuf[i] = weight;
      return;
    }
  }
  termNamesBuf[termCount] = label;
  termWeightsBuf[termCount] = weight;
  termCount++;
}

function evalRuleMask(mask, baseId, lower) {
  const rules = CLASSIFIER.rules;
  while (mask !== 0) {
    const lsb = mask & -mask;
    const rule = rules[baseId + (31 - Math.clz32(lsb))];
    const hits = countRuleMatchesUpTo3(rule, lower);
    if (hits > 0) {
      topicScoresBuf[rule.topicIdx] += hits * rule.weight;
      recordTermScore(rule.label, rule.weight);
    }
    mask ^= lsb;
  }
}

function classifyEntry(entry, ownBody) {
  const lower = toAsciiLower(`${entry.threadTitle || ""}\n${ownBody}`);
  scanPrefilter(lower);
  const m0 = scanMasksOut[0];
  const m1 = scanMasksOut[1];
  const m2 = scanMasksOut[2];

  topicScoresBuf.fill(0);
  termCount = 0;
  if (m0 !== 0) evalRuleMask(m0, 0, lower);
  if (m1 !== 0) evalRuleMask(m1, 32, lower);
  if (m2 !== 0) evalRuleMask(m2, 64, lower);

  const entryTags = entry.tags;
  if (Array.isArray(entryTags) && entryTags.length > 0) {
    for (let t = 0; t < entryTags.length; t++) {
      const mapped = ARCHIVE_TAG_TOPIC_MAP.get(entryTags[t]);
      if (mapped !== undefined) {
        topicScoresBuf[mapped[0]] += 3.5;
        recordTermScore(mapped[1], 3.5);
      }
    }
  }

  const topics = [];
  let primaryTopic = "general";
  let primaryScore = 0;
  for (let ti = 0; ti < CORE_TOPICS.length; ti++) {
    const score = topicScoresBuf[ti];
    if (score >= SCORE_THRESHOLD) {
      const topic = CORE_TOPICS[ti];
      topics.push(topic);
      if (score > primaryScore) {
        primaryScore = score;
        primaryTopic = topic;
      }
    }
  }
  if (topics.length === 0) {
    topics.push("general");
  }

  let matchedTerms;
  if (termCount === 0) {
    matchedTerms = [];
  } else if (termCount === 1) {
    matchedTerms = [termNamesBuf[0]];
  } else {
    const take = termCount < 4 ? termCount : 4;
    matchedTerms = new Array(take);
    for (let k = 0; k < take; k++) {
      let best = k;
      let bestW = termWeightsBuf[k];
      let bestN = termNamesBuf[k];
      for (let j = k + 1; j < termCount; j++) {
        const w = termWeightsBuf[j];
        const nm = termNamesBuf[j];
        if (w > bestW || (w === bestW && nm < bestN)) {
          best = j;
          bestW = w;
          bestN = nm;
        }
      }
      if (best !== k) {
        termWeightsBuf[best] = termWeightsBuf[k];
        termNamesBuf[best] = termNamesBuf[k];
        termWeightsBuf[k] = bestW;
        termNamesBuf[k] = bestN;
      }
      matchedTerms[k] = bestN;
    }
  }

  return { topics, primaryTopic, matchedTerms };
}

function validateSatoshiItem(item, seenIds) {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw new Error("Invalid Satoshi item object in archive");
  }
  if (
    typeof item.id !== "string" ||
    DISALLOWED_IDS.has(item.id) ||
    !SAFE_ARCHIVE_ID_RE.test(item.id)
  ) {
    throw new Error(`Invalid Satoshi item id: ${String(item.id)}`);
  }
  if (seenIds.has(item.id)) {
    throw new Error(`Duplicate Satoshi item id: ${item.id}`);
  }
  seenIds.add(item.id);
  if (typeof item.timestampUtc !== "string" || !ISO_UTC_TS_RE.test(item.timestampUtc)) {
    throw new Error(`Entry ${item.id} has invalid timestampUtc: ${String(item.timestampUtc)}`);
  }
  if (typeof item.timestampBeijing !== "string" || !item.timestampBeijing) {
    throw new Error(`Entry ${item.id} has invalid timestampBeijing`);
  }
  if (!VALID_PLATFORMS.has(item.sourcePlatform)) {
    throw new Error(`Entry ${item.id} has invalid sourcePlatform: ${String(item.sourcePlatform)}`);
  }
  if (typeof item.threadTitle !== "string" || typeof item.text !== "string") {
    throw new Error(`Entry ${item.id} has invalid threadTitle or text`);
  }
  if (typeof item.disputedOutlier !== "boolean") {
    throw new Error(`Entry ${item.id} has non-boolean disputedOutlier`);
  }
  const month = item.timestampUtc.slice(0, 7);
  const inVerifiedWindow = month >= "2008-10" && month <= "2010-12";
  if (!item.disputedOutlier && !inVerifiedWindow) {
    throw new Error(`Entry ${item.id} (${month}) is outside 2008-10..2010-12 without disputedOutlier=true`);
  }
}

function makeEmptyTopicCounts() {
  return {
    "consensus-pow": 0,
    "scaling-spv": 0,
    privacy: 0,
    "monetary-policy": 0,
    scripting: 0,
    governance: 0,
    general: 0,
  };
}

function buildAtlas(dataset) {
  if (!dataset || !Array.isArray(dataset.items)) {
    throw new Error("Invalid satoshi-archive.json schema");
  }

  const seenIds = new Set();
  const satoshiItems = [];
  let alreadySorted = true;
  let prevItem = null;
  for (let i = 0; i < dataset.items.length; i++) {
    const item = dataset.items[i];
    if (item && item.isSatoshi === true) {
      validateSatoshiItem(item, seenIds);
      if (
        alreadySorted &&
        prevItem !== null &&
        (prevItem.timestampUtc > item.timestampUtc ||
          (prevItem.timestampUtc === item.timestampUtc && prevItem.id > item.id))
      ) {
        alreadySorted = false;
      }
      prevItem = item;
      satoshiItems.push(item);
    }
  }

  if (!alreadySorted) {
    satoshiItems.sort((a, b) =>
      a.timestampUtc < b.timestampUtc
        ? -1
        : a.timestampUtc > b.timestampUtc
          ? 1
          : compareCodeUnits(a.id, b.id)
    );
  }

  const primaryCounts = makeEmptyTopicCounts();
  const topicCounts = makeEmptyTopicCounts();
  const verifiedTopicCounts = makeEmptyTopicCounts();
  const sourceBreakdown = { bitcointalk: 0, p2pfoundation: 0, email: 0 };

  const monthBuckets = new Map();
  const ensureMonth = (month, disputed) => {
    const key = `${month}:${disputed ? "1" : "0"}`;
    let bucket = monthBuckets.get(key);
    if (!bucket) {
      bucket = {
        month,
        disputed,
        total: 0,
        counts: makeEmptyTopicCounts(),
      };
      monthBuckets.set(key, bucket);
    }
    return bucket;
  };

  for (const m of generateContinuousMonths("2008-10", "2010-12")) {
    ensureMonth(m, false);
  }

  const entries = new Array(satoshiItems.length);
  let verifiedCount = 0;
  let firstVerifiedTs = "";
  let lastVerifiedTs = "";

  for (let i = 0; i < satoshiItems.length; i++) {
    const item = satoshiItems[i];
    const sourceUrl = assertSafeHttpUrl(item.sourceUrl, item.id);
    const ownBody = stripQuoteLines(item.text);
    const { topics, primaryTopic, matchedTerms } = classifyEntry(item, ownBody);
    const month = item.timestampUtc.slice(0, 7);
    const disputedOutlier = item.disputedOutlier;

    primaryCounts[primaryTopic] += 1;
    for (let j = 0; j < topics.length; j++) {
      const topic = topics[j];
      topicCounts[topic] += 1;
      if (!disputedOutlier) {
        verifiedTopicCounts[topic] += 1;
      }
    }

    if (!disputedOutlier) {
      if (verifiedCount === 0) firstVerifiedTs = item.timestampUtc;
      lastVerifiedTs = item.timestampUtc;
      verifiedCount += 1;
    }

    if (
      item.sourcePlatform === "bitcointalk" ||
      item.sourcePlatform === "p2pfoundation" ||
      item.sourcePlatform === "email"
    ) {
      sourceBreakdown[item.sourcePlatform] += 1;
    }

    const bucket = ensureMonth(month, disputedOutlier);
    bucket.total += 1;
    for (let j = 0; j < topics.length; j++) {
      bucket.counts[topics[j]] += 1;
    }

    entries[i] = {
      id: item.id,
      timestampUtc: item.timestampUtc,
      timestampBeijing: item.timestampBeijing,
      month,
      bitcoinDay: item.bitcoinDay,
      sourcePlatform: item.sourcePlatform,
      threadTitle: item.threadTitle,
      snippet: makeVerbatimSnippetFromNormalized(ownBody, 200),
      topics,
      primaryTopic,
      matchedTerms,
      disputedOutlier,
      featured: Boolean(item.featured),
      hasStaticOg: Boolean(item.hasStaticOg),
      sourceUrl,
    };
  }

  const timeline = Array.from(monthBuckets.values()).sort((a, b) =>
    a.month < b.month
      ? -1
      : a.month > b.month
        ? 1
        : Number(a.disputed) - Number(b.disputed)
  );

  const disputedCount = entries.length - verifiedCount;

  return {
    version: 1,
    indexer: "scripts/build-topic-atlas.mjs",
    coreTopics: CORE_TOPICS,
    allTopics: ALL_TOPICS,
    stats: {
      totalSatoshi: entries.length,
      verifiedSatoshi2008To2010: verifiedCount,
      disputedOutlierCount: disputedCount,
      coreClassifiedCount: entries.length - primaryCounts.general,
      generalCount: primaryCounts.general,
      dateRangeVerified: {
        start: firstVerifiedTs,
        end: lastVerifiedTs,
      },
      sourceBreakdown,
      primaryCounts,
      topicCounts,
      verifiedTopicCounts,
    },
    timeline,
    entries,
  };
}

function main() {
  const dataset = JSON.parse(fs.readFileSync(INPUT_PATH, "utf8"));
  const atlas = buildAtlas(dataset);
  const json = `${JSON.stringify(atlas, null, 2)}\n`;

  if (CHECK_MODE) {
    let existing;
    try {
      existing = fs.readFileSync(OUTPUT_PATH, "utf8");
    } catch (err) {
      if (err && err.code === "ENOENT") {
        console.error(`[build-topic-atlas] Missing ${OUTPUT_PATH}`);
        process.exit(1);
      }
      throw err;
    }
    if (existing !== json) {
      console.error(
        `[build-topic-atlas] Output drift detected in ${OUTPUT_PATH}. Re-run node scripts/build-topic-atlas.mjs`
      );
      process.exit(1);
    }
    console.log(
      `[build-topic-atlas] OK (${atlas.stats.totalSatoshi} entries deterministic match, ${Buffer.byteLength(json)} bytes).`
    );
    return;
  }

  fs.writeFileSync(OUTPUT_PATH, json, "utf8");
  console.log(
    `[build-topic-atlas] Wrote ${OUTPUT_PATH} (${atlas.stats.totalSatoshi} entries: ${atlas.stats.verifiedSatoshi2008To2010} verified + ${atlas.stats.disputedOutlierCount} outlier, ${Buffer.byteLength(json)} bytes).`
  );
  console.log("[build-topic-atlas] topicCounts:", atlas.stats.topicCounts);
  console.log("[build-topic-atlas] primaryCounts:", atlas.stats.primaryCounts);
}

main();
