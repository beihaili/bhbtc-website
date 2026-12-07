import {
  type ArchiveEntry,
  extractPrimaryAuthorExcerpt,
  formatBitcoinDayLabel,
  getArchiveFooterStamp,
  getSourcePlatformBadge,
  getSourceShortLabel,
} from "@/data/satoshiArchive";

export type ArchiveCardFormat = "16:9" | "4:5" | "duel";

export const CARD_DIMENSIONS: Record<
  ArchiveCardFormat,
  { width: number; height: number }
> = {
  "16:9": { width: 1600, height: 900 },
  "4:5": { width: 1080, height: 1350 },
  duel: { width: 1600, height: 900 },
};

export const CARD_WIDTH = 1600;
export const CARD_HEIGHT = 900;

export const CARD_PALETTE = {
  bg: "#0F141C",
  grid: "rgba(148, 163, 184, 0.045)",
  cardBg: "#161D29",
  calloutBg: "#101621",
  challengerBg: "#111824",
  responderBg: "#172030",
  border: "#2B374A",
  challengerBorder: "#334155",
  accentOrange: "#F7931A",
  accentAmber: "#F9BA56",
  outlierBg: "rgba(239, 68, 68, 0.16)",
  outlierBorder: "rgba(239, 68, 68, 0.48)",
  outlierText: "#FCA5A5",
  highlightFill: "rgba(249, 186, 86, 0.28)",
  highlightBorder: "rgba(249, 186, 86, 0.55)",
  textPrimary: "#F8FAFC",
  textHighlight: "#FFF7E8",
  textSecondary: "#CBD5E1",
  textMuted: "#8B9BB4",
  textSubtle: "#64748B",
} as const;

export const SANS_FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
export const MONO_FONT_STACK =
  '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';

export interface ArchiveCardOptions {
  entry: ArchiveEntry;
  highlightedText: string;
  contextBefore?: string;
  contextAfter?: string;
  annotation?: string;
  lang?: "zh" | "en";
  format?: ArchiveCardFormat;
  duelPartner?: ArchiveEntry | null;
}

export interface RenderedCardResult {
  dataUrl: string;
  width: number;
  height: number;
  format: ArchiveCardFormat;
}

export interface TextMeasurer {
  measureText(text: string): { width: number };
}

/**
 * Character-aware mixed CJK + Latin text wrapper.
 * Tokenizes Latin words together while splitting CJK characters individually,
 * and falls back to character-level breaking for overly long tokens/URLs
 * so text never overflows or clips horizontally.
 */
export function wrapCanvasText(
  measurer: TextMeasurer,
  rawText: string,
  maxWidth: number,
  maxLines?: number
): { lines: string[]; truncated: boolean } {
  const normalized = rawText.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized || maxWidth <= 0) {
    return { lines: [], truncated: false };
  }

  const tokenRegex = /[A-Za-z0-9_.'’:/@#+-]+|\s+|[^\sA-Za-z0-9_.'’:/@#+-]/g;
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
    if (measurer.measureText(candidate).width <= maxWidth) {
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

      if (measurer.measureText(token).width <= maxWidth) {
        current = token;
        continue;
      }
    }

    const chars = Array.from(token);
    for (const ch of chars) {
      const next = current + ch;
      if (current && measurer.measureText(next).width > maxWidth) {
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
      measurer.measureText(last + ellipsis).width > maxWidth
    ) {
      last = Array.from(last).slice(0, -1).join("");
    }
    lines[lines.length - 1] = `${last}${ellipsis}`;
  }

  return { lines, truncated };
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

function formatUtcShort(isoUtc: string): string {
  const match = isoUtc.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return match ? `${match[1]} ${match[2]} UTC` : isoUtc;
}

function trimContextSnippet(
  raw: string | undefined,
  maxChars: number,
  fromEnd: boolean
): string {
  if (!raw) return "";
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxChars) return cleaned;
  if (fromEnd) {
    const slice = cleaned
      .slice(cleaned.length - maxChars)
      .replace(/^\S*\s+/, "");
    return `… ${slice || cleaned.slice(cleaned.length - maxChars)}`;
  }
  const slice = cleaned.slice(0, maxChars).replace(/\s+\S*$/, "");
  return `${slice || cleaned.slice(0, maxChars)} …`;
}

function drawEngineeringGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  ctx.fillStyle = CARD_PALETTE.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = CARD_PALETTE.grid;
  ctx.lineWidth = 1;

  const step = 40;
  ctx.beginPath();
  for (let x = step; x < width; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = step; y < height; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(247, 147, 26, 0.25)";
  ctx.lineWidth = 1.5;
  const corners = [
    [24, 24, 1, 1],
    [width - 24, 24, -1, 1],
    [24, height - 24, 1, -1],
    [width - 24, height - 24, -1, -1],
  ] as const;

  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 14);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 14, cy);
    ctx.stroke();
  }
}

function drawCardShell(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  radius = 16
) {
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.fillStyle = CARD_PALETTE.cardBg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fillRect(cardX, cardY, cardW, 8);
  ctx.restore();

  drawRoundedRect(
    ctx,
    cardX + 0.5,
    cardY + 0.5,
    cardW - 1,
    cardH - 1,
    radius
  );
  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawDayPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  entry: ArchiveEntry
): number {
  const label = formatBitcoinDayLabel(entry);
  ctx.font = `600 13px ${MONO_FONT_STACK}`;
  const w = ctx.measureText(label).width + 22;

  drawRoundedRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = entry.disputedOutlier
    ? CARD_PALETTE.outlierBg
    : "rgba(247, 147, 26, 0.12)";
  ctx.fill();
  ctx.strokeStyle = entry.disputedOutlier
    ? CARD_PALETTE.outlierBorder
    : "rgba(247, 147, 26, 0.36)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = entry.disputedOutlier
    ? CARD_PALETTE.outlierText
    : CARD_PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + 11, y + h / 2 + 0.5);
  return w;
}

function drawAnnotationCallout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lines: string[],
  lang: "zh" | "en" | undefined,
  fontSize = 22,
  lineH = 32
) {
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = CARD_PALETTE.calloutBg;
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fillRect(x, y, 4, h);
  ctx.restore();

  const noteBadge = lang === "en" ? "NOTE" : "批注";
  ctx.font = `600 13px ${MONO_FONT_STACK}`;
  const badgeW = 56;
  drawRoundedRect(ctx, x + 18, y + 18, badgeW, 26, 5);
  ctx.fillStyle = "rgba(247, 147, 26, 0.14)";
  ctx.fill();
  ctx.fillStyle = CARD_PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  const badgeTextW = ctx.measureText(noteBadge).width;
  ctx.fillText(noteBadge, x + 18 + (badgeW - badgeTextW) / 2, y + 31.5);

  ctx.font = `500 ${fontSize}px ${SANS_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.textBaseline = "top";
  const textStartY = y + Math.floor((h - lines.length * lineH) / 2) + 3;
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + 90, textStartY + idx * lineH);
  });
}

function drawFooterWatermark(
  ctx: CanvasRenderingContext2D,
  innerX: number,
  innerRight: number,
  footerDividerY: number,
  entry: ArchiveEntry,
  compact = false
) {
  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footerDividerY + 0.5);
  ctx.lineTo(innerRight, footerDividerY + 0.5);
  ctx.stroke();

  const footerCenterY = footerDividerY + 34;
  ctx.textBaseline = "middle";
  ctx.font = `500 ${compact ? 13 : 15}px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textMuted;
  ctx.fillText(
    "Source: Bitcointalk / Cypherpunks  |  Archive: @bhbtc1337 · bhbtc.xyz",
    innerX,
    footerCenterY
  );

  if (!compact) {
    const rightStamp = getArchiveFooterStamp(entry);
    const rightStampW = ctx.measureText(rightStamp).width;
    ctx.fillStyle = entry.disputedOutlier
      ? CARD_PALETTE.outlierText
      : CARD_PALETTE.textSubtle;
    ctx.fillText(rightStamp, innerRight - rightStampW, footerCenterY);
  }
}

