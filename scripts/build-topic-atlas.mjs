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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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

function stripQuoteLines(text) {
  const lines = String(text || "").split(/\r?\n/);
  const own = [];
  for (const line of lines) {
    if (!line.trim().startsWith(">")) {
      own.push(line);
    }
  }
  const joined = own.join(" ").replace(/\s+/g, " ").trim();
  return joined || String(text || "").replace(/\s+/g, " ").trim();
}

function makeVerbatimSnippet(text, maxChars = 200) {
  const normalized = stripQuoteLines(text);
  if (normalized.length <= maxChars) return normalized;
  const sliced = normalized.slice(0, maxChars).replace(/\s+\S*$/, "").trim();
  return `${sliced || normalized.slice(0, maxChars).trim()}…`;
}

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
  ["quantum", ["consensus-pow", "quantum"]],
  ["scaling", ["scaling-spv", "scaling"]],
  ["spv", ["scaling-spv", "spv"]],
  ["lost-coins", ["monetary-policy", "lost coins"]],
  ["banks", ["monetary-policy", "banks/trust"]],
]);

function classifyEntry(entry) {
  const ownBody = stripQuoteLines(entry.text);
  const haystack = `${entry.threadTitle || ""}\n${ownBody}`;
  const entryTags = Array.isArray(entry.tags) ? entry.tags : [];

  const matchedTopics = [];
  const termScores = new Map();
  let primaryTopic = "general";
  let primaryScore = 0;

  for (const topic of CORE_TOPICS) {
    const rules = TOPIC_RULES.get(topic) || [];
    let score = 0;
    for (const [label, regex, weight] of rules) {
      regex.lastIndex = 0;
      const matches = haystack.match(regex);
      if (matches && matches.length > 0) {
        score += Math.min(matches.length, 3) * weight;
        const prev = termScores.get(label) || 0;
        if (weight > prev) {
          termScores.set(label, weight);
        }
      }
    }
    for (const tag of entryTags) {
      const mapped = ARCHIVE_TAG_TOPIC_MAP.get(tag);
      if (mapped && mapped[0] === topic) {
        score += 3.5;
        const prev = termScores.get(mapped[1]) || 0;
        if (3.5 > prev) {
          termScores.set(mapped[1], 3.5);
        }
      }
    }
    if (score >= SCORE_THRESHOLD) {
      matchedTopics.push({ topic, score });
      if (score > primaryScore) {
        primaryScore = score;
        primaryTopic = topic;
      }
    }
  }

  const topics =
    matchedTopics.length > 0
      ? matchedTopics.map((m) => m.topic)
      : ["general"];

  const matchedTerms = Array.from(termScores.entries())
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : compareCodeUnits(a[0], b[0])))
    .slice(0, 4)
    .map(([term]) => term);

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

function buildAtlas(dataset) {
  if (!dataset || !Array.isArray(dataset.items)) {
    throw new Error("Invalid satoshi-archive.json schema");
  }

  const seenIds = new Set();
  const rawSatoshiItems = dataset.items.filter((item) => item && item.isSatoshi === true);
  for (const item of rawSatoshiItems) {
    validateSatoshiItem(item, seenIds);
  }

  const satoshiItems = rawSatoshiItems
    .slice()
    .sort((a, b) =>
      a.timestampUtc < b.timestampUtc
        ? -1
        : a.timestampUtc > b.timestampUtc
          ? 1
          : compareCodeUnits(a.id, b.id)
    );

  const primaryCounts = Object.fromEntries(ALL_TOPICS.map((t) => [t, 0]));
  const topicCounts = Object.fromEntries(ALL_TOPICS.map((t) => [t, 0]));
  const verifiedTopicCounts = Object.fromEntries(ALL_TOPICS.map((t) => [t, 0]));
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
        counts: Object.fromEntries(ALL_TOPICS.map((t) => [t, 0])),
      };
      monthBuckets.set(key, bucket);
    }
    return bucket;
  };

  for (const m of generateContinuousMonths("2008-10", "2010-12")) {
    ensureMonth(m, false);
  }

  const entries = satoshiItems.map((item) => {
    const sourceUrl = assertSafeHttpUrl(item.sourceUrl, item.id);
    const { topics, primaryTopic, matchedTerms } = classifyEntry(item);
    const month = item.timestampUtc.slice(0, 7);
    const disputedOutlier = item.disputedOutlier;

    primaryCounts[primaryTopic] += 1;
    for (const topic of topics) {
      topicCounts[topic] += 1;
      if (!disputedOutlier) {
        verifiedTopicCounts[topic] += 1;
      }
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
    for (const topic of topics) {
      bucket.counts[topic] += 1;
    }

    return {
      id: item.id,
      timestampUtc: item.timestampUtc,
      timestampBeijing: item.timestampBeijing,
      month,
      bitcoinDay: item.bitcoinDay,
      sourcePlatform: item.sourcePlatform,
      threadTitle: item.threadTitle,
      snippet: makeVerbatimSnippet(item.text, 200),
      topics,
      primaryTopic,
      matchedTerms,
      disputedOutlier,
      featured: Boolean(item.featured),
      hasStaticOg: Boolean(item.hasStaticOg),
      sourceUrl,
    };
  });

  const timeline = Array.from(monthBuckets.values()).sort((a, b) =>
    a.month < b.month
      ? -1
      : a.month > b.month
        ? 1
        : Number(a.disputed) - Number(b.disputed)
  );

  const verifiedEntries = entries.filter((e) => !e.disputedOutlier);
  const disputedCount = entries.length - verifiedEntries.length;

  return {
    version: 1,
    indexer: "scripts/build-topic-atlas.mjs",
    coreTopics: CORE_TOPICS,
    allTopics: ALL_TOPICS,
    stats: {
      totalSatoshi: entries.length,
      verifiedSatoshi2008To2010: verifiedEntries.length,
      disputedOutlierCount: disputedCount,
      coreClassifiedCount: entries.filter((e) => e.primaryTopic !== "general")
        .length,
      generalCount: primaryCounts.general,
      dateRangeVerified: {
        start: verifiedEntries[0]?.timestampUtc ?? "",
        end: verifiedEntries[verifiedEntries.length - 1]?.timestampUtc ?? "",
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
    if (!fs.existsSync(OUTPUT_PATH)) {
      console.error(`[build-topic-atlas] Missing ${OUTPUT_PATH}`);
      process.exit(1);
    }
    const existing = fs.readFileSync(OUTPUT_PATH, "utf8");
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
