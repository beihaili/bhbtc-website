import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Quote,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  BITCOIN_MYTHS,
  MYTH_VERDICT_META,
  type MythVerdict,
} from "@/data/bitcoinMyths";
import {
  ATLAS_CORE_TOPICS,
  ATLAS_TOPIC_META,
  type AtlasCoreTopicId,
  type AtlasEntry,
  isSafeAtlasId,
  loadTopicAtlas,
  sanitizeExternalHttpUrl,
} from "@/data/topicAtlas";
import { navigateToArchiveId } from "@/lib/forensicsWarRoomCanvas";

export interface MythBusterScorecardProps {
  lang: "zh" | "en";
}

type ScorecardMode = "reference" | "quiz";

const COPY = {
  zh: {
    eyebrow: "BITCOIN MYTH-BUSTER SCORECARD · VERBATIM PRIMARY SOURCES",
    title: "比特币常见误区原档辟谣计分卡",
    subtitle:
      "精选 12 个高频流传的比特币误解，每条结论均逐字锚定仓库中的中本聪原始邮件或论坛帖，并附协议层技术证据与直达原档深链。",
    modeReference: "核验速查",
    modeQuiz: "自测挑战",
    allTopics: "全部误区",
    expandAll: "全部展开",
    collapseAll: "全部收起",
    resetQuiz: "重置得分",
    statTotal: "已录入误区",
    statCitations: "原档引文数",
    statReviewed: "已核验进度",
    statQuizScore: "自测准确率",
    mythPrefix: "常见误区",
    realityPrefix: "原档结论",
    evidenceTitle: "协议与技术证据",
    sourcesTitle: "中本聪原始出处（逐字核验）",
    quizPrompt: "先作判断：上述说法是否准确？",
    quizCorrect: "判断准确",
    quizWrong: "与原档不符",
    quizYourAnswer: "你的判断",
    quizUnanswered: "待作答",
    progressLabel: "核验或自测完成进度",
    authorLabel: "中本聪",
    openArchive: "原档定位",
    ogCard: "分享卡",
    sourceLink: "原文链接",
    markReviewed: "标记已核验",
    reviewed: "已核验",
    expandDetail: "查看完整证据",
    collapseDetail: "收起详情",
  },
  en: {
    eyebrow: "BITCOIN MYTH-BUSTER SCORECARD · VERBATIM PRIMARY SOURCES",
    title: "Bitcoin Myth-Buster Scorecard",
    subtitle:
      "12 classic Bitcoin misconceptions graded against verbatim primary Satoshi quotes from this repository's archive, paired with protocol-level evidence and deep-links.",
    modeReference: "Reference View",
    modeQuiz: "Self-Quiz Mode",
    allTopics: "All Myths",
    expandAll: "Expand All",
    collapseAll: "Collapse All",
    resetQuiz: "Reset Score",
    statTotal: "Total Myths",
    statCitations: "Verbatim Quotes",
    statReviewed: "Reviewed",
    statQuizScore: "Quiz Accuracy",
    mythPrefix: "Myth",
    realityPrefix: "Verdict Summary",
    evidenceTitle: "Technical & Protocol Evidence",
    sourcesTitle: "Primary Satoshi Sources (Verbatim)",
    quizPrompt: "Make your call first: how does this claim hold up?",
    quizCorrect: "Spot on",
    quizWrong: "Archive disagrees",
    quizYourAnswer: "Your call",
    quizUnanswered: "Unanswered",
    progressLabel: "Review or quiz completion progress",
    authorLabel: "Satoshi",
    openArchive: "Open in Archive",
    ogCard: "OG Card",
    sourceLink: "Source",
    markReviewed: "Mark Verified",
    reviewed: "Verified",
    expandDetail: "Inspect evidence",
    collapseDetail: "Collapse",
  },
} as const;

const TOTAL_CITATIONS = BITCOIN_MYTHS.reduce(
  (sum, item) => sum + item.citations.length,
  0
);