function renderSingleCard(
  ctx: CanvasRenderingContext2D,
  options: ArchiveCardOptions,
  format: "16:9" | "4:5"
) {
  const { width, height } = CARD_DIMENSIONS[format];
  const isPortrait = format === "4:5";
  const { entry } = options;

  const highlightRaw =
    options.highlightedText.trim() ||
    entry.text.replace(/\s+/g, " ").trim().slice(0, 260);
  const annotationRaw = (options.annotation ?? "").trim();

  drawEngineeringGrid(ctx, width, height);

  const cardX = isPortrait ? 44 : 56;
  const cardY = isPortrait ? 44 : 48;
  const cardW = width - cardX * 2;
  const cardH = height - cardY * 2;
  drawCardShell(ctx, cardX, cardY, cardW, cardH, 16);

  const padX = isPortrait ? 44 : 56;
  const innerX = cardX + padX;
  const innerRight = cardX + cardW - padX;
  const contentW = innerRight - innerX;

  // Header metadata row
  const headerTop = cardY + (isPortrait ? 42 : 40);
  const pillH = 36;

  ctx.font = `600 ${isPortrait ? 17 : 18}px ${SANS_FONT_STACK}`;
  const authorLabel = entry.author;
  const authorTextW = ctx.measureText(authorLabel).width;
  const authorPillW = authorTextW + 44;

  drawRoundedRect(ctx, innerX, headerTop, authorPillW, pillH, 8);
  ctx.fillStyle = entry.isSatoshi
    ? "rgba(247, 147, 26, 0.16)"
    : "rgba(148, 163, 184, 0.12)";
  ctx.fill();
  ctx.strokeStyle = entry.isSatoshi
    ? "rgba(247, 147, 26, 0.45)"
    : CARD_PALETTE.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(innerX + 17, headerTop + pillH / 2, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = entry.isSatoshi
    ? CARD_PALETTE.accentOrange
    : CARD_PALETTE.textMuted;
  ctx.fill();

  ctx.fillStyle = entry.isSatoshi
    ? CARD_PALETTE.accentAmber
    : CARD_PALETTE.textPrimary;
  ctx.textBaseline = "middle";
  ctx.fillText(authorLabel, innerX + 30, headerTop + pillH / 2 + 0.5);

  const platformText = getSourcePlatformBadge(entry).toUpperCase();
  ctx.font = `500 13px ${MONO_FONT_STACK}`;
  const platformW = ctx.measureText(platformText).width + 22;
  const platformX = innerX + authorPillW + 12;

  drawRoundedRect(ctx, platformX, headerTop + 2, platformW, pillH - 4, 6);
  ctx.fillStyle = "rgba(15, 20, 28, 0.7)";
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.stroke();
  ctx.fillStyle = CARD_PALETTE.textMuted;
  ctx.fillText(platformText, platformX + 11, headerTop + pillH / 2 + 0.5);

  const dayX = platformX + platformW + 10;
  drawDayPill(ctx, dayX, headerTop + 2, pillH - 4, entry);

  // Archive ID
  ctx.font = `500 14px ${MONO_FONT_STACK}`;
  const idLabel = `#${entry.id}`;
  const idW = ctx.measureText(idLabel).width;
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fillText(idLabel, innerRight - idW, headerTop + pillH / 2 + 0.5);

  // Thread Title
  const titleTop = headerTop + 56;
  ctx.font = `600 ${isPortrait ? 30 : 28}px ${SANS_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.textBaseline = "alphabetic";
  const titleWrapped = wrapCanvasText(
    ctx,
    entry.threadTitle,
    contentW,
    isPortrait ? 2 : 1
  );
  titleWrapped.lines.forEach((line, idx) => {
    ctx.fillText(line, innerX, titleTop + 24 + idx * 38);
  });

  // Timestamps + Source URL subline
  const metaTop =
    titleTop + (titleWrapped.lines.length > 1 ? 86 : 52);
  ctx.font = `400 ${isPortrait ? 15 : 16}px ${MONO_FONT_STACK}`;
  const timeText = `${entry.timestampBeijing}  ·  ${formatUtcShort(entry.timestampUtc)}`;
  ctx.fillStyle = CARD_PALETTE.textSecondary;
  ctx.fillText(timeText, innerX, metaTop);

  const sourceShort = getSourceShortLabel(entry);
  let dividerY = metaTop + 24;
  if (isPortrait) {
    ctx.fillStyle = CARD_PALETTE.textMuted;
    const sLine = wrapCanvasText(ctx, sourceShort, contentW, 1).lines[0] || sourceShort;
    ctx.fillText(sLine, innerX, metaTop + 26);
    dividerY = metaTop + 48;
  } else {
    const maxSourceW = Math.max(
      220,
      contentW - ctx.measureText(timeText).width - 36
    );
    const renderedSource =
      wrapCanvasText(ctx, sourceShort, maxSourceW, 1).lines[0] || sourceShort;
    const renderedSourceW = ctx.measureText(renderedSource).width;
    ctx.fillStyle = CARD_PALETTE.textMuted;
    ctx.fillText(renderedSource, innerRight - renderedSourceW, metaTop);
  }

  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, dividerY + 0.5);
  ctx.lineTo(innerRight, dividerY + 0.5);
  ctx.stroke();

  // Footer + Optional Annotation Callout reservation
  const footerDividerY = cardY + cardH - (isPortrait ? 88 : 68);
  const hasAnnotation = annotationRaw.length > 0;

  let annotationLines: string[] = [];
  let annotationBlockH = 0;
  let annotationTopY = footerDividerY;

  if (hasAnnotation) {
    const annFont = isPortrait ? 23 : 22;
    const annLineH = isPortrait ? 34 : 32;
    ctx.font = `500 ${annFont}px ${SANS_FONT_STACK}`;
    const annotationMaxW = contentW - 116;
    annotationLines = wrapCanvasText(
      ctx,
      annotationRaw,
      annotationMaxW,
      isPortrait ? 3 : 2
    ).lines;
    annotationBlockH = Math.max(66, annotationLines.length * annLineH + 28);
    annotationTopY = footerDividerY - annotationBlockH - 22;
  }

  // Quote body region
  const bodyTopY = dividerY + (isPortrait ? 40 : 34);
  const bodyBottomY = hasAnnotation ? annotationTopY - 24 : footerDividerY - 26;
  const availableBodyH = Math.max(200, bodyBottomY - bodyTopY);

  let quoteFontSize = isPortrait ? 36 : 33;
  if (highlightRaw.length > 340) quoteFontSize = isPortrait ? 26 : 23;
  else if (highlightRaw.length > 230) quoteFontSize = isPortrait ? 29 : 26;
  else if (highlightRaw.length > 140) quoteFontSize = isPortrait ? 33 : 30;

  const quoteLineHeight = Math.round(quoteFontSize * 1.54);
  const highlightPadX = 12;
  const maxHighlightW = contentW - highlightPadX * 2 - 20;

  ctx.font = `500 ${quoteFontSize}px ${SANS_FONT_STACK}`;
  const maxHighlightLines = Math.max(
    2,
    Math.floor((availableBodyH - 16) / quoteLineHeight)
  );
  const highlightWrapped = wrapCanvasText(
    ctx,
    highlightRaw,
    maxHighlightW,
    Math.min(maxHighlightLines, isPortrait ? 11 : 7)
  );

  const contextFontSize = isPortrait ? 21 : 20;
  const contextLineHeight = isPortrait ? 33 : 31;
  ctx.font = `400 ${contextFontSize}px ${SANS_FONT_STACK}`;

  const highlightBlockH = highlightWrapped.lines.length * quoteLineHeight;
  let remainingH = availableBodyH - highlightBlockH;

  let beforeLines: string[] = [];
  let afterLines: string[] = [];

  const beforeSnippet = trimContextSnippet(
    options.contextBefore,
    isPortrait ? 180 : 140,
    true
  );
  if (beforeSnippet && remainingH >= contextLineHeight * 2 + 24) {
    beforeLines = wrapCanvasText(
      ctx,
      beforeSnippet,
      contentW - 24,
      isPortrait ? 3 : 2
    ).lines;
    remainingH -= beforeLines.length * contextLineHeight + 20;
  }

  const afterSnippet = trimContextSnippet(
    options.contextAfter,
    isPortrait ? 180 : 140,
    false
  );
  if (afterSnippet && remainingH >= contextLineHeight * 2 + 24) {
    afterLines = wrapCanvasText(
      ctx,
      afterSnippet,
      contentW - 24,
      isPortrait ? 3 : 2
    ).lines;
    remainingH -= afterLines.length * contextLineHeight + 20;
  }

  const totalStackH =
    (beforeLines.length > 0 ? beforeLines.length * contextLineHeight + 18 : 0) +
    highlightBlockH +
    (afterLines.length > 0 ? afterLines.length * contextLineHeight + 18 : 0);

  let cursorY =
    bodyTopY + Math.max(0, Math.floor((availableBodyH - totalStackH) / 2));
  const contextTextX = innerX + 22;

  if (beforeLines.length > 0) {
    ctx.font = `400 ${contextFontSize}px ${SANS_FONT_STACK}`;
    ctx.fillStyle = CARD_PALETTE.textMuted;
    ctx.textBaseline = "top";
    for (const line of beforeLines) {
      ctx.fillText(line, contextTextX, cursorY);
      cursorY += contextLineHeight;
    }
    cursorY += 18;
  }

  const hlStartY = cursorY;
  ctx.fillStyle = CARD_PALETTE.accentAmber;
  drawRoundedRect(ctx, innerX, hlStartY + 2, 4, highlightBlockH - 8, 2);
  ctx.fill();

  ctx.font = `500 ${quoteFontSize}px ${SANS_FONT_STACK}`;
  ctx.textBaseline = "top";
  const barHeight = Math.round(quoteFontSize * 1.28);

  for (const line of highlightWrapped.lines) {
    const measuredW = Math.min(maxHighlightW, ctx.measureText(line).width);
    const barX = contextTextX - 8;
    const barY = cursorY - 2;
    const barW = measuredW + 16;

    drawRoundedRect(ctx, barX, barY, barW, barHeight, 6);
    ctx.fillStyle = CARD_PALETTE.highlightFill;
    ctx.fill();

    ctx.fillStyle = CARD_PALETTE.highlightBorder;
    ctx.fillRect(barX + 2, barY + barHeight - 2.5, Math.max(0, barW - 4), 2.5);

    ctx.fillStyle = CARD_PALETTE.textHighlight;
    ctx.fillText(
      line,
      contextTextX,
      cursorY + Math.round((barHeight - quoteFontSize) / 2) - 1
    );
    cursorY += quoteLineHeight;
  }

  if (afterLines.length > 0) {
    cursorY += 18;
    ctx.font = `400 ${contextFontSize}px ${SANS_FONT_STACK}`;
    ctx.fillStyle = CARD_PALETTE.textMuted;
    ctx.textBaseline = "top";
    for (const line of afterLines) {
      ctx.fillText(line, contextTextX, cursorY);
      cursorY += contextLineHeight;
    }
  }

  if (hasAnnotation && annotationLines.length > 0) {
    drawAnnotationCallout(
      ctx,
      innerX,
      annotationTopY,
      contentW,
      annotationBlockH,
      annotationLines,
      options.lang,
      isPortrait ? 23 : 22,
      isPortrait ? 34 : 32
    );
  }

  drawFooterWatermark(
    ctx,
    innerX,
    innerRight,
    footerDividerY,
    entry,
    isPortrait
  );

  if (isPortrait) {
    ctx.font = `500 12px ${MONO_FONT_STACK}`;
    ctx.fillStyle = entry.disputedOutlier
      ? CARD_PALETTE.outlierText
      : CARD_PALETTE.textSubtle;
    ctx.textBaseline = "middle";
    ctx.fillText(getArchiveFooterStamp(entry), innerX, footerDividerY + 60);
  }
}

function extractInlineQuoteFallback(entry: ArchiveEntry): {
  author: string;
  timestamp: string;
  text: string;
} {
  const lines = entry.text.split("\n").map((l) => l.trim());
  const headerLine = lines.find((l) => /^>\s*\[?Quote from:/i.test(l));
  let author = "Community Challenger";
  let timestamp = entry.timestampUtc.slice(0, 10);
  if (headerLine) {
    const m = headerLine.match(/Quote from:\s*([^\s\]]+)(?:\s+on\s+([^\]]+))?/i);
    if (m) {
      author = m[1];
      if (m[2]) timestamp = m[2].trim();
    }
  }

  const quotedBody = lines
    .filter((l) => l.startsWith(">") && !/^>\s*\[?Quote from:/i.test(l))
    .map((l) => l.replace(/^>+\s?/, ""))
    .join(" ")
    .trim();

  return {
    author,
    timestamp,
    text:
      quotedBody ||
      `Thread prompt in "${entry.threadTitle}" prompting Satoshi's direct reply.`,
  };
}

