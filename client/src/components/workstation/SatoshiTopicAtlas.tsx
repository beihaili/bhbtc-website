import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  Filter,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  ATLAS_CORE_TOPICS,
  ATLAS_TOPIC_META,
  type AtlasDataset,
  type AtlasSortMode,
  type AtlasTopicId,
  computeAtlasSourceBreakdown,
  filterAtlasEntries,
  formatAtlasDayStamp,
  formatAtlasPlatform,
  isSafeAtlasId,
  loadTopicAtlas,
  resolveMonthFilterForOutlierToggle,
  sanitizeExternalHttpUrl,
} from "@/data/topicAtlas";
import type { ArchiveSourcePlatform } from "@/data/satoshiArchive";
import { navigateToArchiveId } from "@/lib/forensicsWarRoomCanvas";

export interface SatoshiTopicAtlasProps {
  lang: "zh" | "en";
}

const PAGE_SIZE = 18;

const COPY = {
  zh: {
    eyebrow: "SEMANTIC TOPIC ATLAS · 582 SATOSHI ENTRIES",
    title: "中本聪 582 原档语义主题图谱",
    subtitle:
      "基于仓库 satoshi-archive.json 的确定性离线索引，将全部 582 条中本聪记录（581 条 2008–2010 核实原档 + 1 条 2014 争议样本）按六大协议主题聚类并映射到连续月度热力图。",
    statTotal: "中本聪全量",
    statVerified: "2008–2010 核实",
    statCore: "六大协议主题",
    statGeneral: "工程与运维",
    outlierToggleOn: "已含 2014 争议样本 (p2p-post14)",
    outlierToggleOff: "仅看 581 条核实样本",
    allTopics: "全部主题",
    heatmapTitle: "月度主题热力图（2008-10 → 2010-12）",
    heatmapHint: "点击任意非零色块按「月份 × 主题」交叉筛选；留白月份真实反映历史静默期。",
    heatmapHoverIdle: "悬停或聚焦色块查看精确条数",
    heatmapDisputedCol: "2014-03* 争议",
    intensityLow: "低",
    intensityHigh: "高",
    searchPlaceholder: "搜索原档 ID、标题、关键词或英文原文摘录…",
    clearSearch: "清空搜索",
    platformAll: "全部来源",
    platformBct: "Bitcointalk",
    platformP2p: "P2P Foundation",
    platformEmail: "早期邮件",
    sortFeatured: "经典优先",
    sortOldest: "时间正序",
    sortNewest: "时间倒序",
    sortLabel: "排序方式",
    activeFilters: "当前筛选",
    resetFilters: "重置筛选",
    resultCount: (shown: number, total: number) => `显示 ${shown} / ${total} 条`,
    loadMore: (remaining: number) => `加载更多（剩余 ${remaining} 条）`,
    openCardStudio: "在制卡台打开",
    ogCard: "分享卡",
    sourceLink: "原文出处",
    emptyTitle: "当前筛选条件下暂无匹配记录",
    loadingText: "正在加载语义主题图谱索引…",
    errorText: "主题图谱加载失败，请刷新页面重试。",
    featuredBadge: "经典",
    outlierBadge: "2014 争议样本",
  },
  en: {
    eyebrow: "SEMANTIC TOPIC ATLAS · 582 SATOSHI ENTRIES",
    title: "Satoshi 582-Archive Semantic Topic Atlas",
    subtitle:
      "Deterministic offline index over satoshi-archive.json mapping all 582 Satoshi entries (581 verified 2008–2010 + 1 disputed 2014 outlier) into 6 protocol clusters with a continuous monthly heatmap.",
    statTotal: "Total Satoshi",
    statVerified: "Verified 2008–10",
    statCore: "Core Clusters",
    statGeneral: "Engineering",
    outlierToggleOn: "Showing 2014 outlier (p2p-post14)",
    outlierToggleOff: "Verified 581 only",
    allTopics: "All Topics",
    heatmapTitle: "Monthly Topic Heatmap (2008-10 → 2010-12)",
    heatmapHint:
      "Click any non-zero cell to cross-filter by month × topic. Blank months preserve real historical quiet periods.",
    heatmapHoverIdle: "Hover or focus a cell to inspect exact count",
    heatmapDisputedCol: "2014-03* Outlier",
    intensityLow: "Low",
    intensityHigh: "High",
    searchPlaceholder: "Search archive ID, title, keyword, or verbatim excerpt…",
    clearSearch: "Clear search",
    platformAll: "All Sources",
    platformBct: "Bitcointalk",
    platformP2p: "P2P Foundation",
    platformEmail: "Email",
    sortFeatured: "Featured First",
    sortOldest: "Oldest First",
    sortNewest: "Newest First",
    sortLabel: "Sort order",
    activeFilters: "Active Filters",
    resetFilters: "Reset",
    resultCount: (shown: number, total: number) =>
      `Showing ${shown} of ${total}`,
    loadMore: (remaining: number) => `Load more (${remaining} remaining)`,
    openCardStudio: "Open in Archive",
    ogCard: "OG Card",
    sourceLink: "Source",
    emptyTitle: "No Satoshi entries match the active filters.",
    loadingText: "Loading semantic topic atlas index…",
    errorText: "Unable to load topic atlas data. Please refresh and try again.",
    featuredBadge: "Classic",
    outlierBadge: "2014 Outlier",
  },
} as const;

