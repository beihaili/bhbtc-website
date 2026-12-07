import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Highlighter,
  Link2,
  Mail,
  MessageSquare,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Search,
  Send,
  Swords,
  X,
} from "lucide-react";
import {
  type ArchiveDataset,
  type ArchiveEntry,
  type ArchiveFilterTab,
  type ArchiveTag,
  HOT_TOPIC_PRESETS,
  buildArchiveHash,
  buildPostToXIntentUrl,
  buildQuoteShareUrl,
  filterArchiveItems,
  formatBitcoinDayLabel,
  getSourcePlatformBadge,
  getSourceShortLabel,
  loadSatoshiArchive,
  parseArchiveHash,
  pickDefaultHighlightIndices,
  splitPostIntoSentences,
} from "@/data/satoshiArchive";
import {
  type ArchiveCardFormat,
  CARD_DIMENSIONS,
  copyArchiveCardPngToClipboard,
  downloadArchiveHighlightCard,
  renderArchiveHighlightCard,
} from "@/lib/archiveCardCanvas";

export interface SatoshiArchiveSectionProps {
  lang: "zh" | "en";
}

const PAGE_SIZE = 40;
const DEFAULT_FEATURED_ID = "topic202-msg2133";

const COPY = {
  zh: {
    eyebrow: "2008–2010 PRIMARY SOURCE ARCHIVE · X REPLY AMMO ENGINE",
    title: "中本聪原档速查与多规格高亮制卡台",
    subtitle:
      "收录中本聪 581 条 2008–2010 核验原档（含 539 条 Bitcointalk、3 条 P2P Foundation、39 封邮件）、经典交锋与 8 个关键争议帖，支持 16:9 / 4:5 竖版 / 双栏交锋图一键复制 PNG 粘贴到 X。",
    searchPlaceholder:
      "搜索英文原句、主题、作者或归档 ID（如 quantum / lost coins / topic532-msg6306）",
    clearSearch: "清空搜索",
    tabAll: "全部原档",
    tabSatoshi: "中本聪论坛",
    tabEmail: "早期邮件",
    tabDebates: "争议原帖",
    tabDuels: "经典交锋",
    hotTopicsLabel: "高频议题",
    resultsCount: (shown: number, total: number) =>
      `显示 ${shown} / ${total} 条记录`,
    loadMore: (remaining: number) => `继续加载（剩余 ${remaining} 条）`,
    emptyTitle: "当前筛选条件下没有匹配的原档记录",
    emptyAction: "重置筛选条件",
    loadingText: "正在加载 2008–2010 原档索引...",
    errorText: "原档数据加载失败，请刷新页面重试。",
    featuredBadge: "经典原句",
    duelBadge: "双栏交锋",
    outlierBadge: "2014 争议样本",
    outlierNotice:
      "此条发于 2014-03-07（中本聪 2010 年底淡出 3 年后），账号归属存在争议，已从 581 条 2008–2010 法医基准中隔离。",
    inspectorHint: "点击 1–2 句英文设为高亮，或直接鼠标划选正文片段",
    customSelectionActive: "已应用划选文本",
    resetHighlight: "恢复默认句段",
    originalLink: "原文出处",
    copyDeepLink: "复制归档链接",
    copiedDeepLink: "已复制链接",
    beijingTimeLabel: "北京时间",
    annotationLabel: "中文批注（可选，展示在卡片底部）",
    annotationPlaceholder:
      "例如：2010年7月，中本聪明确给出了量子威胁下的平滑升级路径",
    formatLabel: "卡片版式",
    format169: "16:9 横版",
    format45: "4:5 竖版",
    formatDuel: "双栏交锋",
    previewLabel: "离线 Canvas 实时预览",
    copyPngButton: "一键复制 PNG（⌘V 贴进 X）",
    copiedPngClipboard: "已复制到剪贴板，直接 ⌘V 粘贴",
    copiedPngFallback: "浏览器限制剪贴板，已自动下载 PNG",
    exportButton: "下载 PNG",
    exportedButton: "已下载 PNG",
    postToXButton: "发到 X",
    selectedCountLabel: (n: number) => `已选 ${n} 句`,
    duelPartnerPrefix: "关联交锋对象",
    switchToDuel: "切到双栏交锋图",
  },
  en: {
    eyebrow: "2008–2010 PRIMARY SOURCE ARCHIVE · X REPLY AMMO ENGINE",
    title: "Satoshi Archive Search & Multi-Format Card Studio",
    subtitle:
      "581 verified 2008–2010 Satoshi primary sources (539 Bitcointalk, 3 P2P Foundation, 39 emails) plus 8 key debate threads. Export 16:9, 4:5 portrait, or 2-panel Thread Duel PNGs straight to your clipboard.",
    searchPlaceholder:
      "Search quotes, threads, authors, or archive ID (e.g. quantum, lost coins, topic532-msg6306)",
    clearSearch: "Clear search",
    tabAll: "All",
    tabSatoshi: "Satoshi",
    tabEmail: "Emails",
    tabDebates: "Key Debates",
    tabDuels: "Classic Duels",
    hotTopicsLabel: "Hot Topics",
    resultsCount: (shown: number, total: number) =>
      `Showing ${shown} of ${total} records`,
    loadMore: (remaining: number) => `Load more (${remaining} remaining)`,
    emptyTitle: "No archive records match the current filters.",
    emptyAction: "Reset filters",
    loadingText: "Loading 2008–2010 primary archive index...",
    errorText: "Unable to load archive data. Please refresh and try again.",
    featuredBadge: "Classic",
    duelBadge: "Duel",
    outlierBadge: "2014 Disputed Outlier",
    outlierNotice:
      "Posted on 2014-03-07 (over 3 years after Satoshi's Dec 2010 departure) on a disputed P2P Foundation account; isolated from the 581 verified 2008–2010 baseline.",
    inspectorHint:
      "Click 1–2 sentences to highlight, or drag-select any passage below",
    customSelectionActive: "Custom drag selection active",
    resetHighlight: "Reset highlight",
    originalLink: "Source",
    copyDeepLink: "Copy Share Link",
    copiedDeepLink: "Link Copied",
    beijingTimeLabel: "UTC+8",
    annotationLabel: "Annotation Callout (optional, rendered at card bottom)",
    annotationPlaceholder:
      "Add a concise 1-line note or commentary for the exported card",
    formatLabel: "Card Format",
    format169: "16:9 Single",
    format45: "4:5 Portrait",
    formatDuel: "2-Panel Duel",
    previewLabel: "Live Offline Canvas Preview",
    copyPngButton: "Copy PNG (⌘V into X)",
    copiedPngClipboard: "PNG Copied — Paste with ⌘V",
    copiedPngFallback: "Downloaded PNG (Clipboard fallback)",
    exportButton: "Download PNG",
    exportedButton: "PNG Downloaded",
    postToXButton: "Post to X",
    selectedCountLabel: (n: number) => `${n} selected`,
    duelPartnerPrefix: "Paired Duel",
    switchToDuel: "Open 2-Panel Duel",
  },
} as const;

