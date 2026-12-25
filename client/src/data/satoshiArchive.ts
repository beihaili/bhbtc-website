export type ArchiveSource = "bitcointalk" | "email";

export type ArchiveSourcePlatform = "bitcointalk" | "p2pfoundation" | "email";

export type ArchiveTag =
  | "quantum"
  | "lost-coins"
  | "scaling"
  | "20-years"
  | "banks"
  | "spv";

export type ArchiveFilterTab = "all" | "satoshi" | "email" | "debates" | "duels";

export interface ArchiveEntry {
  id: string;
  source: ArchiveSource;
  sourcePlatform: ArchiveSourcePlatform;
  author: string;
  isSatoshi: boolean;
  isKeyDebate: boolean;
  disputedOutlier: boolean;
  bitcoinDay: number;
  topicId: number | null;
  msgId: number | null;
  threadTitle: string;
  timestampUtc: string;
  timestampBeijing: string;
  sourceUrl: string;
  text: string;
  tags: ArchiveTag[];
  featured: boolean;
  hasStaticOg?: boolean;
  duelPartnerId?: string;
  duelDeltaLabel?: string;
}

export interface ArchiveStats {
  total: number;
  satoshiForum: number;
  emails: number;
  satoshiEmails: number;
  keyDebateReplies: number;
  satoshiTotal: number;
  verifiedSatoshi2008To2010: number;
  featured: number;
  staticOgCount: number;
  duelPairs: number;
  keyTopics: number[];
}

export interface ArchiveDataset {
  version: number;
  stats: ArchiveStats;
  items: ArchiveEntry[];
}

export interface SatoshiForensicsData {
  generatedAt: string;
  verifiedCount: number;
  breakdown: { bitcointalk: number; p2pfoundation: number; email: number };
  disputedOutlier: {
    id: string;
    timestampUtc: string;
    excerpt: string;
    reasonEn: string;
    reasonZh: string;
  };
  hourlyUtc: Array<{ hour: number; count: number; sampleIds: string[] }>;
  silenceWindowUtc: { startHour: number; endHour: number };
  sleepBreach: {
    id: string;
    timestampUtc: string;
    timestampBeijing: string;
    threadTitle: string;
    quote: string;
    challengerAuthor: string;
    challengerQuote: string;
    daysBeforeFinalPost: number;
    finalPostId: string;
    finalPostUtc: string;
    sourceUrl: string;
  };
  stylometry: {
    doubleSpace: {
      satoshiForum: { doubleCount: number; singleCount: number; percent: number };
      satoshiEmail: { doubleCount: number; singleCount: number; percent: number };
      earlyPeers: { doubleCount: number; singleCount: number; percent: number };
    };
    spellingLedger: Array<{
      uk: string;
      ukCount: number;
      us: string;
      usCount: number;
      noteEn?: string;
      noteZh?: string;
    }>;
  };
}

export interface OverflowWarRoomEvent {
  id: string;
  archiveId: string;
  source: "bitcointalk" | "email";
  author: string;
  isSatoshi: boolean;
  timestampUtc: string;
  timestampBeijing: string;
  elapsedMinutes: number;
  phase: "detect" | "alert" | "patch" | "freeze" | "commit" | "reorg";
  milestone: boolean;
  headlineEn: string;
  headlineZh: string;
  excerpt: string;
  fullText: string;
  sourceUrl: string;
  badChainHeight: number;
  patchedChainHeight: number;
}

export interface OverflowWarRoomData {
  generatedAt: string;
  incident: {
    cve: string;
    dateUtc: string;
    bitcoinDay: number;
    badBlockHeight: number;
    outputBtcEach: string;
    totalCreatedBtc: string;
    patchDurationLabel: string;
    svnRevision: number;
    totalTopicPosts: number;
    satoshiPostCount: number;
  };
  events: OverflowWarRoomEvent[];
}

export interface HotTopicPreset {
  tag: ArchiveTag;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  descriptionEn: string;
  featuredId: string;
}

export interface ArchiveSentence {
  index: number;
  text: string;
  isQuote: boolean;
  isQuoteHeader: boolean;
  paragraphIndex: number;
}

export interface ParsedArchiveHash {
  isArchiveHash: boolean;
  id: string | null;
  query: string | null;
  tag: ArchiveTag | null;
}

export const ARCHIVE_DATA_URL = "/data/satoshi-archive.json";

