export interface SatoshiForensicsData {
  generatedAt: string;
  verifiedCount: number;
  breakdown: {
    bitcointalk: number;
    p2pfoundation: number;
    email: number;
  };
  disputedOutlier: {
    id: string;
    timestampUtc: string;
    excerpt: string;
    reasonEn: string;
    reasonZh: string;
  };
  hourlyUtc: Array<{
    hour: number;
    count: number;
    sampleIds: string[];
  }>;
  silenceWindowUtc: {
    startHour: number;
    endHour: number;
  };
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

export type WarRoomPhase =
  | "detect"
  | "alert"
  | "patch"
  | "freeze"
  | "commit"
  | "reorg";

export interface OverflowWarRoomEvent {
  id: string;
  archiveId: string;
  source: "bitcointalk" | "email";
  author: string;
  isSatoshi: boolean;
  timestampUtc: string;
  timestampBeijing: string;
  elapsedMinutes: number;
  phase: WarRoomPhase;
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

export interface ForensicsCardOptions {
  data: SatoshiForensicsData;
  tzOffset: number;
  tzLabel: string;
  lang: "zh" | "en";
}

export interface WarRoomCardOptions {
  data: OverflowWarRoomData;
  selectedEvent: OverflowWarRoomEvent;
  lang: "zh" | "en";
}

export interface RenderedCardOutput {
  dataUrl: string;
  width: number;
  height: number;
}

export const CARD_WIDTH = 1600;
export const CARD_HEIGHT = 900;

export const INT64_MAX = BigInt("9223372036854775807"); // 0x7FFFFFFFFFFFFFFF
export const INT64_MIN = BigInt("-9223372036854775808");
export const MAX_MONEY_SATS = BigInt("2100000000000000"); // 21,000,000 BTC
export const BLOCK_74638_OUTPUT_SATS = BigInt("0x7ffffffffff85ee0"); // 9,223,372,036,854,275,808 sats (lfm msg9494)
export const BLOCK_74638_INPUT_SATS = BigInt("50000000"); // 0.50 BTC input
const ZERO_BIGINT = BigInt(0);
const SATS_PER_BTC = BigInt("100000000");

const PALETTE = {
  bg: "#0F141C",
  grid: "rgba(148, 163, 184, 0.045)",
  cardBg: "#161D29",
  insetBg: "#101621",
  codeBg: "#0B1017",
  border: "#2B374A",
  accentOrange: "#F7931A",
  accentAmber: "#F9BA56",
  crimson: "#F87171",
  crimsonBg: "rgba(239, 68, 68, 0.14)",
  crimsonBorder: "rgba(248, 113, 113, 0.45)",
  emerald: "#34D399",
  emeraldBg: "rgba(16, 185, 129, 0.12)",
  textPrimary: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#8B9BB4",
  textSubtle: "#64748B",
} as const;

const SANS_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
const MONO_FONT =
  '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';

const WATERMARK_LEFT =
  "Source: Bitcointalk / Cypherpunks  |  Archive: @bhbtc1337 · bhbtc.xyz";

/**
 * Pure BigInt sats-to-BTC string formatter with exact 8 decimal digits.
 * Avoids IEEE-754 precision loss above Number.MAX_SAFE_INTEGER.
 */
export function formatSatsToBtc(sats: bigint): string {
  const negative = sats < ZERO_BIGINT;
  const abs = negative ? -sats : sats;
  const whole = abs / SATS_PER_BTC;
  const frac = abs % SATS_PER_BTC;
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fracStr = frac.toString().padStart(8, "0");
  return `${negative ? "-" : ""}${wholeStr}.${fracStr}`;
}

export function formatSatsInteger(sats: bigint): string {
  const negative = sats < ZERO_BIGINT;
  const abs = negative ? -sats : sats;
  const digits = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${digits}`;
}

export function toHex64(value: bigint): string {
  return `0x${BigInt.asUintN(64, value).toString(16).toUpperCase().padStart(16, "0")}`;
}

export interface OverflowSimulationResult {
  aSats: bigint;
  bSats: bigint;
  rawUnsignedSum: bigint;
  rawUnsignedHex: string;
  wrappedSignedSats: bigint;
  wrappedSignedHex: string;
  wrappedNegative: boolean;
  exceedsMaxMoney: boolean;
  aNonNegative: boolean;
  bNonNegative: boolean;
  v039Bypassed: boolean;
  v0310Rejected: boolean;
}

export function computeOverflowSimulation(
  aSats: bigint,
  bSats: bigint,
  inputSats: bigint = BLOCK_74638_INPUT_SATS
): OverflowSimulationResult {
  const rawUnsignedSum = aSats + bSats;
  const wrappedSignedSats = BigInt.asIntN(64, rawUnsignedSum);
  const wrappedNegative = wrappedSignedSats < ZERO_BIGINT;
  const aNonNegative = aSats >= ZERO_BIGINT;
  const bNonNegative = bSats >= ZERO_BIGINT;
  const exceedsMaxMoney =
    aSats > MAX_MONEY_SATS ||
    bSats > MAX_MONEY_SATS ||
    rawUnsignedSum > MAX_MONEY_SATS;

  // In Bitcoin v0.3.9:
  // 1) CheckTransaction checked each txout.nValue >= 0
  // 2) ConnectInputs summed outputs in signed int64 nValueOut and checked nValueOut > GetValueIn()
  // When signed sum wraps negative, nValueOut <= inputSats even though real minted BTC > 92B.
  const v039Bypassed =
    aNonNegative &&
    bNonNegative &&
    wrappedNegative &&
    wrappedSignedSats <= inputSats;

  const v0310Rejected =
    !aNonNegative ||
    !bNonNegative ||
    aSats > MAX_MONEY_SATS ||
    bSats > MAX_MONEY_SATS ||
    wrappedSignedSats < ZERO_BIGINT ||
    rawUnsignedSum > MAX_MONEY_SATS;

  return {
    aSats,
    bSats,
    rawUnsignedSum,
    rawUnsignedHex: toHex64(rawUnsignedSum),
    wrappedSignedSats,
    wrappedSignedHex: toHex64(wrappedSignedSats),
    wrappedNegative,
    exceedsMaxMoney,
    aNonNegative,
    bNonNegative,
    v039Bypassed,
    v0310Rejected,
  };
}

/**
 * Deep-link jump to `#archive?id=<archiveId>` with guaranteed hashchange dispatch + smooth scroll.
 */
export function navigateToArchiveId(archiveId: string): void {
  if (typeof window === "undefined") return;
  const targetHash = `#archive?id=${encodeURIComponent(archiveId)}`;
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  } else {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  const el = document.getElementById("archive");
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function formatUtcTimeShort(isoUtc: string): string {
  const m = isoUtc.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return m ? `${m[1]} ${m[2]} UTC` : isoUtc;
}

export function formatHourPad(hour: number): string {
  return `${((hour % 24) + 24) % 24}`.padStart(2, "0");
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawObsidianFrame(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < CARD_WIDTH; x += 40) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, CARD_HEIGHT);
  }
  for (let y = 40; y < CARD_HEIGHT; y += 40) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(CARD_WIDTH, y + 0.5);
  }
  ctx.stroke();

