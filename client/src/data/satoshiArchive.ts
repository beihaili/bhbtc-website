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

const ABBR_SINGLE_LETTER_RE = /^[A-Z]\.$/;
const ABBR_HTTP_RE = /^https?:\/\//i;
const LEADING_QUOTE_RE = /^["'(\[“]+/;
const NORMALIZE_CRLF_RE = /\r\n?/g;
const PARAGRAPH_SPLIT_RE = /\n{2,}/;
const QUOTE_PREFIX_RE = /^>+\s?/;
const QUOTE_HEADER_BRACKET_RE = /^\[Quote from:.*\]$/i;
const QUOTE_HEADER_WROTE_RE = /^.+ wrote:$/i;
const EDGE_BRACKETS_RE = /^\[|\]$/g;
const MULTI_WS_RE = /\s+/g;

function isClosingPunctCode(code: number): boolean {
  return (
    code === 34 || // "
    code === 39 || // '
    code === 41 || // )
    code === 93 || // ]
    code === 0x201d // ”
  );
}

function isWhitespaceCode(code: number): boolean {
  return (
    code === 32 ||
    code === 9 ||
    code === 10 ||
    code === 13 ||
    code === 12 ||
    code === 11 ||
    code === 0xa0 ||
    code === 0x3000 ||
    (code >= 0x2000 && code <= 0x200a) ||
    code === 0x2028 ||
    code === 0x2029 ||
    code === 0xfeff
  );
}

function splitParagraphSentences(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];

  const len = trimmed.length;
  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < len; i += 1) {
    const ch = trimmed.charCodeAt(i);
    if (ch !== 46 && ch !== 63 && ch !== 33) continue; // . ? !

    let end = i + 1;
    while (end < len && isClosingPunctCode(trimmed.charCodeAt(end))) {
      end += 1;
    }

    if (end < len && !isWhitespaceCode(trimmed.charCodeAt(end))) {
      continue;
    }

    if (
      ch === 46 &&
      ((i > 0 && trimmed.charCodeAt(i - 1) === 46) ||
        (i + 1 < len && trimmed.charCodeAt(i + 1) === 46))
    ) {
      continue;
    }

    if (ch === 46) {
      let tokStart = i;
      while (tokStart > start && !isWhitespaceCode(trimmed.charCodeAt(tokStart - 1))) {
        tokStart -= 1;
      }
      const rawLastToken = trimmed.slice(tokStart, i + 1);
      const lastToken = rawLastToken.replace(LEADING_QUOTE_RE, "");
      if (ABBREVIATIONS.has(lastToken.toLowerCase())) continue;
      if (ABBR_SINGLE_LETTER_RE.test(lastToken)) continue;
      if (ABBR_HTTP_RE.test(lastToken)) continue;
    }

    let nextIdx = end;
    while (nextIdx < len && isWhitespaceCode(trimmed.charCodeAt(nextIdx))) {
      nextIdx += 1;
    }

    const piece = trimmed.slice(start, end).trim();
    if (piece) {
      sentences.push(piece);
    }
    start = nextIdx;
    i = nextIdx - 1;
  }

  if (start < len) {
    const rest = trimmed.slice(start).trim();
    if (rest) sentences.push(rest);
  }

  return sentences.length > 0 ? sentences : [trimmed];
}