export const VALID_ARCHIVE_TAGS: ReadonlySet<ArchiveTag> = new Set<ArchiveTag>(
  ["quantum", "lost-coins", "scaling", "20-years", "banks", "spv"]
);

export const HOT_TOPIC_PRESETS: readonly HotTopicPreset[] = [
  {
    tag: "quantum",
    labelZh: "量子与密码",
    labelEn: "Quantum",
    descriptionZh: "SHA-256 碰撞、量子计算与平滑升级签名算法",
    descriptionEn: "SHA-256 resilience, quantum risk, and signature upgrades",
    featuredId: "topic202-msg2133",
  },
  {
    tag: "lost-coins",
    labelZh: "丢币",
    labelEn: "Lost Coins",
    descriptionZh: "丢失私钥相当于向全体持币者捐赠",
    descriptionEn: "Lost coins as a donation to everyone else",
    featuredId: "topic198-msg1647",
  },
  {
    tag: "scaling",
    labelZh: "扩容",
    labelEn: "Scaling",
    descriptionZh: "区块上限、摩尔定律与高吞吐网络架构",
    descriptionEn: "Block size limits, bandwidth, and network architecture",
    featuredId: "topic532-msg6306",
  },
  {
    tag: "20-years",
    labelZh: "20年预言",
    labelEn: "20 Years",
    descriptionZh: "二十年后要么交易量巨大，要么归零",
    descriptionEn: "Very large transaction volume or no volume in 20 years",
    featuredId: "topic48-msg329",
  },
  {
    tag: "banks",
    labelZh: "银行与信任",
    labelEn: "Banks",
    descriptionZh: "传统货币的根本问题在于过度的信任假设",
    descriptionEn: "Conventional currency and breaches of institutional trust",
    featuredId: "p2p-post1",
  },
  {
    tag: "spv",
    labelZh: "SPV 轻节点",
    labelEn: "SPV",
    descriptionZh: "无需下载完整区块链的简化支付验证",
    descriptionEn: "Simplified Payment Verification for lightweight clients",
    featuredId: "topic286-msg2947",
  },
];

let cachedDataset: ArchiveDataset | null = null;
let inflightPromise: Promise<ArchiveDataset> | null = null;

const SAFE_ARCHIVE_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const DISALLOWED_ARCHIVE_IDS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);
const ARCHIVE_CTRL_INVIS_TEST_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
const ARCHIVE_CTRL_INVIS_GLOBAL_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
const MAX_ARCHIVE_QUERY_LEN = 200;
const MAX_ARCHIVE_QUERY_TERMS = 32;
const DEFAULT_SITE_ORIGIN = "https://bhbtc.xyz";

function sanitizeArchiveId(rawId: string | null | undefined): string | null {
  if (typeof rawId !== "string") return null;
  const trimmed = rawId.trim();
  if (
    !trimmed ||
    DISALLOWED_ARCHIVE_IDS.has(trimmed) ||
    !SAFE_ARCHIVE_ID_RE.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

function sanitizeArchiveQuery(rawQuery: string | null | undefined): string | null {
  if (typeof rawQuery !== "string") return null;
  const cleaned = rawQuery
    .replace(ARCHIVE_CTRL_INVIS_GLOBAL_RE, "")
    .trim()
    .slice(0, MAX_ARCHIVE_QUERY_LEN);
  return cleaned || null;
}

function sanitizeHttpOrigin(rawOrigin: string, fallback = DEFAULT_SITE_ORIGIN): string {
  if (typeof rawOrigin !== "string") return fallback;
  if (ARCHIVE_CTRL_INVIS_TEST_RE.test(rawOrigin) || rawOrigin.includes("\\")) {
    return fallback;
  }
  const trimmed = rawOrigin.trim();
  if (!trimmed) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password
    ) {
      return fallback;
    }
    return parsed.origin;
  } catch {
    return fallback;
  }
}

