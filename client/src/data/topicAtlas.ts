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

export function sanitizeExternalHttpUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes("\\") || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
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
  const cleanedQuery = options.query
    .replace(/[\u0000-\u001f\u007f]/g, "")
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
          : a.id.localeCompare(b.id);
    }
    if (options.sort === "newest") {
      return a.timestampUtc > b.timestampUtc
        ? -1
        : a.timestampUtc < b.timestampUtc
          ? 1
          : a.id.localeCompare(b.id);
    }
    return a.timestampUtc < b.timestampUtc
      ? -1
      : a.timestampUtc > b.timestampUtc
        ? 1
        : a.id.localeCompare(b.id);
  });

  return filtered;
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
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !Array.isArray((data as AtlasDataset).entries) ||
        !Array.isArray((data as AtlasDataset).timeline)
      ) {
        throw new Error("Invalid satoshi-topic-atlas.json schema");
      }
      const atlas = data as AtlasDataset;
      cachedAtlas = atlas;
      return atlas;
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