function formatUtcCompact(isoUtc: string): string {
  const m = isoUtc.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return m ? `${m[1]} ${m[2]} UTC` : isoUtc;
}

export function SatoshiArchiveSection({ lang }: SatoshiArchiveSectionProps) {
  const t = COPY[lang];

  const [dataset, setDataset] = useState<ArchiveDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [filterTab, setFilterTab] = useState<ArchiveFilterTab>("all");
  const [activeTag, setActiveTag] = useState<ArchiveTag | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedId, setSelectedId] = useState<string>(DEFAULT_FEATURED_ID);
  const [selectedSentenceIndices, setSelectedSentenceIndices] = useState<
    number[]
  >([]);
  const [customDragHighlight, setCustomDragHighlight] = useState<string | null>(
    null
  );
  const [annotation, setAnnotation] = useState("");
  const [cardFormat, setCardFormat] = useState<ArchiveCardFormat>("16:9");

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPngStatus, setCopiedPngStatus] = useState<
    "idle" | "clipboard" | "download"
  >("idle");
  const [exportedPng, setExportedPng] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const passageRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    loadSatoshiArchive()
      .then((data) => {
        if (!active) return;
        setDataset(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const entryById = useMemo(() => {
    const map = new Map<string, ArchiveEntry>();
    if (!dataset) return map;
    for (const item of dataset.items) {
      map.set(item.id, item);
    }
    return map;
  }, [dataset]);

  const applyHashState = useCallback(
    (hash: string, shouldScroll: boolean) => {
      if (!dataset) return;
      const parsed = parseArchiveHash(hash);
      if (!parsed.isArchiveHash) return;

      const nextQuery = parsed.query ?? "";
      const nextTag = parsed.tag ?? null;

      if (parsed.id && entryById.has(parsed.id)) {
        setQuery(nextQuery);
        setActiveTag(nextTag);
        setFilterTab("all");
        setSelectedId(parsed.id);
      } else if (parsed.query !== null || parsed.tag !== null) {
        setQuery(nextQuery);
        setActiveTag(nextTag);
        setFilterTab("all");
        const matches = filterArchiveItems(dataset.items, {
          query: nextQuery,
          filter: "all",
          tag: nextTag,
        });
        if (matches[0]) {
          setSelectedId(matches[0].id);
        }
      }

      if (shouldScroll && sectionRef.current) {
        sectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [dataset, entryById]
  );

  useEffect(() => {
    if (!dataset) return;

    const initialHash =
      typeof window !== "undefined" ? window.location.hash : "";
    const parsed = parseArchiveHash(initialHash);

    if (parsed.isArchiveHash && (parsed.id || parsed.query || parsed.tag)) {
      applyHashState(initialHash, false);
    } else if (!entryById.has(selectedId)) {
      const fallback =
        entryById.get(DEFAULT_FEATURED_ID) ??
        dataset.items.find((item) => item.featured) ??
        dataset.items[0];
      if (fallback) setSelectedId(fallback.id);
    }

    const onHashChange = () => {
      applyHashState(window.location.hash, true);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [dataset, entryById, applyHashState, selectedId]);

  const filteredItems = useMemo(() => {
    if (!dataset) return [];
    return filterArchiveItems(dataset.items, {
      query: deferredQuery,
      filter: filterTab,
      tag: activeTag,
    });
  }, [dataset, deferredQuery, filterTab, activeTag]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [deferredQuery, filterTab, activeTag]);

  const selectedEntry: ArchiveEntry | null = useMemo(() => {
    if (!dataset) return null;
    return (
      entryById.get(selectedId) ??
      filteredItems[0] ??
      dataset.items[0] ??
      null
    );
  }, [dataset, entryById, selectedId, filteredItems]);

  const duelPartnerEntry: ArchiveEntry | null = useMemo(() => {
    if (!selectedEntry?.duelPartnerId) return null;
    return entryById.get(selectedEntry.duelPartnerId) ?? null;
  }, [selectedEntry, entryById]);

  const sentences = useMemo(
    () => (selectedEntry ? splitPostIntoSentences(selectedEntry.text) : []),
    [selectedEntry]
  );

  useEffect(() => {
    if (!selectedEntry) return;
    setSelectedSentenceIndices(pickDefaultHighlightIndices(sentences));
    setCustomDragHighlight(null);
  }, [selectedEntry?.id, sentences]);

  const cardTextPayload = useMemo(() => {
    if (!selectedEntry) {
      return { highlightedText: "", contextBefore: "", contextAfter: "" };
    }

    if (customDragHighlight && customDragHighlight.trim().length > 0) {
      const cleanCustom = customDragHighlight.trim();
      const plain = selectedEntry.text.replace(/\s+/g, " ").trim();
      const idx = plain.indexOf(cleanCustom);
      if (idx !== -1) {
        return {
          highlightedText: cleanCustom,
          contextBefore: plain.slice(0, idx).trim(),
          contextAfter: plain.slice(idx + cleanCustom.length).trim(),
        };
      }
      return {
        highlightedText: cleanCustom,
        contextBefore: "",
        contextAfter: "",
      };
    }

    const sortedIndices = [...selectedSentenceIndices]
      .filter((i) => i >= 0 && i < sentences.length)
      .sort((a, b) => a - b);

    if (sortedIndices.length === 0) {
      return {
        highlightedText: selectedEntry.text
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 220),
        contextBefore: "",
        contextAfter: "",
      };
    }

    const firstIdx = sortedIndices[0];
    const lastIdx = sortedIndices[sortedIndices.length - 1];

    const highlightedText = sortedIndices
      .map((i) => sentences[i].text)
      .join(" ");

    const beforeSentences = sentences
      .slice(Math.max(0, firstIdx - 2), firstIdx)
      .filter((s) => !s.isQuoteHeader)
      .map((s) => s.text)
      .join(" ");

    const afterSentences = sentences
      .slice(lastIdx + 1, lastIdx + 3)
      .filter((s) => !s.isQuoteHeader)
      .map((s) => s.text)
      .join(" ");

    return {
      highlightedText,
      contextBefore: beforeSentences,
      contextAfter: afterSentences,
    };
  }, [selectedEntry, sentences, selectedSentenceIndices, customDragHighlight]);

  const cardRenderOptions = useMemo(() => {
    if (!selectedEntry) return null;
    return {
      entry: selectedEntry,
      highlightedText: cardTextPayload.highlightedText,
      contextBefore: cardTextPayload.contextBefore,
      contextAfter: cardTextPayload.contextAfter,
      annotation,
      lang,
      format: cardFormat,
      duelPartner: duelPartnerEntry,
    };
  }, [
    selectedEntry,
    cardTextPayload,
    annotation,
    lang,
    cardFormat,
    duelPartnerEntry,
  ]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !cardRenderOptions) return;
    try {
      renderArchiveHighlightCard(canvas, cardRenderOptions);
    } catch {
      // Ignore canvas unavailability in non-canvas environments
    }
  }, [cardRenderOptions]);

  const handleToggleSentence = (index: number) => {
    setCustomDragHighlight(null);
    setSelectedSentenceIndices((prev) => {
      if (prev.includes(index)) {
        if (prev.length === 1) return prev;
        return prev.filter((i) => i !== index);
      }
      if (prev.length >= 2) {
        return [prev[prev.length - 1], index].sort((a, b) => a - b);
      }
      return [...prev, index].sort((a, b) => a - b);
    });
  };

  const handlePassageDragEnd = () => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;
    if (
      !passageRef.current ||
      !anchorNode ||
      !focusNode ||
      !passageRef.current.contains(anchorNode) ||
      !passageRef.current.contains(focusNode)
    ) {
      return;
    }

    const picked = selection.toString().replace(/\s+/g, " ").trim();
    if (picked.length >= 12) {
      setCustomDragHighlight(picked.slice(0, 420));
    }
  };

  const handleResetHighlight = () => {
    setCustomDragHighlight(null);
    setSelectedSentenceIndices(pickDefaultHighlightIndices(sentences));
  };

  const handleSelectHotTag = (tag: ArchiveTag, featuredId: string) => {
    if (activeTag === tag) {
      setActiveTag(null);
      return;
    }
    setActiveTag(tag);
    setFilterTab("all");
    if (entryById.has(featuredId)) {
      setSelectedId(featuredId);
    }
  };

  const handleSelectEntry = (entry: ArchiveEntry) => {
    setSelectedId(entry.id);
    if (typeof window !== "undefined") {
      const nextHash = buildArchiveHash({ id: entry.id });
      window.history.replaceState(null, "", nextHash);
    }
  };

  const handleSelectFilterTab = (tab: ArchiveFilterTab) => {
    setFilterTab(tab);
    if (tab === "duels" && dataset) {
      const topDuel =
        entryById.get("topic532-msg6306") ??
        dataset.items.find((i) => i.duelPartnerId && i.isSatoshi);
      if (topDuel) {
        setSelectedId(topDuel.id);
        setCardFormat("duel");
      }
    }
  };

  const handleCopyDeepLink = async () => {
    if (!selectedEntry || typeof window === "undefined") return;
    const shareLink = buildQuoteShareUrl(
      window.location.origin || "https://bhbtc.xyz",
      selectedEntry
    );

    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareLink;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleCopyPng = async () => {
    if (!cardRenderOptions) return;
    const res = await copyArchiveCardPngToClipboard(cardRenderOptions);
    setCopiedPngStatus(res.mode);
    window.setTimeout(() => setCopiedPngStatus("idle"), 2400);
  };

  const handleExportPng = () => {
    if (!cardRenderOptions) return;
    downloadArchiveHighlightCard(cardRenderOptions);
    setExportedPng(true);
    window.setTimeout(() => setExportedPng(false), 2000);
  };

  const postToXHref = useMemo(() => {
    if (!selectedEntry) return "https://x.com/bhbtc1337";
    return buildPostToXIntentUrl({
      entry: selectedEntry,
      highlightedText: cardTextPayload.highlightedText,
      origin: "https://bhbtc.xyz",
    });
  }, [selectedEntry, cardTextPayload.highlightedText]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const debateTotalCount = useMemo(() => {
    if (!dataset) return 0;
    return dataset.items.filter((item) => item.isKeyDebate).length;
  }, [dataset]);

  const duelEntryCount = useMemo(() => {
    if (!dataset) return 0;
    return dataset.items.filter((item) => Boolean(item.duelPartnerId)).length;
  }, [dataset]);

  const paragraphGroups = useMemo(() => {
    const groups: Array<{
      paragraphIndex: number;
      isQuote: boolean;
      items: typeof sentences;
    }> = [];
    for (const s of sentences) {
      const last = groups[groups.length - 1];
      if (last && last.paragraphIndex === s.paragraphIndex) {
        last.items.push(s);
      } else {
        groups.push({
          paragraphIndex: s.paragraphIndex,
          isQuote: s.isQuote,
          items: [s],
        });
      }
    }
    return groups;
  }, [sentences]);

  const activeDims = CARD_DIMENSIONS[cardFormat];

  return (
    <section
      id="archive"
      ref={sectionRef}
      className="w-full overflow-x-clip bg-[#0F141C] text-slate-100 py-14 sm:py-20 border-t border-[#2B374A]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 font-mono text-[11px] tracking-wider text-[#F7931A]">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{t.eyebrow}</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {t.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t.subtitle}
            </p>
          </div>

          {dataset && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-slate-400">
              <span className="rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1">
                Verified{" "}
                <strong className="text-[#F7931A]">
                  {dataset.stats.verifiedSatoshi2008To2010}
                </strong>
              </span>
              <span className="rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1">
                Emails{" "}
                <strong className="text-slate-100">{dataset.stats.emails}</strong>
              </span>
              <span className="rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1">
                Duels{" "}
                <strong className="text-slate-100">
                  {dataset.stats.duelPairs}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mb-6 rounded-xl border border-[#2B374A] bg-[#161D29] p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full rounded-lg border border-[#2B374A] bg-[#0F141C] py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#F7931A] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t.clearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-[#1E293B] hover:text-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Archive source filter"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  {
                    key: "all" as const,
                    label: t.tabAll,
                    count: dataset?.stats.total ?? 892,
                  },
                  {
                    key: "satoshi" as const,
                    label: t.tabSatoshi,
                    count: dataset?.stats.satoshiForum ?? 543,
                  },
                  {
                    key: "email" as const,
                    label: t.tabEmail,
                    count: dataset?.stats.emails ?? 72,
                  },
                  {
                    key: "debates" as const,
                    label: t.tabDebates,
                    count: debateTotalCount,
                  },
                  {
                    key: "duels" as const,
                    label: t.tabDuels,
                    count: duelEntryCount,
                  },
                ]
              ).map((tab) => {
                const active = filterTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectFilterTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors tabular-nums ${
                      active
                        ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                        : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-slate-500 hover:text-slate-100"
                    }`}
                  >
                    {tab.key === "duels" && (
                      <Swords className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        active ? "text-[#F7931A]" : "text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hot Topic Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#2B374A]/80 pt-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              {t.hotTopicsLabel}:
            </span>
            {HOT_TOPIC_PRESETS.map((preset) => {
              const active = activeTag === preset.tag;
              return (
                <button
                  key={preset.tag}
                  type="button"
                  onClick={() => handleSelectHotTag(preset.tag, preset.featuredId)}
                  title={
                    lang === "zh" ? preset.descriptionZh : preset.descriptionEn
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "border-[#F7931A] bg-[#F7931A] font-medium text-[#0F141C]"
                      : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                  }`}
                >
                  <span>{lang === "zh" ? preset.labelZh : preset.labelEn}</span>
                </button>
              );
            })}

            {(query || activeTag || filterTab !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveTag(null);
                  setFilterTab("all");
                }}
                className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:text-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.emptyAction}</span>
              </button>
            )}
          </div>
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-6 text-sm text-red-200">
            {t.errorText}
          </div>
        )}

        {!dataset && !loadError && (
          <div className="rounded-xl border border-[#2B374A] bg-[#161D29] p-10 text-center font-mono text-sm text-slate-400">
            {t.loadingText}
          </div>
        )}

        {dataset && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Left / Top: Scrollable Archive List */}
            <div className="min-w-0 lg:col-span-5 flex flex-col rounded-xl border border-[#2B374A] bg-[#161D29] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#2B374A] bg-[#101621] px-4 py-2.5 text-xs text-slate-400 tabular-nums">
                <span>
                  {t.resultsCount(visibleItems.length, filteredItems.length)}
                </span>
                {activeTag && (
                  <span className="font-mono text-[#F9BA56]">#{activeTag}</span>
                )}
              </div>

              {filteredItems.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-slate-400">{t.emptyTitle}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setActiveTag(null);
                      setFilterTab("all");
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#2B374A] bg-[#0F141C] px-3 py-1.5 text-xs text-slate-200 hover:border-[#F7931A]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t.emptyAction}</span>
                  </button>
                </div>
              ) : (
                <div className="max-h-[460px] lg:max-h-[980px] overflow-y-auto divide-y divide-[#2B374A]/70">
                  {visibleItems.map((item) => {
                    const isSelected = selectedEntry?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectEntry(item)}
                        className={`w-full text-left px-4 py-3.5 transition-colors focus:outline-none ${
                          isSelected
                            ? "bg-[#1C2636] border-l-2 border-l-[#F7931A]"
                            : "hover:bg-[#1A2230] border-l-2 border-l-transparent"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5 flex-wrap">
                            {item.sourcePlatform === "email" ? (
                              <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                            )}
                            <span
                              className={`truncate text-xs font-medium ${
                                item.isSatoshi
                                  ? "text-[#F9BA56]"
                                  : "text-slate-300"
                              }`}
                            >
                              {item.author}
                            </span>
                            {item.disputedOutlier && (
                              <span className="shrink-0 rounded border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] text-red-300">
                                {t.outlierBadge}
                              </span>
                            )}
                            {!item.disputedOutlier && item.duelPartnerId && (
                              <span className="shrink-0 rounded border border-[#F7931A]/35 bg-[#F7931A]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#F9BA56]">
                                {t.duelBadge}
                              </span>
                            )}
                            {!item.disputedOutlier &&
                              !item.duelPartnerId &&
                              item.featured && (
                                <span className="shrink-0 rounded bg-[#F7931A]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#F7931A]">
                                  {t.featuredBadge}
                                </span>
                              )}
                          </div>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                            {item.timestampBeijing.slice(0, 10)}
                          </span>
                        </div>

                        <p className="mt-1.5 line-clamp-1 text-sm font-medium text-slate-100">
                          {item.threadTitle}
                        </p>

                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                          {item.text.replace(/^>\s*/gm, "").slice(0, 190)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                            <span>#{item.id}</span>
                            <span className="text-slate-600">·</span>
                            <span>{getSourcePlatformBadge(item)}</span>
                          </div>
                          {item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {item.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded border border-[#2B374A] bg-[#0F141C] px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  {visibleCount < filteredItems.length && (
                    <div className="p-3 bg-[#101621]">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                        className="w-full rounded-lg border border-[#2B374A] bg-[#161D29] py-2 text-xs font-medium text-slate-200 hover:border-[#F7931A] hover:text-[#F9BA56] tabular-nums"
                      >
                        {t.loadMore(filteredItems.length - visibleCount)}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right / Bottom: Archive Inspector & Multi-Format Card Studio */}
            <div className="min-w-0 lg:col-span-7 flex flex-col gap-5">
              {selectedEntry && (
                <>
                  {/* Inspector Card */}
                  <div className="rounded-xl border border-[#2B374A] bg-[#161D29] overflow-hidden">
                    <div className="h-1.5 w-full bg-[#F7931A]" />
                    <div className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
                                selectedEntry.isSatoshi
                                  ? "border-[#F7931A]/40 bg-[#F7931A]/15 text-[#F9BA56]"
                                  : "border-[#2B374A] bg-[#0F141C] text-slate-300"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  selectedEntry.isSatoshi
                                    ? "bg-[#F7931A]"
                                    : "bg-slate-400"
                                }`}
                              />
                              {selectedEntry.author}
                            </span>

                            <span className="rounded-md border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[11px] text-slate-400">
                              {getSourcePlatformBadge(selectedEntry)}
                            </span>

                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                                selectedEntry.disputedOutlier
                                  ? "border-red-500/45 bg-red-500/15 text-red-300"
                                  : "border-[#F7931A]/30 bg-[#F7931A]/10 text-[#F9BA56]"
                              }`}
                            >
                              {formatBitcoinDayLabel(selectedEntry)}
                            </span>

                            <span className="font-mono text-xs text-[#F7931A]">
                              #{selectedEntry.id}
                            </span>
                          </div>

                          <h3 className="mt-2.5 text-lg font-semibold leading-snug text-slate-50 break-words">
                            {selectedEntry.threadTitle}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs tabular-nums text-slate-400">
                            <span>
                              {t.beijingTimeLabel}:{" "}
                              <strong className="font-medium text-slate-200">
                                {selectedEntry.timestampBeijing}
                              </strong>
                            </span>
                            <span className="text-slate-500">
                              {formatUtcCompact(selectedEntry.timestampUtc)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyDeepLink}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B374A] bg-[#0F141C] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#F7931A] hover:text-[#F9BA56]"
                          >
                            {copiedLink ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span>{t.copiedDeepLink}</span>
                              </>
                            ) : (
                              <>
                                <Link2 className="h-3.5 w-3.5" />
                                <span>{t.copyDeepLink}</span>
                              </>
                            )}
                          </button>

                          {selectedEntry.sourceUrl && (
                            <a
                              href={selectedEntry.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B374A] bg-[#0F141C] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100"
                            >
                              <span>{t.originalLink}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>

                      {selectedEntry.disputedOutlier && (
                        <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                          <span>{t.outlierNotice}</span>
                        </div>
                      )}

                      {duelPartnerEntry && (
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F7931A]/30 bg-[#F7931A]/10 px-3 py-2 text-xs">
                          <div className="flex items-center gap-2 text-slate-200">
                            <Swords className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                            <span>
                              {t.duelPartnerPrefix}:{" "}
                              <strong className="text-[#F9BA56]">
                                {duelPartnerEntry.author}
                              </strong>{" "}
                              <span className="font-mono text-slate-400">
                                (#{duelPartnerEntry.id} ·{" "}
                                {selectedEntry.duelDeltaLabel})
                              </span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCardFormat("duel")}
                            className="rounded border border-[#F7931A]/50 bg-[#0F141C] px-2.5 py-1 font-mono text-[11px] font-medium text-[#F9BA56] hover:bg-[#F7931A] hover:text-[#0F141C] transition-colors"
                          >
                            {t.switchToDuel}
                          </button>
                        </div>
                      )}

                      {/* Selection Toolbar */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2B374A] bg-[#101621] px-3 py-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-300">
                          <Highlighter className="h-3.5 w-3.5 shrink-0 text-[#F9BA56]" />
                          <span>
                            {customDragHighlight
                              ? t.customSelectionActive
                              : t.inspectorHint}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                          {!customDragHighlight && (
                            <span className="text-[#F9BA56]">
                              {t.selectedCountLabel(
                                selectedSentenceIndices.length
                              )}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={handleResetHighlight}
                            className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-100"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>{t.resetHighlight}</span>
                          </button>
                        </div>
                      </div>

                      {/* Interactive Sentence / Drag-Select Post Body */}
                      <div
                        ref={passageRef}
                        onMouseUp={handlePassageDragEnd}
                        onTouchEnd={handlePassageDragEnd}
                        className="mt-4 max-h-[280px] overflow-y-auto rounded-lg border border-[#2B374A] bg-[#0F141C] p-4 space-y-3 text-sm leading-7 text-slate-200 selection:bg-[#F9BA56]/35 selection:text-[#FFF7E8]"
                      >
                        {paragraphGroups.map((group) => (
                          <div
                            key={group.paragraphIndex}
                            className={
                              group.isQuote
                                ? "border-l-2 border-[#2B374A] pl-3.5 text-slate-400"
                                : ""
                            }
                          >
                            {group.items.map((sentence) => {
                              if (sentence.isQuoteHeader) {
                                return (
                                  <div
                                    key={sentence.index}
                                    className="mb-1 font-mono text-[11px] text-slate-500"
                                  >
                                    {sentence.text}
                                  </div>
                                );
                              }
                              const isHighlighted =
                                !customDragHighlight &&
                                selectedSentenceIndices.includes(sentence.index);
                              return (
                                <span
                                  key={sentence.index}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() =>
                                    handleToggleSentence(sentence.index)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      handleToggleSentence(sentence.index);
                                    }
                                  }}
                                  className={`mr-1.5 inline cursor-pointer rounded px-1 py-0.5 transition-colors break-words ${
                                    isHighlighted
                                      ? "bg-[#F9BA56]/28 text-[#FFF7E8] ring-1 ring-[#F9BA56]/55"
                                      : "hover:bg-[#1E293B] hover:text-slate-50"
                                  }`}
                                >
                                  {sentence.text}
                                </span>
                              );
                            })}
                          </div>
                        ))}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-500">
                        <span className="truncate">
                          {getSourceShortLabel(selectedEntry)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Format Highlight Card Studio */}
                  <div className="rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-slate-500">
                          {t.formatLabel}:
                        </span>
                        {(
                          [
                            {
                              key: "16:9" as const,
                              label: t.format169,
                              icon: RectangleHorizontal,
                            },
                            {
                              key: "4:5" as const,
                              label: t.format45,
                              icon: RectangleVertical,
                            },
                            {
                              key: "duel" as const,
                              label: t.formatDuel,
                              icon: Columns2,
                            },
                          ]
                        ).map((opt) => {
                          const Icon = opt.icon;
                          const active = cardFormat === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => setCardFormat(opt.key)}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                active
                                  ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                                  : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-slate-500 hover:text-slate-100"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {t.previewLabel} · {activeDims.width}×{activeDims.height}
                      </span>
                    </div>

                    {/* Optional Annotation Input */}
                    <div className="mb-4">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="archive-card-annotation"
                          className="text-xs font-medium text-slate-300"
                        >
                          {t.annotationLabel}
                        </label>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {annotation.length}/120
                        </span>
                      </div>
                      <input
                        id="archive-card-annotation"
                        type="text"
                        maxLength={120}
                        value={annotation}
                        onChange={(e) => setAnnotation(e.target.value)}
                        placeholder={t.annotationPlaceholder}
                        className="w-full rounded-lg border border-[#2B374A] bg-[#0F141C] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#F7931A] focus:outline-none"
                      />
                    </div>

                    {/* Live Canvas Preview */}
                    <div className="overflow-hidden rounded-lg border border-[#2B374A] bg-[#0F141C] p-2">
                      <canvas
                        ref={previewCanvasRef}
                        width={activeDims.width}
                        height={activeDims.height}
                        className={
                          cardFormat === "4:5"
                            ? "mx-auto block aspect-[4/5] w-full max-w-[380px] h-auto rounded"
                            : "block aspect-video w-full h-auto rounded"
                        }
                      />
                    </div>

                    {/* X Reply Ammo Action Bar */}
                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                      <button
                        type="button"
                        onClick={handleCopyPng}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#F7931A] px-4 py-2.5 text-sm font-semibold text-[#0F141C] transition-colors hover:bg-[#F9BA56]"
                      >
                        {copiedPngStatus !== "idle" ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" />
                            <span>
                              {copiedPngStatus === "clipboard"
                                ? t.copiedPngClipboard
                                : t.copiedPngFallback}
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 shrink-0" />
                            <span>{t.copyPngButton}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleExportPng}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#F7931A] hover:text-[#F9BA56]"
                      >
                        {exportedPng ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span>{t.exportedButton}</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            <span>{t.exportButton}</span>
                          </>
                        )}
                      </button>

                      <a
                        href={postToXHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#F7931A] hover:text-[#F9BA56]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{t.postToXButton}</span>
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default SatoshiArchiveSection;