function sanitizeHttpBaseUrl(rawBaseUrl: string, fallback = `${DEFAULT_SITE_ORIGIN}/`): string {
  if (typeof rawBaseUrl !== "string") return fallback;
  if (ARCHIVE_CTRL_INVIS_TEST_RE.test(rawBaseUrl) || rawBaseUrl.includes("\\")) {
    return fallback;
  }
  const trimmed = rawBaseUrl.split("#")[0]?.trim() ?? "";
  if (!trimmed) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password
    ) {
      return fallback;
    }
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function matchesSourceDomain(rawUrl: string, domain: string): boolean {
  if (typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}

export async function loadSatoshiArchive(
  fetcher: typeof fetch = fetch
): Promise<ArchiveDataset> {
  if (cachedDataset) return cachedDataset;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetcher(ARCHIVE_DATA_URL)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load Satoshi archive (${res.status})`);
      }
      const data = (await res.json()) as unknown;
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !Array.isArray((data as ArchiveDataset).items)
      ) {
        throw new Error("Invalid Satoshi archive payload schema");
      }
      const dataset = data as ArchiveDataset;
      cachedDataset = dataset;
      return dataset;
    })
    .catch((err) => {
      inflightPromise = null;
      throw err;
    });

  return inflightPromise;
}

export function resetArchiveCacheForTest(): void {
  cachedDataset = null;
  inflightPromise = null;
}

const ABBREVIATIONS = new Set([
  "e.g.",
  "i.e.",
  "etc.",
  "vs.",
  "mr.",
  "mrs.",
  "ms.",
  "dr.",
  "prof.",
  "fig.",
  "no.",
  "approx.",
  "inc.",
  "ltd.",
  "jr.",
  "sr.",
  "st.",
]);

function splitParagraphSentences(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];

  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch !== "." && ch !== "?" && ch !== "!") continue;

    let end = i + 1;
    while (end < trimmed.length && /["')\]”]/.test(trimmed[end])) {
      end += 1;
    }

    if (end < trimmed.length && !/\s/.test(trimmed[end])) {
      continue;
    }

    if (ch === "." && (trimmed[i - 1] === "." || trimmed[i + 1] === ".")) {
      continue;
    }

    const beforePunct = trimmed.slice(start, i + 1);
    const lastTokenMatch = beforePunct.match(/(\S+)$/);
    const rawLastToken = lastTokenMatch ? lastTokenMatch[1] : "";
    const lastToken = rawLastToken.replace(/^["'(\[“]+/, "");
    const lowerToken = lastToken.toLowerCase();

    if (ch === ".") {
      if (ABBREVIATIONS.has(lowerToken)) continue;
      if (/^[A-Z]\.$/.test(lastToken)) continue;
      if (/^https?:\/\//i.test(lastToken)) continue;
    }

    let nextIdx = end;
    while (nextIdx < trimmed.length && /\s/.test(trimmed[nextIdx])) {
      nextIdx += 1;
    }

    const piece = trimmed.slice(start, end).trim();
    if (piece) {
      sentences.push(piece);
    }
    start = nextIdx;
    i = nextIdx - 1;
  }

  if (start < trimmed.length) {
    const rest = trimmed.slice(start).trim();
    if (rest) sentences.push(rest);
  }

  return sentences.length > 0 ? sentences : [trimmed];
}

export function splitPostIntoSentences(text: string): ArchiveSentence[] {
  if (!text) return [];

  const normalized = text.replace(/\r\n?/g, "\n");
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const result: ArchiveSentence[] = [];
  let globalIndex = 0;

  paragraphs.forEach((rawParagraph, paragraphIndex) => {
    const lines = rawParagraph
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const allQuoted = lines.length > 0 && lines.every((l) => l.startsWith(">"));

    if (allQuoted) {
      const stripped = lines
        .map((l) => l.replace(/^>+\s?/, "").trim())
        .filter(Boolean)
        .join(" ");

      if (!stripped) return;

      const isHeader =
        /^\[Quote from:.*\]$/i.test(stripped) || /^.+ wrote:$/i.test(stripped);

      if (isHeader) {
        result.push({
          index: globalIndex++,
          text: stripped.replace(/^\[|\]$/g, ""),
          isQuote: true,
          isQuoteHeader: true,
          paragraphIndex,
        });
        return;
      }

      for (const sentence of splitParagraphSentences(stripped)) {
        result.push({
          index: globalIndex++,
          text: sentence,
          isQuote: true,
          isQuoteHeader: false,
          paragraphIndex,
        });
      }
      return;
    }

    const joined = lines
      .filter((l) => !l.startsWith(">"))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (!joined) {
      const fallbackQuote = lines
        .map((l) => l.replace(/^>+\s?/, "").trim())
        .join(" ")
        .trim();
      if (fallbackQuote) {
        for (const sentence of splitParagraphSentences(fallbackQuote)) {
          result.push({
            index: globalIndex++,
            text: sentence,
            isQuote: true,
            isQuoteHeader: false,
            paragraphIndex,
          });
        }
      }
      return;
    }

    for (const sentence of splitParagraphSentences(joined)) {
      result.push({
        index: globalIndex++,
        text: sentence,
        isQuote: false,
        isQuoteHeader: false,
        paragraphIndex,
      });
    }
  });

  return result;
}

export function pickDefaultHighlightIndices(
  sentences: ArchiveSentence[]
): number[] {
  const authorSentences = sentences.filter(
    (s) => !s.isQuote && !s.isQuoteHeader && s.text.length >= 16
  );

  const pool =
    authorSentences.length > 0
      ? authorSentences
      : sentences.filter((s) => !s.isQuoteHeader);

  if (pool.length === 0) return [];
  if (pool.length === 1) return [pool[0].index];

  const first = pool[0];
  const second = pool[1];
  if (first.text.length + second.text.length <= 260) {
    return [first.index, second.index];
  }
  return [first.index];
}

export function extractPrimaryAuthorExcerpt(
  entry: ArchiveEntry,
  maxChars = 220
): string {
  const safeMaxChars =
    typeof maxChars === "number" && Number.isFinite(maxChars) && maxChars > 0
      ? Math.floor(maxChars)
      : 220;
  const sentences = splitPostIntoSentences(entry.text);
  const picked = pickDefaultHighlightIndices(sentences);
  const joined =
    picked.length > 0
      ? picked.map((i) => sentences[i].text).join(" ")
      : entry.text.replace(/^>\s*/gm, "").replace(/\s+/g, " ").trim();
  if (joined.length <= safeMaxChars) return joined;
  return `${joined.slice(0, safeMaxChars).replace(/\s+\S*$/, "").trim()}…`;
}

export function formatBitcoinDayLabel(entry: ArchiveEntry): string {
  if (entry.disputedOutlier) return "2014 DISPUTED OUTLIER";
  if (entry.bitcoinDay < 0) return `T-${Math.abs(entry.bitcoinDay)}D TO GENESIS`;
  return `DAY ${entry.bitcoinDay}`;
}

export function getArchiveFooterStamp(entry: ArchiveEntry): string {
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

export function getSourceShortLabel(entry: ArchiveEntry): string {
  if (entry.sourcePlatform === "bitcointalk") {
    if (entry.topicId !== null && entry.msgId !== null) {
      return `bitcointalk.org/index.php?topic=${entry.topicId}#msg${entry.msgId}`;
    }
    return "bitcointalk.org";
  }

  if (entry.sourcePlatform === "p2pfoundation") {
    return "p2pfoundation.ning.com · Bitcoin Thread";
  }

  if (matchesSourceDomain(entry.sourceUrl, "metzdowd.com")) {
    return "metzdowd.com · Cryptography Mailing List";
  }
  if (matchesSourceDomain(entry.sourceUrl, "sourceforge.net")) {
    return "sourceforge.net · bitcoin-list";
  }
  if (matchesSourceDomain(entry.sourceUrl, "diyhpl.us")) {
    return "p2p-research · Mailing List Archive";
  }
  return "Cypherpunks Mailing List";
}

