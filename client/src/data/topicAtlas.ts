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

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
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
  const counts: Record<ArchiveSourcePlatform, number> = {
    bitcointalk: 0,
    p2pfoundation: 0,
    email: 0,
  };
  for (const entry of entries) {
    if (!includeOutlier && entry.disputedOutlier) continue;
    if (
      entry.sourcePlatform === "bitcointalk" ||
      entry.sourcePlatform === "p2pfoundation" ||
      entry.sourcePlatform === "email"
    ) {
      counts[entry.sourcePlatform] += 1;
    }
  }
  return counts;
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
  const cleanedQuery = (typeof options.query === "string" ? options.query : "")
    .replace(DISALLOWED_CTRL_INVIS_GLOBAL_RE, "")
    .trim()
    .slice(0, 160)
    .toLowerCase();
  const terms = cleanedQuery
    ? Array.from(new Set(cleanedQuery.split(/\s+/).filter(Boolean))).slice(0, 16)
    : [];

  const filtered = entries.filter((entry) => {
    if (!options.includeOutlier && entry.disputedOutlier) return false;
    if (options.platform !== "all" && entry.sourcePlatform !== options.platform) {
      return false;
    }
    if (options.month && entry.month !== options.month) return false;
    if (options.topic !== "all" && !entry.topics.includes(options.topic)) {
      return false;
    }
    if (terms.length > 0) {
      const hay = `${entry.id} ${entry.threadTitle} ${entry.snippet} ${entry.matchedTerms.join(" ")} ${entry.timestampUtc}`.toLowerCase();
      for (const term of terms) {
        if (!hay.includes(term)) return false;
      }
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (options.sort === "featured") {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.timestampUtc < b.timestampUtc
        ? -1
        : a.timestampUtc > b.timestampUtc
          ? 1
          : compareCodeUnits(a.id, b.id);
    }
    if (options.sort === "newest") {
      return a.timestampUtc > b.timestampUtc
        ? -1
        : a.timestampUtc < b.timestampUtc
          ? 1
          : compareCodeUnits(a.id, b.id);
    }
    return a.timestampUtc < b.timestampUtc
      ? -1
      : a.timestampUtc > b.timestampUtc
        ? 1
        : compareCodeUnits(a.id, b.id);
  });

  return filtered;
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