export function splitPostIntoSentences(text: string): ArchiveSentence[] {
  if (!text) return [];

  const normalized = text.includes("\r") ? text.replace(NORMALIZE_CRLF_RE, "\n") : text;
  const rawParagraphs = normalized.split(PARAGRAPH_SPLIT_RE);

  const result: ArchiveSentence[] = [];
  let globalIndex = 0;
  let paragraphIndex = 0;

  for (let pIdx = 0; pIdx < rawParagraphs.length; pIdx += 1) {
    const rawParagraph = rawParagraphs[pIdx].trim();
    if (!rawParagraph) continue;
    const curParagraphIndex = paragraphIndex++;

    const rawLines = rawParagraph.split("\n");
    const lines: string[] = [];
    let allQuoted = true;
    for (let li = 0; li < rawLines.length; li += 1) {
      const l = rawLines[li].trim();
      if (!l) continue;
      lines.push(l);
      if (l.charCodeAt(0) !== 62) allQuoted = false; // '>'
    }
    if (lines.length === 0) continue;

    if (allQuoted) {
      const strippedParts: string[] = [];
      for (let li = 0; li < lines.length; li += 1) {
        const s = lines[li].replace(QUOTE_PREFIX_RE, "").trim();
        if (s) strippedParts.push(s);
      }
      const stripped = strippedParts.join(" ");
      if (!stripped) continue;

      const isHeader =
        QUOTE_HEADER_BRACKET_RE.test(stripped) || QUOTE_HEADER_WROTE_RE.test(stripped);

      if (isHeader) {
        result.push({
          index: globalIndex++,
          text: stripped.replace(EDGE_BRACKETS_RE, ""),
          isQuote: true,
          isQuoteHeader: true,
          paragraphIndex: curParagraphIndex,
        });
        continue;
      }

      const sents = splitParagraphSentences(stripped);
      for (let si = 0; si < sents.length; si += 1) {
        result.push({
          index: globalIndex++,
          text: sents[si],
          isQuote: true,
          isQuoteHeader: false,
          paragraphIndex: curParagraphIndex,
        });
      }
      continue;
    }

    const nonQuoteLines: string[] = [];
    for (let li = 0; li < lines.length; li += 1) {
      if (lines[li].charCodeAt(0) !== 62) nonQuoteLines.push(lines[li]);
    }
    const joined = nonQuoteLines.join(" ").replace(MULTI_WS_RE, " ").trim();

    if (!joined) {
      const fallbackParts: string[] = [];
      for (let li = 0; li < lines.length; li += 1) {
        fallbackParts.push(lines[li].replace(QUOTE_PREFIX_RE, "").trim());
      }
      const fallbackQuote = fallbackParts.join(" ").trim();
      if (fallbackQuote) {
        const sents = splitParagraphSentences(fallbackQuote);
        for (let si = 0; si < sents.length; si += 1) {
          result.push({
            index: globalIndex++,
            text: sents[si],
            isQuote: true,
            isQuoteHeader: false,
            paragraphIndex: curParagraphIndex,
          });
        }
      }
      continue;
    }

    const sents = splitParagraphSentences(joined);
    for (let si = 0; si < sents.length; si += 1) {
      result.push({
        index: globalIndex++,
        text: sents[si],
        isQuote: false,
        isQuoteHeader: false,
        paragraphIndex: curParagraphIndex,
      });
    }
  }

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

interface ArchiveSearchCacheEntry {
  idRef: string | undefined;
  authorRef: string | undefined;
  platformRef: string | undefined;
  titleRef: string | undefined;
  tsUtcRef: string | undefined;
  tsBjRef: string | undefined;
  textRef: string | undefined;
  tagsRef: ArchiveTag[] | undefined;
  tagsSnap: readonly ArchiveTag[];
  idLower: string;
  titleLower: string;
  searchable: string;
  bgLo: number;
  bgHi: number;
  tsIso: boolean;
}

const ARCHIVE_SEARCH_CACHE = new WeakMap<ArchiveEntry, ArchiveSearchCacheEntry>();
const FIXED_ISO_UTC_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function computeBigramMask(s: string): [number, number] {
  let lo = 0;
  let hi = 0;
  const len = s.length;
  for (let i = 0; i + 1 < len; i += 1) {
    const c1 = s.charCodeAt(i);
    const c2 = s.charCodeAt(i + 1);
    const bit = ((c1 * 31 + c2) & 63);
    if (bit < 32) {
      lo |= 1 << bit;
    } else {
      hi |= 1 << (bit - 32);
    }
  }
  return [lo, hi];
}

function getArchiveSearchEntry(item: ArchiveEntry): ArchiveSearchCacheEntry {
  const tagsArr = Array.isArray(item.tags) ? item.tags : undefined;
  const tagsLen = tagsArr ? tagsArr.length : 0;
  const cached = ARCHIVE_SEARCH_CACHE.get(item);
  if (
    cached &&
    cached.idRef === item.id &&
    cached.authorRef === item.author &&
    cached.platformRef === item.sourcePlatform &&
    cached.titleRef === item.threadTitle &&
    cached.tsUtcRef === item.timestampUtc &&
    cached.tsBjRef === item.timestampBeijing &&
    cached.textRef === item.text &&
    cached.tagsRef === tagsArr &&
    cached.tagsSnap.length === tagsLen
  ) {
    let sameTags = true;
    for (let k = 0; k < tagsLen; k += 1) {
      if (cached.tagsSnap[k] !== tagsArr![k]) {
        sameTags = false;
        break;
      }
    }
    if (sameTags) return cached;
  }
  const idLower = (item.id ?? "").toLowerCase();
  const titleLower = (item.threadTitle ?? "").toLowerCase();
  const searchable = `${idLower} ${(item.author ?? "").toLowerCase()} ${(item.sourcePlatform ?? "").toLowerCase()} ${titleLower} ${(item.timestampUtc ?? "").toLowerCase()} ${(item.timestampBeijing ?? "").toLowerCase()} ${tagsArr ? tagsArr.join(" ").toLowerCase() : ""} ${(item.text ?? "").toLowerCase()}`;
  const [bgLo, bgHi] = computeBigramMask(searchable);
  const entry: ArchiveSearchCacheEntry = {
    idRef: item.id,
    authorRef: item.author,
    platformRef: item.sourcePlatform,
    titleRef: item.threadTitle,
    tsUtcRef: item.timestampUtc,
    tsBjRef: item.timestampBeijing,
    textRef: item.text,
    tagsRef: tagsArr,
    tagsSnap: tagsArr ? tagsArr.slice() : [],
    idLower,
    titleLower,
    searchable,
    bgLo,
    bgHi,
    tsIso: FIXED_ISO_UTC_TS_RE.test(item.timestampUtc ?? ""),
  };
  ARCHIVE_SEARCH_CACHE.set(item, entry);
  return entry;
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

  const filter = options.filter;
  const tag = options.tag;
  const hasTerms = terms.length > 0;
  let qLo = 0;
  let qHi = 0;
  if (hasTerms) {
    for (let ti = 0; ti < terms.length; ti += 1) {
      const [tLo, tHi] = computeBigramMask(terms[ti]);
      qLo |= tLo;
      qHi |= tHi;
    }
  }
  const decorated: Array<{
    item: ArchiveEntry;
    exact: number;
    titleHit: number;
    ts: string;
    tsIso: boolean;
  }> = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (filter === "satoshi") {
      if (!(item.isSatoshi && item.source === "bitcointalk")) continue;
    } else if (filter === "email") {
      if (item.source !== "email") continue;
    } else if (filter === "debates") {
      if (!item.isKeyDebate) continue;
    } else if (filter === "duels") {
      if (!item.duelPartnerId) continue;
    }

    if (tag) {
      const itemTags = Array.isArray(item.tags) ? item.tags : null;
      if (!itemTags || !itemTags.includes(tag)) continue;
    }

    if (hasTerms) {
      const idx = getArchiveSearchEntry(item);
      if ((idx.bgLo & qLo) !== qLo || (idx.bgHi & qHi) !== qHi) continue;
      let matched = true;
      for (let ti = 0; ti < terms.length; ti += 1) {
        if (!idx.searchable.includes(terms[ti])) {
          matched = false;
          break;
        }
      }
      if (!matched) continue;
      decorated.push({
        item,
        exact: idx.idLower === normalizedQuery ? 1 : 0,
        titleHit: idx.titleLower.includes(normalizedQuery) ? 1 : 0,
        ts: item.timestampUtc ?? "",
        tsIso: idx.tsIso,
      });
    } else {
      const ts = item.timestampUtc ?? "";
      decorated.push({
        item,
        exact: 0,
        titleHit: 0,
        ts,
        tsIso: FIXED_ISO_UTC_TS_RE.test(ts),
      });
    }
  }

  decorated.sort((a, b) => {
    if (normalizedQuery) {
      if (a.exact !== b.exact) return b.exact - a.exact;
      if (a.titleHit !== b.titleHit) return b.titleHit - a.titleHit;
    }

    if (a.item.featured !== b.item.featured) return a.item.featured ? -1 : 1;
    if (a.item.isSatoshi !== b.item.isSatoshi) return a.item.isSatoshi ? -1 : 1;

    if (a.tsIso && b.tsIso) {
      return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0;
    }
    return a.ts.localeCompare(b.ts);
  });

  const out = new Array<ArchiveEntry>(decorated.length);
  for (let i = 0; i < decorated.length; i += 1) {
    out[i] = decorated[i].item;
  }
  return out;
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