export function getSourcePlatformBadge(entry: ArchiveEntry): string {
  if (entry.sourcePlatform === "email") return "Email";
  if (entry.sourcePlatform === "p2pfoundation") return "P2P Foundation";
  return "Bitcointalk";
}

export interface ArchiveFilterOptions {
  query: string;
  filter: ArchiveFilterTab;
  tag: ArchiveTag | null;
}

export function filterArchiveItems(
  items: ArchiveEntry[],
  options: ArchiveFilterOptions
): ArchiveEntry[] {
  const normalizedQuery = (
    sanitizeArchiveQuery(options.query) ?? ""
  ).toLowerCase();
  const terms = normalizedQuery
    ? Array.from(new Set(normalizedQuery.split(/\s+/).filter(Boolean))).slice(
        0,
        MAX_ARCHIVE_QUERY_TERMS
      )
    : [];

  const filtered = items.filter((item) => {
    if (options.filter === "satoshi") {
      if (!(item.isSatoshi && item.source === "bitcointalk")) return false;
    } else if (options.filter === "email") {
      if (item.source !== "email") return false;
    } else if (options.filter === "debates") {
      if (!item.isKeyDebate) return false;
    } else if (options.filter === "duels") {
      if (!item.duelPartnerId) return false;
    }

    const itemTags = Array.isArray(item.tags) ? item.tags : [];
    if (options.tag && !itemTags.includes(options.tag)) {
      return false;
    }

    if (terms.length > 0) {
      const searchable = `${item.id ?? ""} ${item.author ?? ""} ${item.sourcePlatform ?? ""} ${item.threadTitle ?? ""} ${item.timestampUtc ?? ""} ${item.timestampBeijing ?? ""} ${itemTags.join(" ")} ${item.text ?? ""}`.toLowerCase();
      for (const term of terms) {
        if (!searchable.includes(term)) return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (normalizedQuery) {
      const aExact = (a.id ?? "").toLowerCase() === normalizedQuery ? 1 : 0;
      const bExact = (b.id ?? "").toLowerCase() === normalizedQuery ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;

      const aTitleHit = (a.threadTitle ?? "").toLowerCase().includes(normalizedQuery)
        ? 1
        : 0;
      const bTitleHit = (b.threadTitle ?? "").toLowerCase().includes(normalizedQuery)
        ? 1
        : 0;
      if (aTitleHit !== bTitleHit) return bTitleHit - aTitleHit;
    }

    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.isSatoshi !== b.isSatoshi) return a.isSatoshi ? -1 : 1;

    return (a.timestampUtc ?? "").localeCompare(b.timestampUtc ?? "");
  });
}

export function parseArchiveHash(hash: string): ParsedArchiveHash {
  const cleaned = typeof hash === "string" ? hash.trim() : "";
  if (cleaned !== "#archive" && !cleaned.startsWith("#archive?")) {
    return { isArchiveHash: false, id: null, query: null, tag: null };
  }

  const qIndex = cleaned.indexOf("?");
  if (qIndex === -1) {
    return { isArchiveHash: true, id: null, query: null, tag: null };
  }

  const params = new URLSearchParams(cleaned.slice(qIndex + 1));
  const safeId = sanitizeArchiveId(params.get("id"));
  const safeQuery = sanitizeArchiveQuery(params.get("q"));
  const rawTag = params.get("tag")?.trim() || null;
  const tag =
    rawTag && VALID_ARCHIVE_TAGS.has(rawTag as ArchiveTag)
      ? (rawTag as ArchiveTag)
      : null;

  return {
    isArchiveHash: true,
    id: safeId,
    query: safeQuery,
    tag,
  };
}

export function buildArchiveHash(params: {
  id?: string | null;
  query?: string | null;
  tag?: ArchiveTag | null;
}): string {
  const search = new URLSearchParams();
  const safeId = sanitizeArchiveId(params.id);
  const safeQuery = sanitizeArchiveQuery(params.query);
  if (safeId) search.set("id", safeId);
  if (safeQuery) search.set("q", safeQuery);
  if (params.tag && VALID_ARCHIVE_TAGS.has(params.tag)) {
    search.set("tag", params.tag);
  }
  const qs = search.toString();
  return qs ? `#archive?${qs}` : "#archive";
}

export function buildArchiveDeepLink(
  baseUrl: string,
  params: {
    id?: string | null;
    query?: string | null;
    tag?: ArchiveTag | null;
  }
): string {
  const cleanBase = sanitizeHttpBaseUrl(baseUrl);
  return `${cleanBase}${buildArchiveHash(params)}`;
}

export function buildQuoteShareUrl(
  origin: string,
  entry: ArchiveEntry
): string {
  const cleanOrigin = sanitizeHttpOrigin(origin);
  if (entry.hasStaticOg) {
    return `${cleanOrigin}/q/${encodeURIComponent(entry.id)}`;
  }
  return `${cleanOrigin}/#archive?id=${encodeURIComponent(entry.id)}`;
}

export function buildPostToXIntentUrl(params: {
  entry: ArchiveEntry;
  highlightedText: string;
  origin?: string;
}): string {
  const origin = params.origin || "https://bhbtc.xyz";
  const shareUrl = buildQuoteShareUrl(origin, params.entry);
  const dateLabel = params.entry.timestampUtc.slice(0, 10);
  const dayStamp = formatBitcoinDayLabel(params.entry);
  const cleanQuote = params.highlightedText.replace(/\s+/g, " ").trim();
  const maxQuote = 160;
  const clipped =
    cleanQuote.length > maxQuote
      ? `${cleanQuote.slice(0, maxQuote).replace(/\s+\S*$/, "")}…`
      : cleanQuote;

  const text = `"${clipped}"\n\n— ${params.entry.author} (${dateLabel} · ${dayStamp})\n${shareUrl} via @bhbtc1337`;
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
}
