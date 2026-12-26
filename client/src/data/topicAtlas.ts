import type { ArchiveSourcePlatform } from "@/data/satoshiArchive";

export type AtlasCoreTopicId =
  | "consensus-pow"
  | "scaling-spv"
  | "privacy"
  | "monetary-policy"
  | "scripting"
  | "governance";

export type AtlasTopicId = AtlasCoreTopicId | "general";

export type AtlasSortMode = "featured" | "oldest" | "newest";

export interface AtlasEntry {
  id: string;
  timestampUtc: string;
  timestampBeijing: string;
  month: string;
  bitcoinDay: number;
  sourcePlatform: ArchiveSourcePlatform;
  threadTitle: string;
  snippet: string;
  topics: AtlasTopicId[];
  primaryTopic: AtlasTopicId;
  matchedTerms: string[];
  disputedOutlier: boolean;
  featured: boolean;
  hasStaticOg: boolean;
  sourceUrl: string;
}

export interface AtlasTimelineBucket {
  month: string;
  disputed: boolean;
  total: number;
  counts: Record<AtlasTopicId, number>;
}

export interface AtlasDataset {
  version: number;
  indexer: string;
  coreTopics: AtlasCoreTopicId[];
  allTopics: AtlasTopicId[];
  stats: {
    totalSatoshi: number;
    verifiedSatoshi2008To2010: number;
    disputedOutlierCount: number;
    coreClassifiedCount: number;
    generalCount: number;
    dateRangeVerified: { start: string; end: string };
    sourceBreakdown: Record<ArchiveSourcePlatform, number>;
    primaryCounts: Record<AtlasTopicId, number>;
    topicCounts: Record<AtlasTopicId, number>;
    verifiedTopicCounts: Record<AtlasTopicId, number>;
  };
  timeline: AtlasTimelineBucket[];
  entries: AtlasEntry[];
}

export interface AtlasTopicMeta {
  id: AtlasTopicId;
  label: { zh: string; en: string };
  shortLabel: { zh: string; en: string };
  description: { zh: string; en: string };
  accentHex: string;
  badgeClass: string;
}

export const ATLAS_DATA_URL = "/data/satoshi-topic-atlas.json";

export const ATLAS_CORE_TOPICS: readonly AtlasCoreTopicId[] = [
  "consensus-pow",
  "scaling-spv",
  "privacy",
  "monetary-policy",
  "scripting",
  "governance",
] as const;