export function MythBusterScorecard({ lang }: MythBusterScorecardProps) {
  const t = COPY[lang];

  const [mode, setMode] = useState<ScorecardMode>("reference");
  const [topicFilter, setTopicFilter] = useState<AtlasCoreTopicId | "all">("all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set([BITCOIN_MYTHS[0].id, BITCOIN_MYTHS[1].id])
  );
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, MythVerdict>>(
    {}
  );
  const [atlasLookup, setAtlasLookup] = useState<Map<string, AtlasEntry>>(
    () => new Map()
  );

  useEffect(() => {
    let active = true;
    loadTopicAtlas()
      .then((data) => {
        if (!active) return;
        const map = new Map<string, AtlasEntry>();
        for (const entry of data.entries) {
          map.set(entry.id, entry);
        }
        setAtlasLookup(map);
      })
      .catch(() => {
        // Archive metadata lookup enhances external source links; internal #archive links always work.
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleMyths = useMemo(() => {
    if (topicFilter === "all") return BITCOIN_MYTHS;
    return BITCOIN_MYTHS.filter((item) => item.topic === topicFilter);
  }, [topicFilter]);

  const quizStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const myth of BITCOIN_MYTHS) {
      const guess = quizAnswers[myth.id];
      if (guess) {
        answered += 1;
        if (guess === myth.verdict) correct += 1;
      }
    }
    return { answered, correct };
  }, [quizAnswers]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleReviewed = (id: string) => {
    setReviewedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleQuizGuess = (mythId: string, guess: MythVerdict) => {
    setQuizAnswers((prev) => ({ ...prev, [mythId]: guess }));
    setReviewedIds((prev) => {
      const next = new Set(prev);
      next.add(mythId);
      return next;
    });
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(mythId);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(new Set(visibleMyths.map((m) => m.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const resetScorecard = () => {
    setQuizAnswers({});
    setReviewedIds(new Set());
  };

  const progressPct = Math.round(
    ((mode === "quiz" ? quizStats.answered : reviewedIds.size) /
      BITCOIN_MYTHS.length) *
      100
  );

  return (
    <section
      id="myths"
      className="border-t border-[#2B374A] bg-[#0B1017] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F7931A]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{t.eyebrow}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#E6EDF3] sm:text-3xl lg:text-4xl">
              {t.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-[15px]">
              {t.subtitle}
            </p>
          </div>

          {/* Mode Toggle */}
          <div
            role="group"
            aria-label={mode === "quiz" ? t.modeQuiz : t.modeReference}
            className="inline-flex shrink-0 items-center self-start rounded-md border border-[#2B374A] bg-[#161D29] p-1 lg:self-auto"
          >
            <button
              type="button"
              aria-pressed={mode === "reference"}
              onClick={() => setMode("reference")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "reference"
                  ? "bg-[#243044] text-[#F9BA56]"
                  : "text-[#94A3B8] hover:text-[#E6EDF3]"
              }`}
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span>{t.modeReference}</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === "quiz"}
              onClick={() => setMode("quiz")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "quiz"
                  ? "bg-[#F7931A] text-[#0F141C]"
                  : "text-[#94A3B8] hover:text-[#E6EDF3]"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{t.modeQuiz}</span>
            </button>
          </div>
        </div>

        {/* Scorecard Telemetry */}
        <div className="mt-8 rounded-lg border border-[#2B374A] bg-[#161D29] p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#E6EDF3]">
                {BITCOIN_MYTHS.length}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">{t.statTotal}</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#F7931A]">
                {TOTAL_CITATIONS}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">
                {t.statCitations}
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">
                {reviewedIds.size}/{BITCOIN_MYTHS.length}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">
                {t.statReviewed}
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#34D399]">
                {quizStats.answered > 0
                  ? `${quizStats.correct}/${quizStats.answered}`
                  : "—"}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">
                {t.statQuizScore}
              </div>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={t.progressLabel}
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#0F141C]"
          >
            <div
              className="h-full rounded-full bg-[#F7931A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Topic Filter & Bulk Actions */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={topicFilter === "all"}
              onClick={() => setTopicFilter("all")}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                topicFilter === "all"
                  ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                  : "border-[#2B374A] bg-[#161D29] text-[#94A3B8] hover:text-[#E6EDF3]"
              }`}
            >
              {t.allTopics} ({BITCOIN_MYTHS.length})
            </button>
            {ATLAS_CORE_TOPICS.map((topicId) => {
              const count = BITCOIN_MYTHS.filter(
                (m) => m.topic === topicId
              ).length;
              if (count === 0) return null;
              const active = topicFilter === topicId;
              return (
                <button
                  key={topicId}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setTopicFilter((prev) =>
                      prev === topicId ? "all" : topicId
                    )
                  }
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                      : "border-[#2B374A] bg-[#161D29] text-[#94A3B8] hover:text-[#E6EDF3]"
                  }`}
                >
                  {ATLAS_TOPIC_META[topicId].shortLabel[lang]} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs">
            <button
              type="button"
              onClick={expandAll}
              className="rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 text-[#CBD5E1] hover:border-[#F7931A]/50"
            >
              {t.expandAll}
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 text-[#CBD5E1] hover:border-[#F7931A]/50"
            >
              {t.collapseAll}
            </button>
            {(reviewedIds.size > 0 || quizStats.answered > 0) && (
              <button
                type="button"
                onClick={resetScorecard}
                className="inline-flex items-center gap-1 rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 text-[#CBD5E1] hover:border-[#F7931A]/50"
              >
                <RotateCcw className="h-3 w-3" />
                {t.resetQuiz}
              </button>
            )}
          </div>
        </div>

        {/* Myth Cards */}
        <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {visibleMyths.map((item) => {
            const topicMeta = ATLAS_TOPIC_META[item.topic];
            const verdictMeta = MYTH_VERDICT_META[item.verdict];
            const isExpanded = expandedIds.has(item.id);
            const isReviewed = reviewedIds.has(item.id);
            const userGuess = quizAnswers[item.id];
            const revealed = mode === "reference" || Boolean(userGuess);
            const firstCitation = item.citations[0];

            return (
              <article
                key={item.id}
                className={`flex flex-col rounded-lg border bg-[#161D29] p-5 transition-colors duration-150 ${
                  isReviewed
                    ? "border-[#34D399]/35"
                    : "border-[#2B374A] hover:border-[#3D4E68]"
                }`}
              >
                {/* Top Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold tabular-nums text-[#F7931A]">
                      #{item.number}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${topicMeta.badgeClass}`}
                    >
                      {topicMeta.shortLabel[lang]}
                    </span>
                  </div>

                  {revealed ? (
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${verdictMeta.badgeClass}`}
                    >
                      {verdictMeta.label[lang]}
                    </span>
                  ) : (
                    <span
                      aria-label={t.quizUnanswered}
                      className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]"
                    >
                      ?
                    </span>
                  )}
                </div>

                {/* Myth Claim */}
                <h3 className="mt-3 text-base font-bold leading-snug text-[#E6EDF3]">
                  <span className="mr-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#7D8DA6]">
                    {t.mythPrefix}:
                  </span>
                  {item.myth[lang]}
                </h3>

                {/* Quiz Prompt when unrevealed */}
                {mode === "quiz" && !userGuess && (
                  <div className="mt-4 rounded-md border border-[#2B374A] bg-[#0F141C] p-3.5">
                    <p className="text-xs text-[#CBD5E1]">{t.quizPrompt}</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(["false", "mostly-false", "nuanced"] as const).map(
                        (choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => handleQuizGuess(item.id, choice)}
                            className="rounded-md border border-[#2B374A] bg-[#161D29] px-3 py-1.5 text-xs font-medium text-[#E6EDF3] transition-colors hover:border-[#F7931A] hover:text-[#F9BA56]"
                          >
                            {MYTH_VERDICT_META[choice].shortLabel[lang]}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Revealed Verdict Summary + Quiz Feedback */}
                {revealed && (
                  <>
                    {mode === "quiz" && userGuess && (
                      <div
                        className={`mt-3 inline-flex items-center gap-1.5 self-start rounded border px-2.5 py-1 text-xs font-medium ${
                          userGuess === item.verdict
                            ? "border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]"
                            : "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]"
                        }`}
                      >
                        {userGuess === item.verdict ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {userGuess === item.verdict
                            ? t.quizCorrect
                            : t.quizWrong}{" "}
                          ({t.quizYourAnswer}:{" "}
                          {MYTH_VERDICT_META[userGuess].shortLabel[lang]})
                        </span>
                      </div>
                    )}

                    <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                      <span className="mr-1.5 font-mono text-[11px] font-semibold text-[#F9BA56]">
                        {t.realityPrefix}:
                      </span>
                      {item.reality[lang]}
                    </p>

                    {/* Preview First Primary Quote */}
                    <blockquote className="mt-3 rounded-md border-l-2 border-[#F7931A] bg-[#0F141C]/90 px-3.5 py-2.5">
                      <p className="font-mono text-[11px] leading-relaxed text-[#E6EDF3]/95">
                        <Quote className="mr-1.5 inline h-3 w-3 text-[#F7931A]" />
                        {firstCitation.exactQuote}
                      </p>
                      <footer className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#94A3B8]">
                        <span>
                          {t.authorLabel} · {firstCitation.timestampUtc.slice(0, 10)} ·{" "}
                          {firstCitation.archiveId}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            navigateToArchiveId(firstCitation.archiveId)
                          }
                          className="inline-flex items-center gap-0.5 font-semibold text-[#F7931A] hover:text-[#F9BA56]"
                        >
                          {t.openArchive}
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </footer>
                    </blockquote>

                    {/* Expanded Evidence & All Citations */}
                    {isExpanded && (
                      <div className="mt-4 space-y-4 border-t border-[#2B374A]/80 pt-4">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            {t.evidenceTitle}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
                            {item.technicalEvidence[lang]}
                          </p>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            {t.sourcesTitle}
                          </div>
                          <div className="mt-2 space-y-2.5">
                            {item.citations.map((cite, idx) => {
                              const entry = atlasLookup.get(cite.archiveId);
                              const safeUrl = entry
                                ? sanitizeExternalHttpUrl(entry.sourceUrl)
                                : null;
                              return (
                                <div
                                  key={`${cite.archiveId}-${idx}`}
                                  className="rounded-md border border-[#2B374A] bg-[#0F141C] p-3"
                                >
                                  <p className="font-mono text-[11px] leading-relaxed text-[#E6EDF3]">
                                    &ldquo;{cite.exactQuote}&rdquo;
                                  </p>
                                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#94A3B8]">
                                    {cite.contextNote[lang]}
                                  </p>
                                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                                    <span className="text-[#7D8DA6]">
                                      {cite.archiveId} ·{" "}
                                      {cite.timestampUtc.replace("T", " ").replace("Z", " UTC")}
                                    </span>
                                    <div className="flex items-center gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          navigateToArchiveId(cite.archiveId)
                                        }
                                        className="inline-flex items-center gap-0.5 font-semibold text-[#F7931A] hover:text-[#F9BA56]"
                                      >
                                        {t.openArchive}
                                        <ArrowUpRight className="h-3 w-3" />
                                      </button>
                                      {entry?.hasStaticOg && isSafeAtlasId(cite.archiveId) && (
                                        <a
                                          href={`/q/${encodeURIComponent(cite.archiveId)}`}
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
                                          className="inline-flex items-center gap-0.5 text-[#94A3B8] hover:text-[#E6EDF3]"
                                        >
                                          {t.sourceLink}
                                          <ExternalLink className="h-2.5 w-2.5" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Row */}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpand(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] hover:text-[#F9BA56]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            <span>{t.collapseDetail}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            <span>{t.expandDetail}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleReviewed(item.id)}
                        aria-pressed={isReviewed}
                        className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          isReviewed
                            ? "border-[#34D399]/40 bg-[#34D399]/12 text-[#6EE7B7]"
                            : "border-[#2B374A] bg-[#0F141C] text-[#94A3B8] hover:border-[#34D399]/50 hover:text-[#E6EDF3]"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{isReviewed ? t.reviewed : t.markReviewed}</span>
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default MythBusterScorecard;