function getHeatColor(count: number, maxCount: number, disputed: boolean): string {
  if (count <= 0) return "rgba(30, 39, 54, 0.7)";
  if (disputed) return "rgba(239, 68, 68, 0.72)";
  const ratio = Math.min(1, Math.log1p(count) / Math.log1p(Math.max(maxCount, 1)));
  if (ratio < 0.28) return "rgba(247, 147, 26, 0.24)";
  if (ratio < 0.52) return "rgba(247, 147, 26, 0.45)";
  if (ratio < 0.78) return "rgba(247, 147, 26, 0.72)";
  return "rgba(247, 147, 26, 0.96)";
}

export function SatoshiTopicAtlas({ lang }: SatoshiTopicAtlasProps) {
  const t = COPY[lang];

  const [atlas, setAtlas] = useState<AtlasDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedTopic, setSelectedTopic] = useState<AtlasTopicId | "all">("all");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [platform, setPlatform] = useState<ArchiveSourcePlatform | "all">("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [sort, setSort] = useState<AtlasSortMode>("featured");
  const [includeOutlier, setIncludeOutlier] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [hoveredCell, setHoveredCell] = useState<{
    month: string;
    topic: AtlasTopicId;
    count: number;
    disputed: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    loadTopicAtlas()
      .then((data) => {
        if (active) setAtlas(data);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedTopic, selectedMonth, platform, deferredQuery, sort, includeOutlier]);

  const timelineCols = useMemo(() => {
    if (!atlas) return [];
    return atlas.timeline.filter((col) => includeOutlier || !col.disputed);
  }, [atlas, includeOutlier]);

  const maxCellCount = useMemo(() => {
    let max = 1;
    for (const col of timelineCols) {
      if (col.disputed) continue;
      for (const topic of ATLAS_CORE_TOPICS) {
        if (col.counts[topic] > max) max = col.counts[topic];
      }
    }
    return max;
  }, [timelineCols]);

  const filteredEntries = useMemo(() => {
    if (!atlas) return [];
    return filterAtlasEntries(atlas.entries, {
      topic: selectedTopic,
      month: selectedMonth,
      platform,
      query: deferredQuery,
      includeOutlier,
      sort,
    });
  }, [atlas, selectedTopic, selectedMonth, platform, deferredQuery, includeOutlier, sort]);

  const shownEntries = filteredEntries.slice(0, visibleCount);
  const remaining = Math.max(0, filteredEntries.length - shownEntries.length);
  const activeSourceBreakdown = useMemo(() => {
    if (!atlas) {
      return { bitcointalk: 0, p2pfoundation: 0, email: 0 };
    }
    return computeAtlasSourceBreakdown(atlas.entries, includeOutlier);
  }, [atlas, includeOutlier]);

  const toggleOutlier = () => {
    const next = !includeOutlier;
    setIncludeOutlier(next);
    if (atlas) {
      setSelectedMonth((cur) =>
        resolveMonthFilterForOutlierToggle(atlas.timeline, cur, next)
      );
    }
  };

  const hasActiveFilter =
    selectedTopic !== "all" ||
    selectedMonth !== null ||
    platform !== "all" ||
    query.trim().length > 0;

  const resetFilters = () => {
    setSelectedTopic("all");
    setSelectedMonth(null);
    setPlatform("all");
    setQuery("");
    setSort("featured");
  };

  const toggleCell = (month: string, topic: AtlasTopicId, count: number) => {
    if (count <= 0) return;
    if (selectedMonth === month && selectedTopic === topic) {
      setSelectedMonth(null);
      setSelectedTopic("all");
    } else {
      setSelectedMonth(month);
      setSelectedTopic(topic);
    }
  };

  const activeTopicCounts = atlas
    ? includeOutlier
      ? atlas.stats.topicCounts
      : atlas.stats.verifiedTopicCounts
    : null;

  const denominator = atlas
    ? includeOutlier
      ? atlas.stats.totalSatoshi
      : atlas.stats.verifiedSatoshi2008To2010
    : 581;

  return (
    <section
      id="atlas"
      className="border-t border-[#2B374A] bg-[#0F141C] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F7931A]">
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>{t.eyebrow}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#E6EDF3] sm:text-3xl lg:text-4xl">
              {t.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-[15px]">
              {t.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleOutlier}
            aria-pressed={includeOutlier}
            className={`inline-flex shrink-0 items-center gap-2 self-start rounded-md border px-3 py-2 text-xs font-medium transition-colors duration-150 lg:self-auto ${
              includeOutlier
                ? "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5] hover:bg-[#EF4444]/15"
                : "border-[#2B374A] bg-[#161D29] text-[#CBD5E1] hover:border-[#F7931A]/50"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{includeOutlier ? t.outlierToggleOn : t.outlierToggleOff}</span>
          </button>
        </div>

        {/* Loading / Error */}
        {loadError && (
          <div className="mt-8 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-6 text-sm text-[#FCA5A5]">
            {t.errorText}
          </div>
        )}

        {!atlas && !loadError && (
          <div className="mt-8 rounded-lg border border-[#2B374A] bg-[#161D29] p-8 text-center font-mono text-xs text-[#94A3B8]">
            {t.loadingText}
          </div>
        )}

        {atlas && activeTopicCounts && (
          <div className="mt-8 space-y-6">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#E6EDF3]">
                  {atlas.stats.totalSatoshi}
                </div>
                <div className="mt-1 text-xs text-[#94A3B8]">{t.statTotal}</div>
              </div>
              <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#F7931A]">
                  {atlas.stats.verifiedSatoshi2008To2010}
                </div>
                <div className="mt-1 text-xs text-[#94A3B8]">
                  {t.statVerified}
                </div>
              </div>
              <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">
                  {atlas.stats.coreClassifiedCount}
                </div>
                <div className="mt-1 text-xs text-[#94A3B8]">{t.statCore}</div>
              </div>
              <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#CBD5E1]">
                  {atlas.stats.generalCount}
                </div>
                <div className="mt-1 text-xs text-[#94A3B8]">
                  {t.statGeneral}
                </div>
              </div>
            </div>

            {/* Topic Cluster Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                aria-pressed={selectedTopic === "all"}
                onClick={() => setSelectedTopic("all")}
                className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                  selectedTopic === "all"
                    ? "border-[#F7931A] bg-[#F7931A]/10"
                    : "border-[#2B374A] bg-[#161D29] hover:border-[#3D4E68]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#E6EDF3]">
                    {t.allTopics}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-[#F7931A]">
                    {denominator}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8]">
                  {lang === "zh"
                    ? `Bitcointalk ${activeSourceBreakdown.bitcointalk} · P2P ${activeSourceBreakdown.p2pfoundation} · 邮件 ${activeSourceBreakdown.email}`
                    : `Bitcointalk ${activeSourceBreakdown.bitcointalk} · P2P ${activeSourceBreakdown.p2pfoundation} · Email ${activeSourceBreakdown.email}`}
                </p>
              </button>

              {ATLAS_CORE_TOPICS.map((topicId) => {
                const meta = ATLAS_TOPIC_META[topicId];
                const count = activeTopicCounts[topicId];
                const pct = ((count / Math.max(denominator, 1)) * 100).toFixed(1);
                const active = selectedTopic === topicId;
                return (
                  <button
                    key={topicId}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSelectedTopic((prev) =>
                        prev === topicId ? "all" : topicId
                      )
                    }
                    className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                      active
                        ? "border-[#F7931A] bg-[#1B2433]"
                        : "border-[#2B374A] bg-[#161D29] hover:border-[#3D4E68]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#E6EDF3]">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                        {meta.label[lang]}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#CBD5E1]">
                        {count}
                        <span className="ml-1 font-normal text-[#7D8DA6]">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                      {meta.description[lang]}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={selectedTopic === "general"}
                onClick={() =>
                  setSelectedTopic((prev) =>
                    prev === "general" ? "all" : "general"
                  )
                }
                className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                  selectedTopic === "general"
                    ? "border-[#94A3B8] bg-[#1B2433]"
                    : "border-[#2B374A] bg-[#161D29] hover:border-[#3D4E68]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#E6EDF3]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#94A3B8]" />
                    {ATLAS_TOPIC_META.general.label[lang]}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#CBD5E1]">
                    {activeTopicCounts.general}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                  {ATLAS_TOPIC_META.general.description[lang]}
                </p>
              </button>
            </div>

            {/* Interactive Timeline Heatmap */}
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#E6EDF3]">
                    {t.heatmapTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {t.heatmapHint}
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#94A3B8]">
                  <span>{t.intensityLow}</span>
                  <span className="flex gap-1">
                    <span className="h-3 w-3 rounded-[2px] border border-[#2B374A] bg-[#1E2736]" />
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: "rgba(247, 147, 26, 0.24)" }}
                    />
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: "rgba(247, 147, 26, 0.45)" }}
                    />
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: "rgba(247, 147, 26, 0.72)" }}
                    />
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: "rgba(247, 147, 26, 0.96)" }}
                    />
                  </span>
                  <span>{t.intensityHigh}</span>
                </div>
              </div>

              <div className="mt-3 min-h-[20px] font-mono text-[11px] text-[#F9BA56]">
                {hoveredCell ? (
                  <span>
                    {hoveredCell.month}
                    {hoveredCell.disputed ? "*" : ""} ·{" "}
                    {ATLAS_TOPIC_META[hoveredCell.topic].label[lang]} ·{" "}
                    {hoveredCell.count} {lang === "zh" ? "条" : "entries"}
                  </span>
                ) : (
                  <span className="text-[#7D8DA6]">{t.heatmapHoverIdle}</span>
                )}
              </div>

              <div className="mt-2 overflow-x-auto pb-2">
                <div className="min-w-[780px]">
                  {/* Month Labels */}
                  <div className="grid grid-cols-[120px_1fr] items-end gap-2">
                    <div />
                    <div
                      className="grid gap-1"
                      style={{
                        gridTemplateColumns: `repeat(${timelineCols.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {timelineCols.map((col, idx) => {
                        const showLabel =
                          col.disputed ||
                          idx === 0 ||
                          idx === timelineCols.length - 1 ||
                          col.month.endsWith("-01") ||
                          col.month.endsWith("-07");
                        return (
                          <div
                            key={`${col.month}-${col.disputed ? "d" : "v"}`}
                            title={col.disputed ? t.heatmapDisputedCol : col.month}
                            className={`text-center font-mono text-[9px] tabular-nums ${
                              col.disputed
                                ? "text-[#FCA5A5]"
                                : selectedMonth === col.month
                                  ? "font-bold text-[#F7931A]"
                                  : "text-[#7D8DA6]"
                            }`}
                          >
                            {col.disputed
                              ? "14*"
                              : showLabel
                                ? col.month.slice(2)
                                : ""}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Topic Rows */}
                  <div className="mt-1.5 space-y-1.5">
                    {ATLAS_CORE_TOPICS.map((topicId) => {
                      const meta = ATLAS_TOPIC_META[topicId];
                      return (
                        <div
                          key={topicId}
                          className="grid grid-cols-[120px_1fr] items-center gap-2"
                        >
                          <button
                            type="button"
                            aria-pressed={selectedTopic === topicId}
                            onClick={() =>
                              setSelectedTopic((prev) =>
                                prev === topicId ? "all" : topicId
                              )
                            }
                            className={`truncate text-left text-[11px] font-medium transition-colors ${
                              selectedTopic === topicId
                                ? "text-[#F9BA56]"
                                : "text-[#CBD5E1] hover:text-[#E6EDF3]"
                            }`}
                          >
                            {meta.shortLabel[lang]}
                          </button>
                          <div
                            className="grid gap-1"
                            style={{
                              gridTemplateColumns: `repeat(${timelineCols.length}, minmax(0, 1fr))`,
                            }}
                          >
                            {timelineCols.map((col) => {
                              const count = col.counts[topicId] ?? 0;
                              const isSelected =
                                selectedMonth === col.month &&
                                selectedTopic === topicId;
                              return (
                                <button
                                  key={`${topicId}-${col.month}-${col.disputed ? "d" : "v"}`}
                                  type="button"
                                  disabled={count === 0}
                                  aria-pressed={isSelected}
                                  aria-label={`${col.disputed ? t.heatmapDisputedCol : col.month} · ${meta.label[lang]}: ${count}`}
                                  onClick={() =>
                                    toggleCell(col.month, topicId, count)
                                  }
                                  onMouseEnter={() =>
                                    setHoveredCell({
                                      month: col.month,
                                      topic: topicId,
                                      count,
                                      disputed: col.disputed,
                                    })
                                  }
                                  onFocus={() =>
                                    setHoveredCell({
                                      month: col.month,
                                      topic: topicId,
                                      count,
                                      disputed: col.disputed,
                                    })
                                  }
                                  onBlur={() => setHoveredCell(null)}
                                  onMouseLeave={() => setHoveredCell(null)}
                                  className={`h-6 rounded-[3px] border transition-transform duration-100 ${
                                    col.disputed ? "ml-1.5 " : ""
                                  }${
                                    isSelected
                                      ? "scale-105 border-[#E6EDF3] ring-1 ring-[#F7931A]"
                                      : count > 0
                                        ? "border-[#2B374A]/80 hover:scale-105 hover:border-[#F9BA56]"
                                        : "cursor-default border-[#1E2736]"
                                  }`}
                                  style={{
                                    backgroundColor: getHeatColor(
                                      count,
                                      maxCellCount,
                                      col.disputed
                                    ),
                                  }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col gap-3 rounded-lg border border-[#2B374A] bg-[#161D29] p-4 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  className="h-9 w-full rounded-md border border-[#2B374A] bg-[#0F141C] pl-9 pr-9 text-xs text-[#E6EDF3] placeholder:text-[#64748B] focus:border-[#F7931A] focus:outline-none sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label={t.clearSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#E6EDF3]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-md border border-[#2B374A] bg-[#0F141C] p-0.5">
                  {(
                    [
                      ["all", t.platformAll],
                      ["bitcointalk", t.platformBct],
                      ["p2pfoundation", t.platformP2p],
                      ["email", t.platformEmail],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={platform === val}
                      onClick={() => setPlatform(val)}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                        platform === val
                          ? "bg-[#243044] text-[#F9BA56]"
                          : "text-[#8B9BB4] hover:text-[#E6EDF3]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as AtlasSortMode)}
                  aria-label={t.sortLabel}
                  className="h-9 rounded-md border border-[#2B374A] bg-[#0F141C] px-2.5 text-xs text-[#CBD5E1] focus:border-[#F7931A] focus:outline-none"
                >
                  <option value="featured">{t.sortFeatured}</option>
                  <option value="oldest">{t.sortOldest}</option>
                  <option value="newest">{t.sortNewest}</option>
                </select>
              </div>
            </div>

            {/* Active Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#CBD5E1]">
                  <Filter className="h-3.5 w-3.5 text-[#F7931A]" />
                  {t.resultCount(shownEntries.length, filteredEntries.length)}
                </span>
                {selectedTopic !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedTopic("all")}
                    className="inline-flex items-center gap-1 rounded-full border border-[#F7931A]/40 bg-[#F7931A]/12 px-2.5 py-0.5 text-[11px] text-[#F9BA56]"
                  >
                    {ATLAS_TOPIC_META[selectedTopic].label[lang]}
                    <X className="h-3 w-3" />
                  </button>
                )}
                {selectedMonth && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(null)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-2.5 py-0.5 font-mono text-[11px] text-[#7DD3FC]"
                  >
                    {selectedMonth}
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 text-[11px] text-[#CBD5E1] hover:border-[#F7931A]/50 hover:text-[#F9BA56]"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t.resetFilters}
                </button>
              )}
            </div>

            {/* Explorer Grid */}
            {shownEntries.length === 0 ? (
              <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-10 text-center">
                <p className="text-sm text-[#94A3B8]">{t.emptyTitle}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#F7931A]/40 bg-[#F7931A]/12 px-3 py-1.5 text-xs font-medium text-[#F9BA56]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {shownEntries.map((entry) => {
                  const safeUrl = sanitizeExternalHttpUrl(entry.sourceUrl);
                  return (
                    <article
                      key={entry.id}
                      className="flex flex-col justify-between rounded-lg border border-[#2B374A] bg-[#161D29] p-4 transition-colors duration-150 hover:border-[#3D4E68]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                            {entry.timestampUtc.slice(0, 10)} ·{" "}
                            {formatAtlasDayStamp(entry)}
                          </span>
                          <span className="rounded border border-[#2B374A] bg-[#0F141C] px-1.5 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
                            {formatAtlasPlatform(entry.sourcePlatform, lang)}
                          </span>
                        </div>

                        <h4 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-[#E6EDF3]">
                          {entry.threadTitle}
                        </h4>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {entry.featured && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#F7931A]/40 bg-[#F7931A]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#F9BA56]">
                              <Sparkles className="h-2.5 w-2.5" />
                              {t.featuredBadge}
                            </span>
                          )}
                          {entry.disputedOutlier && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#EF4444]/40 bg-[#EF4444]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#FCA5A5]">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {t.outlierBadge}
                            </span>
                          )}
                          {entry.topics.map((topicId) => (
                            <span
                              key={topicId}
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${ATLAS_TOPIC_META[topicId].badgeClass}`}
                            >
                              {ATLAS_TOPIC_META[topicId].shortLabel[lang]}
                            </span>
                          ))}
                        </div>

                        <p className="mt-2.5 line-clamp-4 font-mono text-[11px] leading-relaxed text-[#CBD5E1]/90">
                          {entry.snippet}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B374A]/80 pt-3">
                        <button
                          type="button"
                          onClick={() => navigateToArchiveId(entry.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F7931A] hover:text-[#F9BA56]"
                        >
                          <span>{t.openCardStudio}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>

                        <div className="flex items-center gap-2.5 font-mono text-[10px]">
                          {entry.hasStaticOg && isSafeAtlasId(entry.id) && (
                            <a
                              href={`/q/${encodeURIComponent(entry.id)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#7DD3FC] hover:underline"
                            >
                              {t.ogCard}
                            </a>
                          )}
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#E6EDF3]"
                            >
                              <span>{t.sourceLink}</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {remaining > 0 && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#2B374A] bg-[#161D29] px-5 py-2.5 text-xs font-semibold text-[#E6EDF3] transition-colors hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                >
                  {t.loadMore(remaining)}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default SatoshiTopicAtlas;