export const ATLAS_TOPIC_META: Record<AtlasTopicId, AtlasTopicMeta> = {
  "consensus-pow": {
    id: "consensus-pow",
    label: { zh: "共识与工作量证明", en: "Consensus & PoW" },
    shortLabel: { zh: "共识 / PoW", en: "Consensus" },
    description: {
      zh: "最长链、难度调整、双花防范、SHA-256、量子风险与算力博弈",
      en: "Longest chain, difficulty adjustment, double-spend defense, SHA-256, and PoW security",
    },
    accentHex: "#F7931A",
    badgeClass:
      "border-[#F7931A]/40 bg-[#F7931A]/12 text-[#F9BA56]",
  },
  "scaling-spv": {
    id: "scaling-spv",
    label: { zh: "扩容与轻节点验证", en: "Scaling & SPV" },
    shortLabel: { zh: "扩容 / SPV", en: "Scaling" },
    description: {
      zh: "区块容量、带宽与磁盘剪枝、SPV 默克尔验证、零确认与 DoS 防护",
      en: "Block size limits, pruning, bandwidth, SPV light clients, zero-conf, and DoS limits",
    },
    accentHex: "#38BDF8",
    badgeClass:
      "border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#7DD3FC]",
  },
  privacy: {
    id: "privacy",
    label: { zh: "隐私与匿名模型", en: "Privacy" },
    shortLabel: { zh: "隐私模型", en: "Privacy" },
    description: {
      zh: "伪匿名边界、一次一密新地址、链上溯源与钱包/IP 防护",
      en: "Pseudonymity boundaries, fresh keypairs, lineage tracing, and wallet/network privacy",
    },
    accentHex: "#A78BFA",
    badgeClass:
      "border-[#A78BFA]/40 bg-[#A78BFA]/12 text-[#C4B5FD]",
  },
  "monetary-policy": {
    id: "monetary-policy",
    label: { zh: "货币政策与发行曲线", en: "Monetary Policy" },
    shortLabel: { zh: "货币政策", en: "Monetary" },
    description: {
      zh: "2100 万上限、四年减半、丢币通缩、内在价值、电费非锚定与手续费",
      en: "21M supply cap, 4-year halvings, lost coins, fees, scarcity, and energy myths",
    },
    accentHex: "#34D399",
    badgeClass:
      "border-[#34D399]/40 bg-[#34D399]/12 text-[#6EE7B7]",
  },
  scripting: {
    id: "scripting",
    label: { zh: "脚本与交易谓词", en: "Scripting" },
    shortLabel: { zh: "脚本谓词", en: "Scripting" },
    description: {
      zh: "谓词脚本、操作码、担保托管、多重签名、时间锁与 JSON-RPC 接口",
      en: "Transaction predicates, opcodes, escrow, multisig, nLockTime, and JSON-RPC",
    },
    accentHex: "#FBBF24",
    badgeClass:
      "border-[#FBBF24]/40 bg-[#FBBF24]/12 text-[#FDE68A]",
  },
  governance: {
    id: "governance",
    label: { zh: "治理与协议升级", en: "Governance" },
    shortLabel: { zh: "治理升级", en: "Governance" },
    description: {
      zh: "核心设计定型、分阶段升级、告警系统、去中心化边界与外部监管",
      en: "Set-in-stone design, phased upgrades, alerts, decentralization, and WikiLeaks risk",
    },
    accentHex: "#FB7185",
    badgeClass:
      "border-[#FB7185]/40 bg-[#FB7185]/12 text-[#FDA4AF]",
  },
  general: {
    id: "general",
    label: { zh: "工程发布与日常运维", en: "Engineering & Releases" },
    shortLabel: { zh: "工程运维", en: "Engineering" },
    description: {
      zh: "未命中六大协议主题的客户端构建、Bug 修复、图标翻译与版本发布记录",
      en: "Client builds, bug fixes, UI/logos, translations, and release notes outside core topics",
    },
    accentHex: "#94A3B8",
    badgeClass:
      "border-[#475569]/60 bg-[#1E2736] text-[#CBD5E1]",
  },
};