function renderDuelCard(
  ctx: CanvasRenderingContext2D,
  options: ArchiveCardOptions
) {
  const { width, height } = CARD_DIMENSIONS.duel;
  const { entry, duelPartner } = options;

  // Determine left (challenger/earlier) vs right (Satoshi/responder)
  let challengerAuthor: string;
  let challengerTime: string;
  let challengerText: string;
  let challengerIdLabel: string;

  let responderEntry = entry;
  let responderText =
    options.highlightedText.trim() || extractPrimaryAuthorExcerpt(entry, 240);

  if (duelPartner) {
    // Prefer Satoshi on the orange-accent right panel when one of the pair is Satoshi
    if (!entry.isSatoshi && duelPartner.isSatoshi) {
      challengerAuthor = entry.author;
      challengerTime = `${entry.timestampBeijing} · ${formatUtcShort(entry.timestampUtc)}`;
      challengerText =
        options.highlightedText.trim() ||
        extractPrimaryAuthorExcerpt(entry, 220);
      challengerIdLabel = `#${entry.id}`;

      responderEntry = duelPartner;
      responderText = extractPrimaryAuthorExcerpt(duelPartner, 240);
    } else {
      challengerAuthor = duelPartner.author;
      challengerTime = `${duelPartner.timestampBeijing} · ${formatUtcShort(duelPartner.timestampUtc)}`;
      challengerText = extractPrimaryAuthorExcerpt(duelPartner, 220);
      challengerIdLabel = `#${duelPartner.id}`;
    }
  } else {
    const inline = extractInlineQuoteFallback(entry);
    challengerAuthor = inline.author;
    challengerTime = inline.timestamp;
    challengerText = inline.text;
    challengerIdLabel = "QUOTED IN THREAD";
  }

  const deltaLabel =
    entry.duelDeltaLabel || duelPartner?.duelDeltaLabel || "DIRECT REPLY";
  const annotationRaw = (options.annotation ?? "").trim();

  drawEngineeringGrid(ctx, width, height);

  const cardX = 56;
  const cardY = 44;
  const cardW = width - cardX * 2;
  const cardH = height - cardY * 2;
  drawCardShell(ctx, cardX, cardY, cardW, cardH, 16);

  const innerX = cardX + 48;
  const innerRight = cardX + cardW - 48;
  const contentW = innerRight - innerX;

  // Top Duel Header
  const headerTop = cardY + 34;
  const badgeH = 32;

  ctx.font = `600 13px ${MONO_FONT_STACK}`;
  const duelLabel = "2-PANEL THREAD DUEL";
  const duelW = ctx.measureText(duelLabel).width + 24;
  drawRoundedRect(ctx, innerX, headerTop, duelW, badgeH, 6);
  ctx.fillStyle = "rgba(247, 147, 26, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(247, 147, 26, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = CARD_PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  ctx.fillText(duelLabel, innerX + 12, headerTop + badgeH / 2 + 0.5);

  const dayX = innerX + duelW + 10;
  const dayW = drawDayPill(ctx, dayX, headerTop, badgeH, responderEntry);

  // Response-delta pill placed cleanly in the top metadata row (zero overlap with panel text)
  const deltaBadgeText = `RESPONSE ${deltaLabel} →`;
  ctx.font = `700 12px ${MONO_FONT_STACK}`;
  const deltaTextW = ctx.measureText(deltaBadgeText).width;
  const deltaPillW = deltaTextW + 22;
  const deltaPillX = dayX + dayW + 10;
  drawRoundedRect(ctx, deltaPillX, headerTop, deltaPillW, badgeH, 6);
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fill();
  ctx.fillStyle = CARD_PALETTE.bg;
  ctx.textBaseline = "middle";
  ctx.fillText(deltaBadgeText, deltaPillX + 11, headerTop + badgeH / 2 + 0.5);

  const pairIdText = `${challengerIdLabel}  →  #${responderEntry.id}`;
  ctx.font = `500 14px ${MONO_FONT_STACK}`;
  const pairIdW = ctx.measureText(pairIdText).width;
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fillText(pairIdText, innerRight - pairIdW, headerTop + badgeH / 2 + 0.5);

  // Thread Title
  const titleY = headerTop + 56;
  ctx.font = `600 26px ${SANS_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.textBaseline = "alphabetic";
  const titleLine =
    wrapCanvasText(ctx, responderEntry.threadTitle, contentW, 1).lines[0] ||
    responderEntry.threadTitle;
  ctx.fillText(titleLine, innerX, titleY);

  // Footer & Optional Annotation reservation
  const footerDividerY = cardY + cardH - 66;
  const hasAnnotation = annotationRaw.length > 0;
  let annotationLines: string[] = [];
  let annotationBlockH = 0;
  let annotationTopY = footerDividerY;

  if (hasAnnotation) {
    ctx.font = `500 20px ${SANS_FONT_STACK}`;
    annotationLines = wrapCanvasText(ctx, annotationRaw, contentW - 116, 1).lines;
    annotationBlockH = 60;
    annotationTopY = footerDividerY - annotationBlockH - 18;
  }

  // Two side-by-side panels with delta connector badge in center
  const panelsTop = titleY + 24;
  const panelsBottom = hasAnnotation ? annotationTopY - 20 : footerDividerY - 24;
  const panelH = Math.max(280, panelsBottom - panelsTop);
  const gap = 36;
  const panelW = Math.floor((contentW - gap) / 2);
  const leftX = innerX;
  const rightX = innerX + panelW + gap;

  // Left Panel: Challenger (slate)
  drawRoundedRect(ctx, leftX, panelsTop, panelW, panelH, 12);
  ctx.fillStyle = CARD_PALETTE.challengerBg;
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.challengerBorder;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  const pPad = 28;
  ctx.font = `600 13px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textMuted;
  ctx.textBaseline = "top";
  ctx.fillText("CHALLENGER", leftX + pPad, panelsTop + 22);

  ctx.font = `600 21px ${SANS_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.fillText(challengerAuthor, leftX + pPad, panelsTop + 44);

  ctx.font = `400 13px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textSubtle;
  const cTimeLine =
    wrapCanvasText(ctx, challengerTime, panelW - pPad * 2, 1).lines[0] ||
    challengerTime;
  ctx.fillText(cTimeLine, leftX + pPad, panelsTop + 74);

  ctx.strokeStyle = CARD_PALETTE.border;
  ctx.beginPath();
  ctx.moveTo(leftX + pPad, panelsTop + 102);
  ctx.lineTo(leftX + panelW - pPad, panelsTop + 102);
  ctx.stroke();

  const chFontSize = challengerText.length > 220 ? 20 : 23;
  const chLineH = Math.round(chFontSize * 1.48);
  ctx.font = `400 ${chFontSize}px ${SANS_FONT_STACK}`;
  const chMaxLines = Math.max(3, Math.floor((panelH - 134) / chLineH));
  const chLines = wrapCanvasText(
    ctx,
    challengerText,
    panelW - pPad * 2,
    chMaxLines
  ).lines;

  ctx.fillStyle = CARD_PALETTE.textSecondary;
  let cy = panelsTop + 122;
  for (const line of chLines) {
    ctx.fillText(line, leftX + pPad, cy);
    cy += chLineH;
  }

  // Right Panel: Satoshi / Responder (Bitcoin orange accent)
  ctx.save();
  drawRoundedRect(ctx, rightX, panelsTop, panelW, panelH, 12);
  ctx.fillStyle = CARD_PALETTE.responderBg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.fillRect(rightX, panelsTop, panelW, 4);
  ctx.restore();
  drawRoundedRect(ctx, rightX + 0.5, panelsTop + 0.5, panelW - 1, panelH - 1, 12);
  ctx.strokeStyle = "rgba(247, 147, 26, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.font = `600 13px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.accentOrange;
  ctx.textBaseline = "top";
  ctx.fillText(
    responderEntry.isSatoshi ? "SATOSHI RESPONSE" : "DIRECT RESPONSE",
    rightX + pPad,
    panelsTop + 22
  );

  ctx.font = `600 21px ${SANS_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.accentAmber;
  ctx.fillText(responderEntry.author, rightX + pPad, panelsTop + 44);

  ctx.font = `400 13px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.textMuted;
  const rTimeStr = `${responderEntry.timestampBeijing} · ${formatUtcShort(responderEntry.timestampUtc)}`;
  const rTimeLine =
    wrapCanvasText(ctx, rTimeStr, panelW - pPad * 2, 1).lines[0] || rTimeStr;
  ctx.fillText(rTimeLine, rightX + pPad, panelsTop + 74);

  ctx.strokeStyle = "rgba(247, 147, 26, 0.28)";
  ctx.beginPath();
  ctx.moveTo(rightX + pPad, panelsTop + 102);
  ctx.lineTo(rightX + panelW - pPad, panelsTop + 102);
  ctx.stroke();

  const resFontSize = responderText.length > 220 ? 21 : 24;
  const resLineH = Math.round(resFontSize * 1.52);
  ctx.font = `500 ${resFontSize}px ${SANS_FONT_STACK}`;
  const resMaxLines = Math.max(3, Math.floor((panelH - 134) / resLineH));
  const resLines = wrapCanvasText(
    ctx,
    responderText,
    panelW - pPad * 2 - 16,
    resMaxLines
  ).lines;

  const barH = Math.round(resFontSize * 1.28);
  let ry = panelsTop + 122;
  for (const line of resLines) {
    const lw = Math.min(panelW - pPad * 2 - 12, ctx.measureText(line).width);
    drawRoundedRect(ctx, rightX + pPad - 6, ry - 2, lw + 12, barH, 5);
    ctx.fillStyle = CARD_PALETTE.highlightFill;
    ctx.fill();
    ctx.fillStyle = CARD_PALETTE.highlightBorder;
    ctx.fillRect(rightX + pPad - 4, ry + barH - 4, Math.max(0, lw + 8), 2);

    ctx.fillStyle = CARD_PALETTE.textHighlight;
    ctx.fillText(line, rightX + pPad, ry + Math.round((barH - resFontSize) / 2) - 1);
    ry += resLineH;
  }

  // Compact circular connector strictly inside the 36px center gutter aligned with divider
  const centerX = leftX + panelW + gap / 2;
  const centerY = panelsTop + 102;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 13, 0, Math.PI * 2);
  ctx.fillStyle = CARD_PALETTE.bg;
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.accentOrange;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  ctx.font = `700 14px ${MONO_FONT_STACK}`;
  ctx.fillStyle = CARD_PALETTE.accentAmber;
  ctx.textBaseline = "middle";
  const arrowW = ctx.measureText("→").width;
  ctx.fillText("→", centerX - arrowW / 2, centerY + 0.5);

  if (hasAnnotation && annotationLines.length > 0) {
    drawAnnotationCallout(
      ctx,
      innerX,
      annotationTopY,
      contentW,
      annotationBlockH,
      annotationLines,
      options.lang,
      20,
      28
    );
  }

  drawFooterWatermark(
    ctx,
    innerX,
    innerRight,
    footerDividerY,
    responderEntry,
    false
  );
}