  // Corner registration marks
  ctx.strokeStyle = "rgba(247, 147, 26, 0.25)";
  ctx.lineWidth = 1.5;
  const corners = [
    [22, 22, 1, 1],
    [CARD_WIDTH - 22, 22, -1, 1],
    [22, CARD_HEIGHT - 22, 1, -1],
    [CARD_WIDTH - 22, CARD_HEIGHT - 22, -1, -1],
  ] as const;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 14);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 14, cy);
    ctx.stroke();
  }

  // Main obsidian card container
  const cardX = 48;
  const cardY = 40;
  const cardW = CARD_WIDTH - cardX * 2;
  const cardH = CARD_HEIGHT - cardY * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = PALETTE.cardBg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = PALETTE.accentOrange;
  ctx.fillRect(cardX, cardY, cardW, 8);
  ctx.restore();

  drawRoundedRect(ctx, cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1, 16);
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  innerX: number,
  innerRight: number,
  rightStamp: string
) {
  const footerDividerY = 800;
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footerDividerY + 0.5);
  ctx.lineTo(innerRight, footerDividerY + 0.5);
  ctx.stroke();

  const centerY = 830;
  ctx.textBaseline = "middle";
  ctx.font = `500 15px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(WATERMARK_LEFT, innerX, centerY);

  const stampW = ctx.measureText(rightStamp).width;
  ctx.fillStyle = PALETTE.textSubtle;
  ctx.fillText(rightStamp, innerRight - stampW, centerY);
}

/**
 * Character-aware mixed CJK + Latin wrapper so canvas text never overflows.
 */
export function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  maxLines?: number
): { lines: string[]; truncated: boolean } {
  const normalized = rawText.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized || maxWidth <= 0) {
    return { lines: [], truncated: false };
  }

  const tokenRegex =
    /[A-Za-z0-9_.'’:/@#+()-]+|\s+|[^\sA-Za-z0-9_.'’:/@#+()-]/g;
  const tokens = normalized.match(tokenRegex) ?? [normalized];
  const lines: string[] = [];
  let current = "";
  let truncated = false;

  const pushLine = (line: string) => {
    lines.push(line.trimEnd());
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!current && /^\s+$/.test(token)) continue;

    const candidate = current + token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current.trim().length > 0) {
      pushLine(current);
      current = "";
      if (maxLines && lines.length >= maxLines) {
        truncated = true;
        break;
      }
      if (/^\s+$/.test(token)) continue;
      if (ctx.measureText(token).width <= maxWidth) {
        current = token;
        continue;
      }
    }

    for (const ch of Array.from(token)) {
      const next = current + ch;
      if (current && ctx.measureText(next).width > maxWidth) {
        pushLine(current);
        current = ch;
        if (maxLines && lines.length >= maxLines) {
          truncated = true;
          break;
        }
      } else {
        current = next;
      }
    }
    if (truncated) break;
  }

  if (!truncated && current.trim().length > 0) {
    if (maxLines && lines.length >= maxLines) {
      truncated = true;
    } else {
      pushLine(current);
    }
  }

  if (truncated && lines.length > 0) {
    const ellipsis = "…";
    let last = lines[lines.length - 1].replace(/[ ,;:\-]+$/, "");
    while (
      last.length > 1 &&
      ctx.measureText(last + ellipsis).width > maxWidth
    ) {
      last = Array.from(last).slice(0, -1).join("");
    }
    lines[lines.length - 1] = `${last}${ellipsis}`;
  }

  return { lines, truncated };
}

export function renderForensicsCard(
  canvas: HTMLCanvasElement,
  options: ForensicsCardOptions
): RenderedCardOutput {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  const { data, tzOffset, tzLabel, lang } = options;
  drawObsidianFrame(ctx);

  const innerX = 96;
  const innerRight = CARD_WIDTH - 96;
  const contentW = innerRight - innerX;

  // Header row
  const headerY = 74;
  ctx.font = `600 14px ${MONO_FONT}`;
  const eyebrow = "SATOSHI FORENSICS LAB · 2008–2010";
  const eyebrowW = ctx.measureText(eyebrow).width + 26;
  drawRoundedRect(ctx, innerX, headerY, eyebrowW, 30, 6);
  ctx.fillStyle = "rgba(247, 147, 26, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(247, 147, 26, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  ctx.fillText(eyebrow, innerX + 13, headerY + 15.5);

  // Right timezone pill
  const tzSign = tzOffset >= 0 ? `+${tzOffset}` : `${tzOffset}`;
  const tzPillText = `${tzLabel.toUpperCase()} (UTC${tzSign})  ·  ${data.verifiedCount} VERIFIED`;
  const tzPillW = ctx.measureText(tzPillText).width + 26;
  drawRoundedRect(ctx, innerRight - tzPillW, headerY, tzPillW, 30, 6);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText(tzPillText, innerRight - tzPillW + 13, headerY + 15.5);

  // Title & subtitle
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 30px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textPrimary;
  const titleText =
    lang === "zh"
      ? "中本聪 24 小时作息法医图谱与双空格文本指纹"
      : "Satoshi Nakamoto 24-Hour Activity Profile & Stylometry";
  ctx.fillText(titleText, innerX, 144);

  ctx.font = `400 17px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  const subText =
    lang === "zh"
      ? `基于 ${data.verifiedCount} 条 2008–2010 核实原档（${data.breakdown.bitcointalk} 论坛 + ${data.breakdown.p2pfoundation} P2P + ${data.breakdown.email} 邮件），已隔离 2014 争议孤例。`
      : `${data.verifiedCount} verified 2008–2010 messages (${data.breakdown.bitcointalk} Bitcointalk + ${data.breakdown.p2pfoundation} P2P + ${data.breakdown.email} Emails); disputed 2014 outlier isolated.`;
  ctx.fillText(subText, innerX, 176);

  // Divider
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, 198.5);
  ctx.lineTo(innerRight, 198.5);
  ctx.stroke();

  // Left panel: 24-hour shifted histogram
  const leftX = innerX;
  const leftY = 218;
  const leftW = 884;
  const leftH = 562;

  drawRoundedRect(ctx, leftX, leftY, leftW, leftH, 12);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  const shiftedSilenceStart = (data.silenceWindowUtc.startHour + tzOffset + 24) % 24;
  const shiftedSilenceEnd = (data.silenceWindowUtc.endHour + tzOffset + 24) % 24;
  const silenceRangeLabel = `${formatHourPad(shiftedSilenceStart)}:00–${formatHourPad(shiftedSilenceEnd)}:59`;

  ctx.textBaseline = "middle";
  ctx.font = `600 16px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(
    lang === "zh"
      ? `按 ${tzLabel} (UTC${tzSign}) 换算的 24 小时发帖分布`
      : `24-Hour Posting Distribution Shifted to ${tzLabel} (UTC${tzSign})`,
    leftX + 24,
    leftY + 30
  );

  ctx.font = `500 13px ${MONO_FONT}`;
  const silenceBadge =
    lang === "zh"
      ? `5h 静默窗 -> ${silenceRangeLabel}`
      : `5h SILENCE -> ${silenceRangeLabel}`;
  const silenceBadgeW = ctx.measureText(silenceBadge).width + 20;
  drawRoundedRect(
    ctx,
    leftX + leftW - silenceBadgeW - 24,
    leftY + 17,
    silenceBadgeW,
    26,
    5
  );
  ctx.fillStyle = "rgba(247, 147, 26, 0.14)";
  ctx.fill();
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.fillText(
    silenceBadge,
    leftX + leftW - silenceBadgeW - 14,
    leftY + 30.5
  );

  // Build shifted 24h array indexed by localHour 0..23
  const byUtc = new Map<number, { hour: number; count: number; sampleIds: string[] }>();
  for (const row of data.hourlyUtc) {
    byUtc.set(row.hour, row);
  }
  const shiftedHours = Array.from({ length: 24 }, (_, localHour) => {
    const utcHour = (localHour - tzOffset + 48) % 24;
    const item = byUtc.get(utcHour) ?? { hour: utcHour, count: 0, sampleIds: [] };
    return {
      localHour,
      utcHour,
      count: item.count,
      isBreach: utcHour === 9,
      isSilence:
        utcHour >= data.silenceWindowUtc.startHour &&
        utcHour <= data.silenceWindowUtc.endHour,
    };
  });

  const maxCount = Math.max(1, ...shiftedHours.map((h) => h.count));
  const chartX = leftX + 48;
  const chartY = leftY + 68;
  const chartW = leftW - 76;
  const chartH = 352;
  const slotW = chartW / 24;

  // Shaded 00:00–07:00 local sleep hypothesis band
  const sleepBandW = slotW * 7;
  drawRoundedRect(ctx, chartX, chartY, sleepBandW, chartH, 6);
  ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = `500 12px ${MONO_FONT}`;
  ctx.fillStyle = "#7DD3FC";
  ctx.textBaseline = "top";
  ctx.fillText(
    lang === "zh" ? "当地 00:00–07:00 睡眠带" : "00:00–07:00 LOCAL SLEEP",
    chartX + 10,
    chartY + 10
  );

  // Horizontal gridlines & Y ticks
  ctx.font = `400 12px ${MONO_FONT}`;
  ctx.textBaseline = "middle";
  for (let step = 0; step <= 4; step += 1) {
    const ratio = step / 4;
    const y = chartY + chartH - ratio * chartH;
    const val = Math.round(maxCount * ratio);
    ctx.strokeStyle =
      step === 0 ? PALETTE.border : "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartX, y + 0.5);
    ctx.lineTo(chartX + chartW, y + 0.5);
    ctx.stroke();

    ctx.fillStyle = PALETTE.textSubtle;
    const label = String(val);
    const lw = ctx.measureText(label).width;
    ctx.fillText(label, chartX - lw - 10, y);
  }

  // Draw 24 bars
  const barW = Math.max(14, Math.floor(slotW * 0.64));
  let breachCenterX = chartX;
  let breachTopY = chartY + chartH;

  for (const item of shiftedHours) {
    const cx = chartX + item.localHour * slotW + slotW / 2;
    const bx = cx - barW / 2;
    const rawH = item.count > 0 ? (item.count / maxCount) * chartH : 0;
    const bh = item.isBreach
      ? Math.max(20, rawH)
      : item.count > 0
        ? Math.max(6, rawH)
        : 0;
    const by = chartY + chartH - bh;

    if (bh > 0) {
      drawRoundedRect(ctx, bx, by, barW, bh, 4);
      ctx.fillStyle = item.isBreach ? PALETTE.accentOrange : "#475B77";
      ctx.fill();

      if (item.isBreach) {
        breachCenterX = cx;
        breachTopY = by;
      }
    } else if (item.isSilence) {
      // Hairline floor tick showing zero posts in silence window
      ctx.fillStyle = "rgba(247, 147, 26, 0.35)";
      ctx.fillRect(bx, chartY + chartH - 3, barW, 3);
    }

    // X-axis local hour label (every 2 hours)
    if (item.localHour % 2 === 0) {
      ctx.font = `500 12px ${MONO_FONT}`;
      ctx.fillStyle = item.isBreach ? PALETTE.accentAmber : PALETTE.textMuted;
      ctx.textBaseline = "top";
      const lbl = formatHourPad(item.localHour);
      const lw = ctx.measureText(lbl).width;
      ctx.fillText(lbl, cx - lw / 2, chartY + chartH + 10);
    }
  }

  // Callout tag pointing to the lone 09:08 UTC breach bar
  const tagText = "09:08 UTC · 1 POST (WIKILEAKS)";
  ctx.font = `600 12px ${MONO_FONT}`;
  const tagW = ctx.measureText(tagText).width + 18;
  const tagX = Math.max(
    chartX + 8,
    Math.min(chartX + chartW - tagW - 8, breachCenterX - tagW / 2)
  );
  const tagY = Math.max(chartY + 38, breachTopY - 48);

  ctx.strokeStyle = PALETTE.accentOrange;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(breachCenterX, breachTopY - 2);
  ctx.lineTo(breachCenterX, tagY + 26);
  ctx.stroke();

  drawRoundedRect(ctx, tagX, tagY, tagW, 26, 5);
  ctx.fillStyle = "rgba(247, 147, 26, 0.18)";
  ctx.fill();
  ctx.strokeStyle = PALETTE.accentOrange;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  ctx.fillText(tagText, tagX + 9, tagY + 13.5);

  // Left panel bottom summary strip
  const noteY = leftY + 474;
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX + 24, noteY);
  ctx.lineTo(leftX + leftW - 24, noteY);
  ctx.stroke();

  ctx.textBaseline = "top";
  ctx.font = `500 14px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textSecondary;
  const leftSummary1 =
    lang === "zh"
      ? `绝对静默窗口：07:00–11:59 UTC（07/08/10/11 点均为 0 帖），仅在 2010-12-05 09:08 UTC 破例 1 次。`
      : `Dead silence: 07:00–11:59 UTC (0 posts at 07/08/10/11h), broken once at 09:08:08 UTC on 2010-12-05.`;
  ctx.fillText(leftSummary1, leftX + 24, noteY + 18);

  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  const leftSummary2 = `UTC 07–11 -> ${tzLabel} ${silenceRangeLabel}  |  Excluded outlier: ${data.disputedOutlier.id} (${data.disputedOutlier.timestampUtc.slice(0, 10)})`;
  ctx.fillText(leftSummary2, leftX + 24, noteY + 48);

  // Right Column: Top Breach Callout + Bottom Stylometry
  const rightX = leftX + leftW + 24;
  const rightW = contentW - leftW - 24;

  // Right Top Card: 09:08:08 UTC Sleep Breach
  const breachCardY = 218;
  const breachCardH = 232;
  drawRoundedRect(ctx, rightX, breachCardY, rightW, breachCardH, 12);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, rightX, breachCardY, rightW, breachCardH, 12);
  ctx.clip();
  ctx.fillStyle = PALETTE.accentOrange;
  ctx.fillRect(rightX, breachCardY, 4, breachCardH);
  ctx.restore();

  ctx.textBaseline = "top";
  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentOrange;
  ctx.fillText(
    `LONE 09:08:08 UTC BREACH · ${data.sleepBreach.timestampUtc.slice(0, 10)}`,
    rightX + 22,
    breachCardY + 18
  );

  ctx.font = `600 16px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(
    lang === "zh"
      ? `维基解密风波破例发帖 · 距最后公开发言仅 ${data.sleepBreach.daysBeforeFinalPost} 天`
      : `WikiLeaks Thread Breach · ${data.sleepBreach.daysBeforeFinalPost} Days Before Final Post`,
    rightX + 22,
    breachCardY + 44
  );

  ctx.font = `500 17px ${SANS_FONT}`;
  ctx.fillStyle = "#FFF7E8";
  const quoteWrapped = wrapCanvasText(
    ctx,
    `"${data.sleepBreach.quote}"`,
    rightW - 44,
    4
  );
  quoteWrapped.lines.forEach((line, idx) => {
    ctx.fillText(line, rightX + 22, breachCardY + 78 + idx * 26);
  });

  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(
    `Reply to ${data.sleepBreach.challengerAuthor}  ·  #${data.sleepBreach.id}`,
    rightX + 22,
    breachCardY + breachCardH - 30
  );

  // Right Bottom Card: Double-Space Stylometry + UK/US Spelling
  const styloCardY = breachCardY + breachCardH + 18;
  const styloCardH = 312;
  drawRoundedRect(ctx, rightX, styloCardY, rightW, styloCardH, 12);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.fillText(
    lang === "zh"
      ? "句号后双空格指纹 · DOUBLE-SPACE STYLOMETRY"
      : "DOUBLE-SPACE AFTER PERIOD STYLOMETRY",
    rightX + 22,
    styloCardY + 18
  );

  const ds = data.stylometry.doubleSpace;
  const bars = [
    {
      label: lang === "zh" ? "中本聪论坛原帖" : "Satoshi Forum",
      percent: ds.satoshiForum.percent,
      counts: `${ds.satoshiForum.doubleCount}/${ds.satoshiForum.doubleCount + ds.satoshiForum.singleCount}`,
      color: PALETTE.accentOrange,
    },
    {
      label: lang === "zh" ? "中本聪早期邮件" : "Satoshi Emails",
      percent: ds.satoshiEmail.percent,
      counts: `${ds.satoshiEmail.doubleCount}/${ds.satoshiEmail.doubleCount + ds.satoshiEmail.singleCount}`,
      color: PALETTE.accentAmber,
    },
    {
      label: lang === "zh" ? "同期早期坛友" : "Early Peers",
      percent: ds.earlyPeers.percent,
      counts: `${ds.earlyPeers.doubleCount}/${ds.earlyPeers.doubleCount + ds.earlyPeers.singleCount}`,
      color: "#64748B",
    },
  ];

  const trackW = rightW - 44;
  bars.forEach((bar, idx) => {
    const rowY = styloCardY + 52 + idx * 54;
    ctx.font = `500 14px ${SANS_FONT}`;
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.fillText(bar.label, rightX + 22, rowY);

    ctx.font = `600 14px ${MONO_FONT}`;
    const pctText = `${bar.percent.toFixed(1)}% (${bar.counts})`;
    const pctW = ctx.measureText(pctText).width;
    ctx.fillStyle = idx < 2 ? PALETTE.textPrimary : PALETTE.textMuted;
    ctx.fillText(pctText, rightX + rightW - 22 - pctW, rowY);

    // Track
    const barY = rowY + 24;
    drawRoundedRect(ctx, rightX + 22, barY, trackW, 12, 6);
    ctx.fillStyle = "#1E293B";
    ctx.fill();

    // Fill
    const fillW = Math.max(8, (Math.min(100, bar.percent) / 100) * trackW);
    drawRoundedRect(ctx, rightX + 22, barY, fillW, 12, 6);
    ctx.fillStyle = bar.color;
    ctx.fill();
  });

  // UK + US spelling summary
  const spellDividerY = styloCardY + 224;
  ctx.strokeStyle = PALETTE.border;
  ctx.beginPath();
  ctx.moveTo(rightX + 22, spellDividerY + 0.5);
  ctx.lineTo(rightX + rightW - 22, spellDividerY + 0.5);
  ctx.stroke();

  ctx.font = `600 12px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText("MIXED UK + US SPELLING LEDGER", rightX + 22, spellDividerY + 14);

  const highlightedSpellings = [
    ...data.stylometry.spellingLedger.filter((r) => r.ukCount > 0 && r.usCount > 0),
    ...data.stylometry.spellingLedger.filter((r) => !(r.ukCount > 0 && r.usCount > 0)),
  ].slice(0, 6);
  const spellingSummary = highlightedSpellings
    .map((row) =>
      row.usCount > 0 && row.ukCount > 0
        ? `${row.uk}(${row.ukCount})/${row.us}(${row.usCount})`
        : row.ukCount > 0
          ? `${row.uk}(${row.ukCount})`
          : `${row.us}(${row.usCount})`
    )
    .join(" · ");

  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textSecondary;
  const spellWrapped = wrapCanvasText(ctx, spellingSummary, rightW - 44, 2);
  spellWrapped.lines.forEach((line, idx) => {
    ctx.fillText(line, rightX + 22, spellDividerY + 38 + idx * 20);
  });

  drawFooter(
    ctx,
    innerX,
    innerRight,
    `SATOSHI FORENSICS · ${data.verifiedCount} VERIFIED RECORDS`
  );

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  };
}

const PHASE_ORDER: WarRoomPhase[] = [
  "detect",
  "alert",
  "patch",
  "freeze",
  "commit",
  "reorg",
];

const PHASE_LABELS: Record<WarRoomPhase, { zh: string; en: string }> = {
  detect: { zh: "发现漏洞", en: "DETECT" },
  alert: { zh: "全网告警", en: "ALERT" },
  patch: { zh: "首版补丁", en: "PATCH" },
  freeze: { zh: "暂停挖矿", en: "FREEZE" },
  commit: { zh: "提交 SVN", en: "COMMIT" },
  reorg: { zh: "主链反超", en: "REORG" },
};

export function renderWarRoomCard(
  canvas: HTMLCanvasElement,
  options: WarRoomCardOptions
): RenderedCardOutput {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  const { data, selectedEvent, lang } = options;
  const sim = computeOverflowSimulation(
    BLOCK_74638_OUTPUT_SATS,
    BLOCK_74638_OUTPUT_SATS
  );

  drawObsidianFrame(ctx);

  const innerX = 96;
  const innerRight = CARD_WIDTH - 96;
  const contentW = innerRight - innerX;

  // Header row
  const headerY = 74;
  ctx.font = `600 14px ${MONO_FONT}`;
  const eyebrow = `${data.incident.cve}  ·  ${data.incident.dateUtc}  ·  BITCOIN DAY ${data.incident.bitcoinDay}`;
  const eyebrowW = ctx.measureText(eyebrow).width + 26;
  drawRoundedRect(ctx, innerX, headerY, eyebrowW, 30, 6);
  ctx.fillStyle = "rgba(247, 147, 26, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(247, 147, 26, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  ctx.fillText(eyebrow, innerX + 13, headerY + 15.5);

  const rightPill = `BLOCK #${data.incident.badBlockHeight}  ·  184.46B BTC CREATED`;
  const rightPillW = ctx.measureText(rightPill).width + 26;
  drawRoundedRect(ctx, innerRight - rightPillW, headerY, rightPillW, 30, 6);
  ctx.fillStyle = PALETTE.crimsonBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.crimsonBorder;
  ctx.stroke();
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText(rightPill, innerRight - rightPillW + 13, headerY + 15.5);

  // Title & subtitle
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 30px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(
    lang === "zh"
      ? "2010 年 8 月 15 日 1844 亿枚比特币溢出战情回放"
      : "Aug 15, 2010: The 184B BTC Overflow Incident War Room",
    innerX,
    144
  );

  ctx.font = `400 17px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(
    lang === "zh"
      ? `从 19:04Z 发现异常到 21:40Z 提交 SVN rev ${data.incident.svnRevision} 仅用 ${data.incident.patchDurationLabel}，重演有符号 64 位整数回绕与分叉反超。`
      : `Detected at 19:04Z to SVN rev ${data.incident.svnRevision} in ${data.incident.patchDurationLabel}: signed int64_t wraparound replay & honest-chain reorg.`,
    innerX,
    176
  );

  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, 198.5);
  ctx.lineTo(innerRight, 198.5);
  ctx.stroke();

  // Top 3 Telemetry Cards
  const stripY = 216;
  const stripH = 114;
  const cardGap = 20;
  const tileW = (contentW - cardGap * 2) / 3;

  // Tile 1: Overflow Wrap Math
  const t1X = innerX;
  drawRoundedRect(ctx, t1X, stripY, tileW, stripH, 10);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.crimsonBorder;
  ctx.stroke();
  ctx.textBaseline = "top";
  ctx.font = `600 12px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText("INT64_T SIGNED WRAP (BLOCK #74638)", t1X + 18, stripY + 14);
  ctx.font = `700 24px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText(
    `${formatSatsToBtc(sim.wrappedSignedSats)} BTC`,
    t1X + 18,
    stripY + 40
  );
  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(
    `2 × 0x7FFFFFFFFFF85EE0 -> ${sim.wrappedSignedHex}`,
    t1X + 18,
    stripY + 78
  );

  // Tile 2: Response Velocity
  const t2X = t1X + tileW + cardGap;
  drawRoundedRect(ctx, t2X, stripY, tileW, stripH, 10);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();
  ctx.font = `600 12px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.fillText("DETECT TO SVN PATCH", t2X + 18, stripY + 14);
  ctx.font = `700 26px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentOrange;
  ctx.fillText(data.incident.patchDurationLabel, t2X + 18, stripY + 38);
  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(
    `SVN rev ${data.incident.svnRevision}  ·  ${data.incident.satoshiPostCount} Satoshi posts / ${data.incident.totalTopicPosts} total`,
    t2X + 18,
    stripY + 78
  );

  // Tile 3: Chain Height Race
  const t3X = t2X + tileW + cardGap;
  drawRoundedRect(ctx, t3X, stripY, tileW, stripH, 10);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();
  ctx.font = `600 12px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText(
    `CHAIN HEIGHT RACE @ T+${selectedEvent.elapsedMinutes}m`,
    t3X + 18,
    stripY + 14
  );

  const baseHeight = data.incident.badBlockHeight - 1;
  const maxHeight = Math.max(
    data.incident.badBlockHeight + 55,
    ...data.events.map((ev) =>
      Math.max(ev.badChainHeight, ev.patchedChainHeight)
    ),
    selectedEvent.badChainHeight,
    selectedEvent.patchedChainHeight
  );
  const span = Math.max(1, maxHeight - baseHeight);
  const badRatio = Math.max(
    0.04,
    Math.min(1, (selectedEvent.badChainHeight - baseHeight) / span)
  );
  const patchRatio = Math.max(
    0.04,
    Math.min(1, (selectedEvent.patchedChainHeight - baseHeight) / span)
  );
  const overtaken =
    selectedEvent.patchedChainHeight > selectedEvent.badChainHeight;

  const raceBarW = tileW - 146;
  // Bad chain row
  ctx.font = `500 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText(`BAD  #${selectedEvent.badChainHeight}`, t3X + 18, stripY + 42);
  drawRoundedRect(ctx, t3X + 128, stripY + 45, raceBarW, 10, 5);
  ctx.fillStyle = "#1E293B";
  ctx.fill();
  drawRoundedRect(
    ctx,
    t3X + 128,
    stripY + 45,
    Math.max(8, raceBarW * badRatio),
    10,
    5
  );
  ctx.fillStyle = PALETTE.crimson;
  ctx.fill();

  // Patched chain row
  ctx.fillStyle = overtaken ? PALETTE.emerald : PALETTE.accentAmber;
  ctx.fillText(
    `FIX  #${selectedEvent.patchedChainHeight}`,
    t3X + 18,
    stripY + 74
  );
  drawRoundedRect(ctx, t3X + 128, stripY + 77, raceBarW, 10, 5);
  ctx.fillStyle = "#1E293B";
  ctx.fill();
  drawRoundedRect(
    ctx,
    t3X + 128,
    stripY + 77,
    Math.max(8, raceBarW * patchRatio),
    10,
    5
  );
  ctx.fillStyle = overtaken ? PALETTE.emerald : PALETTE.accentOrange;
  ctx.fill();

  // Main Split Body
  const bodyY = 348;
  const bodyH = 434;
  const leftW = 834;
  const rightW = contentW - leftW - 24;
  const rightX = innerX + leftW + 24;

  // Left: Active Dispatch Event Card
  drawRoundedRect(ctx, innerX, bodyY, leftW, bodyH, 12);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  // Author & phase pills
  ctx.textBaseline = "middle";
  ctx.font = `600 15px ${SANS_FONT}`;
  const authorW = ctx.measureText(selectedEvent.author).width + 38;
  drawRoundedRect(ctx, innerX + 24, bodyY + 22, authorW, 30, 6);
  ctx.fillStyle = selectedEvent.isSatoshi
    ? "rgba(247, 147, 26, 0.16)"
    : "rgba(148, 163, 184, 0.14)";
  ctx.fill();
  ctx.strokeStyle = selectedEvent.isSatoshi
    ? "rgba(247, 147, 26, 0.45)"
    : PALETTE.border;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(innerX + 38, bodyY + 37, 4, 0, Math.PI * 2);
  ctx.fillStyle = selectedEvent.isSatoshi
    ? PALETTE.accentOrange
    : PALETTE.textMuted;
  ctx.fill();
  ctx.fillStyle = selectedEvent.isSatoshi
    ? PALETTE.accentAmber
    : PALETTE.textPrimary;
  ctx.fillText(selectedEvent.author, innerX + 50, bodyY + 37.5);

  // Phase badge
  const phaseLabel = PHASE_LABELS[selectedEvent.phase][lang];
  ctx.font = `600 13px ${MONO_FONT}`;
  const phaseW = ctx.measureText(phaseLabel).width + 20;
  const phaseX = innerX + 24 + authorW + 12;
  drawRoundedRect(ctx, phaseX, bodyY + 24, phaseW, 26, 5);
  ctx.fillStyle = "#1E293B";
  ctx.fill();
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText(phaseLabel, phaseX + 10, bodyY + 37.5);

  // Elapsed + UTC stamp on right
  const timeStamp = `T+${selectedEvent.elapsedMinutes}m  ·  ${formatUtcTimeShort(selectedEvent.timestampUtc)}`;
  const tsW = ctx.measureText(timeStamp).width;
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.fillText(timeStamp, innerX + leftW - 24 - tsW, bodyY + 37.5);

  // Event Headline
  ctx.textBaseline = "top";
  ctx.font = `700 23px ${SANS_FONT}`;
  ctx.fillStyle = PALETTE.textPrimary;
  const headline =
    lang === "zh" ? selectedEvent.headlineZh : selectedEvent.headlineEn;
  const headWrapped = wrapCanvasText(ctx, headline, leftW - 48, 2);
  headWrapped.lines.forEach((line, idx) => {
    ctx.fillText(line, innerX + 24, bodyY + 72 + idx * 32);
  });

  // Divider below headline
  const evDivY = bodyY + 144;
  ctx.strokeStyle = PALETTE.border;
  ctx.beginPath();
  ctx.moveTo(innerX + 24, evDivY + 0.5);
  ctx.lineTo(innerX + leftW - 24, evDivY + 0.5);
  ctx.stroke();

  // Authentic excerpt with left accent bar
  const quoteY = evDivY + 22;
  ctx.font = `400 19px ${SANS_FONT}`;
  const excerptText = selectedEvent.excerpt || selectedEvent.fullText;
  const exWrapped = wrapCanvasText(ctx, excerptText, leftW - 72, 7);
  const exH = Math.max(40, exWrapped.lines.length * 30);

  drawRoundedRect(ctx, innerX + 24, quoteY + 2, 4, exH - 4, 2);
  ctx.fillStyle = selectedEvent.isSatoshi
    ? PALETTE.accentOrange
    : PALETTE.textSubtle;
  ctx.fill();

  ctx.fillStyle = PALETTE.textSecondary;
  exWrapped.lines.forEach((line, idx) => {
    ctx.fillText(line, innerX + 42, quoteY + idx * 30);
  });

  // Bottom archive reference
  ctx.font = `400 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(
    `#${selectedEvent.archiveId}  ·  ${selectedEvent.timestampBeijing}  ·  ${selectedEvent.source.toUpperCase()}`,
    innerX + 24,
    bodyY + bodyH - 30
  );

  // Right: Satoshi's 3-line C++ Fix + 6-phase timeline
  drawRoundedRect(ctx, rightX, bodyY, rightW, bodyH, 12);
  ctx.fillStyle = PALETTE.insetBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentOrange;
  ctx.fillText(
    "SATOSHI'S C++ PATCH · TOPIC823-MSG9530 (20:59Z)",
    rightX + 22,
    bodyY + 20
  );

  // Code box
  const codeX = rightX + 20;
  const codeY = bodyY + 48;
  const codeW = rightW - 40;
  const codeH = 244;
  drawRoundedRect(ctx, codeX, codeY, codeW, codeH, 8);
  ctx.fillStyle = PALETTE.codeBg;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  const patchLines: Array<{ text: string; added?: boolean }> = [
    { text: "int64 nTotal = 0;" },
    { text: "foreach(const CTxOut& txout, vout) {" },
    { text: "  if (txout.nValue < 0)" },
    { text: '    return error("txout.nValue negative");' },
    { text: "+ if (txout.nValue > 21000000 * COIN)", added: true },
    { text: '+   return error("txout.nValue too high");', added: true },
    { text: "+ nTotal += txout.nValue;", added: true },
    { text: "+ if (nTotal > 21000000 * COIN)", added: true },
    { text: '+   return error("txout total too high");', added: true },
    { text: "}" },
  ];

  ctx.font = `400 13.5px ${MONO_FONT}`;
  patchLines.forEach((line, idx) => {
    const ly = codeY + 14 + idx * 22;
    if (line.added) {
      ctx.fillStyle = PALETTE.emeraldBg;
      ctx.fillRect(codeX + 2, ly - 3, codeW - 4, 21);
      ctx.fillStyle = PALETTE.emerald;
    } else {
      ctx.fillStyle = PALETTE.textMuted;
    }
    ctx.fillText(line.text, codeX + 14, ly);
  });

  // 6-phase progress strip at bottom of right card
  const trackStartX = rightX + 36;
  const trackEndX = rightX + rightW - 36;
  const trackY = bodyY + 344;
  const currentPhaseIdx = Math.max(0, PHASE_ORDER.indexOf(selectedEvent.phase));

  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(trackStartX, trackY);
  ctx.lineTo(trackEndX, trackY);
  ctx.stroke();

  const activeEndX =
    trackStartX +
    ((trackEndX - trackStartX) * currentPhaseIdx) / (PHASE_ORDER.length - 1);
  ctx.strokeStyle = PALETTE.accentOrange;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(trackStartX, trackY);
  ctx.lineTo(activeEndX, trackY);
  ctx.stroke();

  PHASE_ORDER.forEach((phase, idx) => {
    const px =
      trackStartX + ((trackEndX - trackStartX) * idx) / (PHASE_ORDER.length - 1);
    const active = idx <= currentPhaseIdx;
    const isCurrent = idx === currentPhaseIdx;

    ctx.beginPath();
    ctx.arc(px, trackY, isCurrent ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = active ? PALETTE.accentOrange : "#1E293B";
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.accentAmber : PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `${isCurrent ? 600 : 500} 11px ${MONO_FONT}`;
    ctx.fillStyle = isCurrent
      ? PALETTE.accentAmber
      : active
        ? PALETTE.textSecondary
        : PALETTE.textSubtle;
    const lbl = PHASE_LABELS[phase].en;
    const lw = ctx.measureText(lbl).width;
    ctx.fillText(lbl, px - lw / 2, trackY + 18);
  });

  drawFooter(
    ctx,
    innerX,
    innerRight,
    `${data.incident.cve} · BITCOIN DAY ${data.incident.bitcoinDay}`
  );

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  };
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to encode canvas as PNG blob."));
      }
    }, "image/png");
  });
}

export function downloadCanvasPng(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyCanvasPngToClipboard(
  canvas: HTMLCanvasElement,
  fallbackFilename?: string
): Promise<{ method: "clipboard" | "download"; ok: boolean }> {
  const canWriteClipboard =
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.write === "function" &&
    typeof ClipboardItem !== "undefined";

  if (canWriteClipboard) {
    try {
      const blob = await canvasToPngBlob(canvas);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      return { method: "clipboard", ok: true };
    } catch {
      // Fall back to direct PNG download if clipboard permissions are blocked
    }
  }

  if (fallbackFilename) {
    downloadCanvasPng(canvas, fallbackFilename);
    return { method: "download", ok: true };
  }

  return { method: "clipboard", ok: false };
}