const SAFE_ATLAS_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const DISALLOWED_ATLAS_IDS = new Set(["__proto__", "constructor", "prototype"]);
const DISALLOWED_URL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\\]/;
const DISALLOWED_CTRL_INVIS_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
const DISALLOWED_CTRL_INVIS_GLOBAL_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
const ZERO_PORT_AUTHORITY_RE = /^https?:\/\/(?:\[[^\]]+\]|[^/:?#]+):0(?:[/?#]|$)/i;
const ENCODED_CTRL_RE = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;
const WHITESPACE_TEST_RE = /\s/;
const WHITESPACE_SPLIT_RE = /\s+/;

const TOPIC_TO_INDEX = new Map<string, number>([
  ["consensus-pow", 0],
  ["scaling-spv", 1],
  ["privacy", 2],
  ["monetary-policy", 3],
  ["scripting", 4],
  ["governance", 5],
  ["general", 6],
]);

function platformToCode(platform: string): number {
  if (platform === "bitcointalk") return 0;
  if (platform === "p2pfoundation") return 1;
  if (platform === "email") return 2;
  return -1;
}

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareOldestEntries(a: AtlasEntry, b: AtlasEntry): number {
  return a.timestampUtc < b.timestampUtc
    ? -1
    : a.timestampUtc > b.timestampUtc
      ? 1
      : compareCodeUnits(a.id, b.id);
}

// 32-bit exact presence bitmask for lowercase ASCII a-z (bits 0..25) and digits 0-5 (bits 26..31).
function computeCharMask(text: string): number {
  let mask = 0;
  for (let i = 0, n = text.length; i < n; i++) {
    const c = text.charCodeAt(i);
    if (c >= 97 && c <= 122) mask |= 1 << (c - 97);
    else if (c >= 48 && c <= 53) mask |= 1 << (c - 22);
  }
  return mask;
}

interface CompiledAtlasEntry {
  readonly entry: AtlasEntry;
  readonly topicMask: number;
  readonly platformCode: number;
  readonly month: string;
  readonly disputedOutlier: boolean;
  haystack: string | null;
  charMask: number;
}

interface AtlasSortBucket {
  readonly all: CompiledAtlasEntry[];
  readonly allEntries: AtlasEntry[];
  readonly verifiedEntries: AtlasEntry[];
  readonly byMonth: Map<string, CompiledAtlasEntry[]>;
  readonly byTopic: CompiledAtlasEntry[][];
  readonly byPlatform: [CompiledAtlasEntry[], CompiledAtlasEntry[], CompiledAtlasEntry[]];
}

interface EntryFieldSnapshot {
  readonly ref: AtlasEntry;
  readonly id: string;
  readonly timestampUtc: string;
  readonly month: string;
  readonly sourcePlatform: ArchiveSourcePlatform;
  readonly threadTitle: string;
  readonly snippet: string;
  readonly primaryTopic: AtlasTopicId;
  readonly disputedOutlier: boolean;
  readonly featured: boolean;
  readonly topics: readonly AtlasTopicId[];
  readonly topicsSnap: readonly AtlasTopicId[];
  readonly matchedTerms: readonly string[];
  readonly matchedTermsSnap: readonly string[];
}

interface AtlasDatasetIndex {
  readonly length: number;
  readonly isFrozen: boolean;
  readonly snapshot: EntryFieldSnapshot[] | null;
  readonly breakdownAll: Record<ArchiveSourcePlatform, number>;
  readonly breakdownVerified: Record<ArchiveSourcePlatform, number>;
  oldestCompiled: CompiledAtlasEntry[] | null;
  haystacksReady: boolean;
  buckets: {
    oldest: AtlasSortBucket | null;
    newest: AtlasSortBucket | null;
    featured: AtlasSortBucket | null;
  };
}

const atlasIndexCache = new WeakMap<readonly AtlasEntry[], AtlasDatasetIndex>();
const frozenAtlasArrays = new WeakSet<readonly AtlasEntry[]>();

function deepFreezeAtlasEntries(entries: readonly AtlasEntry[]): void {
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (Array.isArray(entry.topics)) Object.freeze(entry.topics);
    if (Array.isArray(entry.matchedTerms)) Object.freeze(entry.matchedTerms);
    Object.freeze(entry);
  }
  Object.freeze(entries);
  frozenAtlasArrays.add(entries);
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function snapshotMatchesEntries(
  entries: readonly AtlasEntry[],
  snapshot: readonly EntryFieldSnapshot[]
): boolean {
  const len = entries.length;
  if (snapshot.length !== len) return false;
  for (let i = 0; i < len; i++) {
    const e = entries[i];
    const s = snapshot[i];
    if (
      e !== s.ref ||
      e.id !== s.id ||
      e.timestampUtc !== s.timestampUtc ||
      e.month !== s.month ||
      e.sourcePlatform !== s.sourcePlatform ||
      e.threadTitle !== s.threadTitle ||
      e.snippet !== s.snippet ||
      e.primaryTopic !== s.primaryTopic ||
      e.disputedOutlier !== s.disputedOutlier ||
      e.featured !== s.featured ||
      e.topics !== s.topics ||
      e.matchedTerms !== s.matchedTerms ||
      !sameStringArray(e.topics, s.topicsSnap) ||
      !sameStringArray(e.matchedTerms, s.matchedTermsSnap)
    ) {
      return false;
    }
  }
  return true;
}

function getOrBuildAtlasIndex(entries: readonly AtlasEntry[]): AtlasDatasetIndex {
  const len = entries.length;
  const cached = atlasIndexCache.get(entries);
  if (cached !== undefined) {
    if (cached.isFrozen) return cached;
    if (
      cached.length === len &&
      cached.snapshot !== null &&
      snapshotMatchesEntries(entries, cached.snapshot)
    ) {
      return cached;
    }
  }

  const isFrozen = frozenAtlasArrays.has(entries);
  const snapshot = isFrozen ? null : new Array<EntryFieldSnapshot>(len);

  const breakdownAll: Record<ArchiveSourcePlatform, number> = {
    bitcointalk: 0,
    p2pfoundation: 0,
    email: 0,
  };
  const breakdownVerified: Record<ArchiveSourcePlatform, number> = {
    bitcointalk: 0,
    p2pfoundation: 0,
    email: 0,
  };

  for (let i = 0; i < len; i++) {
    const entry = entries[i];
    if (snapshot !== null) {
      snapshot[i] = {
        ref: entry,
        id: entry.id,
        timestampUtc: entry.timestampUtc,
        month: entry.month,
        sourcePlatform: entry.sourcePlatform,
        threadTitle: entry.threadTitle,
        snippet: entry.snippet,
        primaryTopic: entry.primaryTopic,
        disputedOutlier: entry.disputedOutlier,
        featured: entry.featured,
        topics: entry.topics,
        topicsSnap: entry.topics.slice(),
        matchedTerms: entry.matchedTerms,
        matchedTermsSnap: entry.matchedTerms.slice(),
      };
    }
    const p = entry.sourcePlatform;
    if (p === "bitcointalk" || p === "p2pfoundation" || p === "email") {
      breakdownAll[p] += 1;
      if (!entry.disputedOutlier) {
        breakdownVerified[p] += 1;
      }
    }
  }

  const index: AtlasDatasetIndex = {
    length: len,
    isFrozen,
    snapshot,
    breakdownAll,
    breakdownVerified,
    oldestCompiled: null,
    haystacksReady: false,
    buckets: { oldest: null, newest: null, featured: null },
  };
  atlasIndexCache.set(entries, index);
  return index;
}

function buildOldestCompiled(entries: readonly AtlasEntry[]): CompiledAtlasEntry[] {
  const len = entries.length;
  let alreadySorted = true;
  for (let i = 1; i < len; i++) {
    if (compareOldestEntries(entries[i - 1], entries[i]) > 0) {
      alreadySorted = false;
      break;
    }
  }
  const ordered = alreadySorted ? entries : [...entries].sort(compareOldestEntries);
  const compiled = new Array<CompiledAtlasEntry>(len);
  for (let i = 0; i < len; i++) {
    const entry = ordered[i];
    let topicMask = 0;
    const topics = entry.topics;
    for (let j = 0; j < topics.length; j++) {
      const ti = TOPIC_TO_INDEX.get(topics[j]);
      if (ti !== undefined) topicMask |= 1 << ti;
    }
    compiled[i] = {
      entry,
      topicMask,
      platformCode: platformToCode(entry.sourcePlatform),
      month: entry.month,
      disputedOutlier: entry.disputedOutlier,
      haystack: null,
      charMask: 0,
    };
  }
  return compiled;
}

function buildSortBucket(ordered: CompiledAtlasEntry[]): AtlasSortBucket {
  const byMonth = new Map<string, CompiledAtlasEntry[]>();
  const byTopic: CompiledAtlasEntry[][] = [[], [], [], [], [], [], []];
  const byPlatform: [CompiledAtlasEntry[], CompiledAtlasEntry[], CompiledAtlasEntry[]] = [
    [],
    [],
    [],
  ];
  const allEntries = new Array<AtlasEntry>(ordered.length);
  const verifiedEntries: AtlasEntry[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const rec = ordered[i];
    allEntries[i] = rec.entry;
    if (!rec.disputedOutlier) {
      verifiedEntries.push(rec.entry);
    }

    let monthList = byMonth.get(rec.month);
    if (monthList === undefined) {
      monthList = [rec];
      byMonth.set(rec.month, monthList);
    } else {
      monthList.push(rec);
    }

    let mask = rec.topicMask;
    while (mask !== 0) {
      const lsb = mask & -mask;
      byTopic[31 - Math.clz32(lsb)].push(rec);
      mask ^= lsb;
    }

    if (rec.platformCode >= 0) {
      byPlatform[rec.platformCode].push(rec);
    }
  }

  return {
    all: ordered,
    allEntries,
    verifiedEntries,
    byMonth,
    byTopic,
    byPlatform,
  };
}

function getSortBucket(
  entries: readonly AtlasEntry[],
  index: AtlasDatasetIndex,
  sort: AtlasSortMode
): AtlasSortBucket {
  const existing = index.buckets[sort];
  if (existing !== null) return existing;

  let oldest = index.oldestCompiled;
  if (oldest === null) {
    oldest = buildOldestCompiled(entries);
    index.oldestCompiled = oldest;
  }

  let ordered: CompiledAtlasEntry[];
  if (sort === "oldest") {
    ordered = oldest;
  } else if (sort === "featured") {
    const feat: CompiledAtlasEntry[] = [];
    const rest: CompiledAtlasEntry[] = [];
    for (let i = 0; i < oldest.length; i++) {
      const rec = oldest[i];
      if (rec.entry.featured) feat.push(rec);
      else rest.push(rec);
    }
    ordered = feat.concat(rest);
  } else {
    // "newest": timestampUtc DESC, tie-broken by id ASC.
    // Emit equal-timestamp runs forward from the tail of `oldest` in O(N) time.
    const len = oldest.length;
    ordered = new Array<CompiledAtlasEntry>(len);
    let outIdx = 0;
    let end = len;
    while (end > 0) {
      const ts = oldest[end - 1].entry.timestampUtc;
      let start = end - 1;
      while (start > 0 && oldest[start - 1].entry.timestampUtc === ts) {
        start--;
      }
      for (let k = start; k < end; k++) {
        ordered[outIdx++] = oldest[k];
      }
      end = start;
    }
  }

  const bucket = buildSortBucket(ordered);
  index.buckets[sort] = bucket;
  return bucket;
}

function ensureHaystacks(index: AtlasDatasetIndex): void {
  if (index.haystacksReady) return;
  const oldest = index.oldestCompiled;
  if (oldest !== null) {
    for (let i = 0; i < oldest.length; i++) {
      const rec = oldest[i];
      if (rec.haystack === null) {
        const e = rec.entry;
        const hay =
          `${e.id} ${e.threadTitle} ${e.snippet} ${e.matchedTerms.join(" ")} ${e.timestampUtc}`.toLowerCase();
        rec.haystack = hay;
        rec.charMask = computeCharMask(hay);
      }
    }
  }
  index.haystacksReady = true;
}

export function isSafeAtlasId(rawId: unknown): rawId is string {
  return (
    typeof rawId === "string" &&
    !DISALLOWED_ATLAS_IDS.has(rawId) &&
    SAFE_ATLAS_ID_RE.test(rawId)
  );
}

export function sanitizeExternalHttpUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== "string") return null;
  if (DISALLOWED_URL_CHARS_RE.test(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    ZERO_PORT_AUTHORITY_RE.test(trimmed) ||
    ENCODED_CTRL_RE.test(trimmed)
  ) {
    return null;
  }
  if (trimmed.includes("%")) {
    try {
      if (DISALLOWED_CTRL_INVIS_RE.test(decodeURIComponent(trimmed))) {
        return null;
      }
    } catch {
      // Fall through to URL parsing
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password ||
      parsed.port === "0" ||
      !parsed.hostname
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function computeAtlasSourceBreakdown(
  entries: readonly AtlasEntry[],
  includeOutlier: boolean
): Record<ArchiveSourcePlatform, number> {
  const index = getOrBuildAtlasIndex(entries);
  const src = includeOutlier ? index.breakdownAll : index.breakdownVerified;
  return {
    bitcointalk: src.bitcointalk,
    p2pfoundation: src.p2pfoundation,
    email: src.email,
  };
}

export function resolveMonthFilterForOutlierToggle(
  timeline: readonly AtlasTimelineBucket[],
  selectedMonth: string | null,
  nextIncludeOutlier: boolean
): string | null {
  if (!selectedMonth || nextIncludeOutlier) return selectedMonth;
  const hasVerifiedMonth = timeline.some(
    (col) => !col.disputed && col.month === selectedMonth
  );
  return hasVerifiedMonth ? selectedMonth : null;
}

export function formatAtlasDayStamp(entry: Pick<AtlasEntry, "bitcoinDay" | "disputedOutlier">): string {
  if (entry.disputedOutlier) return "2014 DISPUTED OUTLIER";
  if (entry.bitcoinDay < 0) return `T-${Math.abs(entry.bitcoinDay)}D`;
  return `DAY ${entry.bitcoinDay}`;
}

export function formatAtlasPlatform(
  platform: ArchiveSourcePlatform,
  lang: "zh" | "en"
): string {
  if (platform === "p2pfoundation") return "P2P Foundation";
  if (platform === "email") return lang === "zh" ? "早期邮件" : "Email";
  return "Bitcointalk";
}

export interface AtlasFilterOptions {
  topic: AtlasTopicId | "all";
  month: string | null;
  platform: ArchiveSourcePlatform | "all";
  query: string;
  includeOutlier: boolean;
  sort: AtlasSortMode;
}

export function filterAtlasEntries(
  entries: readonly AtlasEntry[],
  options: AtlasFilterOptions
): AtlasEntry[] {
  const rawQuery = typeof options.query === "string" ? options.query : "";
  let cleanedQuery = "";
  if (rawQuery.length > 0) {
    cleanedQuery = (
      DISALLOWED_CTRL_INVIS_RE.test(rawQuery)
        ? rawQuery.replace(DISALLOWED_CTRL_INVIS_GLOBAL_RE, "")
        : rawQuery
    )
      .trim()
      .slice(0, 160)
      .toLowerCase();
  }

  let singleTerm: string | null = null;
  let multiTerms: string[] | null = null;
  let queryCharMask = 0;
  if (cleanedQuery.length > 0) {
    if (!WHITESPACE_TEST_RE.test(cleanedQuery)) {
      singleTerm = cleanedQuery;
      queryCharMask = computeCharMask(singleTerm);
    } else {
      const parts = cleanedQuery.split(WHITESPACE_SPLIT_RE);
      const unique: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p && !unique.includes(p)) {
          unique.push(p);
          queryCharMask |= computeCharMask(p);
          if (unique.length === 16) break;
        }
      }
      if (unique.length === 1) {
        singleTerm = unique[0];
      } else if (unique.length > 1) {
        // Evaluate longest term first for fastest short-circuit rejection (logical AND).
        unique.sort((a, b) => b.length - a.length);
        multiTerms = unique;
      }
    }
  }

  const index = getOrBuildAtlasIndex(entries);
  const sortMode: AtlasSortMode =
    options.sort === "featured" || options.sort === "newest"
      ? options.sort
      : "oldest";
  const bucket = getSortBucket(entries, index, sortMode);

  const filterMonth = options.month || null;
  const filterPlatform = options.platform !== "all" ? options.platform : null;
  const filterTopic = options.topic !== "all" ? options.topic : null;
  const hasQuery = singleTerm !== null || multiTerms !== null;

  if (
    filterMonth === null &&
    filterPlatform === null &&
    filterTopic === null &&
    !hasQuery
  ) {
    return options.includeOutlier
      ? bucket.allEntries.slice()
      : bucket.verifiedEntries.slice();
  }

  const filterPlatformCode =
    filterPlatform !== null ? platformToCode(filterPlatform) : -1;
  const filterTopicIdx =
    filterTopic !== null ? TOPIC_TO_INDEX.get(filterTopic) : undefined;
  const filterTopicBit = filterTopicIdx !== undefined ? 1 << filterTopicIdx : 0;

  let candidates: CompiledAtlasEntry[] = bucket.all;
  let checkedMonth = false;
  let checkedPlatform = false;
  let checkedTopic = false;

  if (filterMonth !== null) {
    const monthList = bucket.byMonth.get(filterMonth);
    if (monthList === undefined) return [];
    candidates = monthList;
    checkedMonth = true;
  }
  if (filterPlatform !== null && filterPlatformCode >= 0) {
    const platformList = bucket.byPlatform[filterPlatformCode];
    if (platformList.length === 0) return [];
    if (platformList.length < candidates.length) {
      candidates = platformList;
      checkedMonth = false;
      checkedPlatform = true;
    }
  }
  if (filterTopicIdx !== undefined) {
    const topicList = bucket.byTopic[filterTopicIdx];
    if (topicList.length === 0) return [];
    if (topicList.length < candidates.length) {
      candidates = topicList;
      checkedMonth = false;
      checkedPlatform = false;
      checkedTopic = true;
    }
  }

  if (hasQuery && !index.haystacksReady) {
    ensureHaystacks(index);
  }

  const includeOutlier = options.includeOutlier;
  const needMonthCheck = filterMonth !== null && !checkedMonth;
  const needPlatformCheck = filterPlatform !== null && !checkedPlatform;
  const needTopicCheck = filterTopic !== null && !checkedTopic;

  const result: AtlasEntry[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const rec = candidates[i];
    if (!includeOutlier && rec.disputedOutlier) continue;
    if (needPlatformCheck) {
      if (filterPlatformCode >= 0) {
        if (rec.platformCode !== filterPlatformCode) continue;
      } else if (rec.entry.sourcePlatform !== filterPlatform) {
        continue;
      }
    }
    if (needMonthCheck && rec.month !== filterMonth) continue;
    if (needTopicCheck) {
      if (filterTopicBit !== 0) {
        if ((rec.topicMask & filterTopicBit) === 0) continue;
      } else if (!rec.entry.topics.includes(filterTopic!)) {
        continue;
      }
    }
    if (hasQuery) {
      if ((rec.charMask & queryCharMask) !== queryCharMask) continue;
      if (singleTerm !== null) {
        if (rec.haystack!.indexOf(singleTerm) === -1) continue;
      } else if (multiTerms !== null) {
        const hay = rec.haystack!;
        let ok = true;
        for (let t = 0; t < multiTerms.length; t++) {
          if (hay.indexOf(multiTerms[t]) === -1) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
      }
    }
    result.push(rec.entry);
  }

  return result;
}

function isValidAtlasEntry(raw: unknown): raw is AtlasEntry {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const e = raw as Record<string, unknown>;
  return (
    isSafeAtlasId(e.id) &&
    typeof e.timestampUtc === "string" &&
    typeof e.timestampBeijing === "string" &&
    typeof e.month === "string" &&
    typeof e.bitcoinDay === "number" &&
    (e.sourcePlatform === "bitcointalk" ||
      e.sourcePlatform === "p2pfoundation" ||
      e.sourcePlatform === "email") &&
    typeof e.threadTitle === "string" &&
    typeof e.snippet === "string" &&
    Array.isArray(e.topics) &&
    typeof e.primaryTopic === "string" &&
    Array.isArray(e.matchedTerms) &&
    typeof e.disputedOutlier === "boolean" &&
    typeof e.featured === "boolean" &&
    typeof e.hasStaticOg === "boolean" &&
    typeof e.sourceUrl === "string" &&
    sanitizeExternalHttpUrl(e.sourceUrl) !== null
  );
}

function isValidAtlasDataset(raw: unknown): raw is AtlasDataset {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const data = raw as Record<string, unknown>;
  if (
    typeof data.version !== "number" ||
    !Array.isArray(data.entries) ||
    !Array.isArray(data.timeline) ||
    !data.stats ||
    typeof data.stats !== "object" ||
    Array.isArray(data.stats)
  ) {
    return false;
  }
  const stats = data.stats as Record<string, unknown>;
  if (
    typeof stats.totalSatoshi !== "number" ||
    typeof stats.verifiedSatoshi2008To2010 !== "number" ||
    !stats.topicCounts ||
    typeof stats.topicCounts !== "object" ||
    !stats.verifiedTopicCounts ||
    typeof stats.verifiedTopicCounts !== "object" ||
    !stats.sourceBreakdown ||
    typeof stats.sourceBreakdown !== "object"
  ) {
    return false;
  }
  for (const col of data.timeline) {
    if (
      !col ||
      typeof col !== "object" ||
      Array.isArray(col) ||
      typeof (col as AtlasTimelineBucket).month !== "string" ||
      typeof (col as AtlasTimelineBucket).disputed !== "boolean" ||
      typeof (col as AtlasTimelineBucket).total !== "number" ||
      !(col as AtlasTimelineBucket).counts ||
      typeof (col as AtlasTimelineBucket).counts !== "object"
    ) {
      return false;
    }
  }
  for (const entry of data.entries) {
    if (!isValidAtlasEntry(entry)) return false;
  }
  return true;
}

let cachedAtlas: AtlasDataset | null = null;
let inflightAtlas: Promise<AtlasDataset> | null = null;

export async function loadTopicAtlas(
  fetcher: typeof fetch = fetch
): Promise<AtlasDataset> {
  if (cachedAtlas) return cachedAtlas;
  if (inflightAtlas) return inflightAtlas;

  inflightAtlas = fetcher(ATLAS_DATA_URL)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load topic atlas (${res.status})`);
      }
      const data = (await res.json()) as unknown;
      if (!isValidAtlasDataset(data)) {
        throw new Error("Invalid satoshi-topic-atlas.json schema");
      }
      deepFreezeAtlasEntries(data.entries);
      cachedAtlas = data;
      return data;
    })
    .catch((err) => {
      inflightAtlas = null;
      throw err;
    });

  return inflightAtlas;
}

export function resetTopicAtlasCacheForTest(): void {
  cachedAtlas = null;
  inflightAtlas = null;
}