export function renderArchiveHighlightCard(
  canvas: HTMLCanvasElement,
  options: ArchiveCardOptions
): RenderedCardResult {
  const format: ArchiveCardFormat = options.format ?? "16:9";
  const { width, height } = CARD_DIMENSIONS[format];

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  if (format === "duel") {
    renderDuelCard(ctx, options);
  } else {
    renderSingleCard(ctx, options, format);
  }

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
    format,
  };
}

export function generateArchiveCardDataUrl(
  options: ArchiveCardOptions
): RenderedCardResult {
  const canvas = document.createElement("canvas");
  return renderArchiveHighlightCard(canvas, options);
}

export function downloadArchiveHighlightCard(options: ArchiveCardOptions): {
  filename: string;
  dataUrl: string;
} {
  const format = options.format ?? "16:9";
  const { dataUrl } = generateArchiveCardDataUrl(options);
  const safeId = options.entry.id.replace(/[^a-zA-Z0-9_-]/g, "-");
  const suffix =
    format === "4:5" ? "-portrait" : format === "duel" ? "-duel" : "";
  const filename = `satoshi-archive-${safeId}${suffix}.png`;

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return { filename, dataUrl };
}

/**
 * Copies the rendered PNG directly to the system clipboard via ClipboardItem
 * so users can paste straight into X replies with Cmd+V / Ctrl+V.
 * Falls back cleanly to triggering a PNG download if ClipboardItem is unavailable.
 */
export async function copyArchiveCardPngToClipboard(
  options: ArchiveCardOptions
): Promise<{ mode: "clipboard" | "download"; filename: string }> {
  const format = options.format ?? "16:9";
  const safeId = options.entry.id.replace(/[^a-zA-Z0-9_-]/g, "-");
  const suffix =
    format === "4:5" ? "-portrait" : format === "duel" ? "-duel" : "";
  const filename = `satoshi-archive-${safeId}${suffix}.png`;

  const canvas = document.createElement("canvas");
  const { dataUrl } = renderArchiveHighlightCard(canvas, options);

  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      "write" in navigator.clipboard &&
      typeof ClipboardItem !== "undefined"
    ) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (blob) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        return { mode: "clipboard", filename };
      }
    }
  } catch {
    // Fall through to download fallback
  }

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return { mode: "download", filename };
}
