import { useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileCode2,
  Github,
  Headphones,
  Layers,
  Pin,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { XIcon } from "@/components/XIcon";
import {
  AI_NATIVE_ARTIFACTS,
  CHRONICLE_ERAS,
  EDUCATION_METRICS,
  EDUCATION_URLS,
  PUBLIC_ENTRY_LINKS,
  STORIES_STATS,
  STORIES_URLS,
  VERIFY_LEDGER_ENTRIES,
  type Lang,
} from "@/data/protocolData";

export interface ChronicleAndAssetsProps {
  lang: Lang;
}

const COPY = {
  zh: {
    // Wave 2: Chronicle
    chronicleEyebrow: "WAVE 02 · 开源通史 · CC BY-SA 4.0 / MIT",
    chronicleTitle: "《比特币那些事儿》",
    chronicleSubtitle:
      "从 1976 年货币非国有化思想到 2025 年十万美元时代，以原始档案与时间线还原比特币五十年演进。零付费墙，免注册直读。",
    readZh: "在线阅读 (中文)",
    readEn: "Read in English",
    repoLabel: "GitHub 仓库",
    timelineCursorLabel: "1976 → 2025 交互时间轴（点击切换时期）",
    prevEra: "上一时期",
    nextEra: "下一时期",
    eraReadZh: "跳转中文版阅读",
    eraReadEn: "跳转英文版阅读",
    statChapters: "章节数",
    statEras: "历史时期",
    statVolume: "正文体量",
    statEdition: "开源版本",
    statGarden: "扩展收录",
    statAccess: "访问边界",
    statAccessValue: "零付费墙 · 免注册",

    // Wave 3: Education & MCP
    eduEyebrow: "WAVE 03 · 工程教育与沙盒 · MIT / CC BY 4.0",
    eduTitle: "AI-Native 知识层 + 零主网风险实操沙盒",
    eduSubtitle:
      "面向人类读者与编码代理同步设计的开源教程，配合 Signet / Testnet 14 天命令行任务轨，全程零交易所返佣广告。",
    web3CardTitle: "Get-Started-with-Web3",
    web3CardTag: "AI-NATIVE KNOWLEDGE LAYER",
    web3CardDesc:
      "内置面向 LLM 与本地 Agent 的结构化索引与只读 MCP 服务，可离线检索 11 个模块、62 讲课程与 63 条核心术语。",
    openDocs: "打开在线课程",
    questsCardTitle: "Bitcoin-Study-Quests",
    questsCardTag: "ZERO-MAINNET-RISK SANDBOX",
    questsCardDesc:
      "14 天 Signet / Testnet 实战任务轨：从生成密钥、构造交易到验证脚本，用测试网币完成全流程动手实验，零真实资金风险。",
    questsBullets: [
      "14 天循序渐进任务清单，全部在 Signet / Testnet 完成",
      "聚焦钱包派生、UTXO 构造、Taproot 与脚本验证",
      "零交易所返佣链接，零付费课程引流",
    ],
    openQuests: "查看 14 天任务仓库",

    // Verify, Don't Trust
    verifyEyebrow: "PROOF OF WORK LEDGER",
    verifyTitle: "Verify, Don't Trust",
    verifySubtitle:
      "不依赖口头头衔背书，所有工程履历、节点数据与公开讨论均可独立核验。",
    publicEntriesTitle: "公开入口与总目录",
    xPinnedLabel: "X 置顶总目录",
    xProfileLabel: "X @bhbtc1337",
    githubProfileLabel: "GitHub beihaili",
    bottomLineLabel: "底线声明",
    bottomLineText: "不带单、不喊涨跌、不接广告。",
  },
  en: {
    // Wave 2: Chronicle
    chronicleEyebrow: "WAVE 02 · OPEN CHRONICLE · CC BY-SA 4.0 / MIT",
    chronicleTitle: "Stories about Bitcoin",
    chronicleSubtitle:
      "Tracing fifty years from Hayek's 1976 monetary treatise to the $100K era using primary archives. Zero paywall, no registration.",
    readZh: "Read (ZH)",
    readEn: "Read (EN)",
    repoLabel: "GitHub Repo",
    timelineCursorLabel: "1976 -> 2025 Interactive Timeline (click any era)",
    prevEra: "Prev Era",
    nextEra: "Next Era",
    eraReadZh: "Open ZH Edition",
    eraReadEn: "Open EN Edition",
    statChapters: "Chapters",
    statEras: "Eras",
    statVolume: "Volume",
    statEdition: "Releases",
    statGarden: "Anthology",
    statAccess: "Access",
    statAccessValue: "Zero Paywall · No Sign-up",

    // Wave 3: Education & MCP
    eduEyebrow: "WAVE 03 · EDUCATION & MCP STACK · MIT / CC BY 4.0",
    eduTitle: "AI-Native Knowledge Layer + Zero-Mainnet-Risk Sandbox",
    eduSubtitle:
      "Open curriculum built for both human learners and coding agents, paired with a 14-day Signet / Testnet hands-on quest track and zero exchange referral ads.",
    web3CardTitle: "Get-Started-with-Web3",
    web3CardTag: "AI-NATIVE KNOWLEDGE LAYER",
    web3CardDesc:
      "Ships machine-readable indexes and a local read-only MCP server covering 11 modules, 62 lessons, and 63 glossary terms.",
    openDocs: "Open Course Site",
    questsCardTitle: "Bitcoin-Study-Quests",
    questsCardTag: "ZERO-MAINNET-RISK SANDBOX",
    questsCardDesc:
      "14-day Signet and Testnet quest track: key derivation, UTXO construction, and script verification with zero mainnet funds at risk.",
    questsBullets: [
      "14-day structured quest track executed strictly on Signet / Testnet",
      "Hands-on drills for wallets, UTXOs, Taproot, and script validation",
      "Zero exchange referral links and zero paid upsells",
    ],
    openQuests: "Open 14-Day Quests Repo",

    // Verify, Don't Trust
    verifyEyebrow: "PROOF OF WORK LEDGER",
    verifyTitle: "Verify, Don't Trust",
    verifySubtitle:
      "Every engineering milestone, node metric, and public record below can be verified independently.",
    publicEntriesTitle: "Public Entry Points",
    xPinnedLabel: "X Pinned Directory",
    xProfileLabel: "X @bhbtc1337",
    githubProfileLabel: "GitHub beihaili",
    bottomLineLabel: "STANDING POLICY",
    bottomLineText: "No trade calls, no price shills, no paid ads.",
  },
} as const;

export function ChronicleAndAssets({ lang }: ChronicleAndAssetsProps) {
  const t = COPY[lang];
  const [selectedEraIndex, setSelectedEraIndex] = useState<number>(2); // Default highlight: 2008 Bitcoin Whitepaper

  const activeEra = CHRONICLE_ERAS[selectedEraIndex];

  const handlePrevEra = () => {
    setSelectedEraIndex((prev) =>
      prev > 0 ? prev - 1 : CHRONICLE_ERAS.length - 1
    );
  };

  const handleNextEra = () => {
    setSelectedEraIndex((prev) =>
      prev < CHRONICLE_ERAS.length - 1 ? prev + 1 : 0
    );
  };

  return (
    <div className="bg-[#0F141C] text-[#E6EDF3]">
      {/* ================================================================= */}
      {/* SECTION 1: Wave 2 · Stories-about-Bitcoin + 1976–2025 Timeline     */}
      {/* ================================================================= */}
      <section
        id="chronicle"
        aria-labelledby="chronicle-heading"
        className="scroll-mt-20 border-b border-[#2B374A] py-12 sm:py-16"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="min-w-0 rounded-lg border border-[#2B374A] bg-[#161D29]">
            {/* Header */}
            <div className="border-b border-[#2B374A] px-4 py-5 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#F9BA56]">
                    <BookOpen className="h-3 w-3 text-[#F7931A]" />
                    {t.chronicleEyebrow}
                  </span>
                  <h2
                    id="chronicle-heading"
                    className="text-2xl font-bold tracking-tight text-[#F0F4F8] sm:text-3xl"
                  >
                    {t.chronicleTitle}
                    <span className="ml-2 font-mono text-sm font-normal text-[#6E7D94]">
                      Stories-about-Bitcoin
                    </span>
                  </h2>
                  <p className="max-w-2xl text-sm leading-relaxed text-[#9BA8BC]">
                    {t.chronicleSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <a
                    href={STORIES_URLS.zh}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A] bg-[#F7931A] px-3 py-2 text-xs font-semibold text-[#0F141C] transition-colors duration-200 hover:bg-[#F9BA56]"
                  >
                    <span>{t.readZh}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={STORIES_URLS.en}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                  >
                    <span>{t.readEn}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={STORIES_URLS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#9BA8BC] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#E6EDF3]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>{t.repoLabel}</span>
                  </a>
                </div>
              </div>

              {/* Verified Stats Strip */}
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="font-mono text-base font-bold tabular-nums text-[#F0F4F8]">
                    {STORIES_STATS.chapters}
                  </div>
                  <div className="text-[11px] text-[#9BA8BC]">
                    {t.statChapters}
                  </div>
                </div>
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="font-mono text-base font-bold tabular-nums text-[#F0F4F8]">
                    {STORIES_STATS.eras}
                  </div>
                  <div className="text-[11px] text-[#9BA8BC]">{t.statEras}</div>
                </div>
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="font-mono text-sm font-bold leading-snug tabular-nums text-[#F9BA56]">
                    {lang === "zh"
                      ? STORIES_STATS.charsZh
                      : STORIES_STATS.charsEn}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9BA8BC]">
                    {t.statVolume}
                  </div>
                </div>
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="font-mono text-xs font-semibold leading-snug text-[#E6EDF3]">
                    {lang === "zh"
                      ? STORIES_STATS.editionZh
                      : STORIES_STATS.editionEn}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9BA8BC]">
                    {t.statEdition}
                  </div>
                </div>
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="text-xs font-semibold leading-snug text-[#E6EDF3]">
                    {lang === "zh"
                      ? STORIES_STATS.gardenZh
                      : STORIES_STATS.gardenEn}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9BA8BC]">
                    {t.statGarden}
                  </div>
                </div>
                <div className="rounded border border-[#2B374A] bg-[#0F141C] px-3.5 py-2.5">
                  <div className="text-xs font-semibold leading-snug text-emerald-300">
                    {t.statAccessValue}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9BA8BC]">
                    {t.statAccess}
                  </div>
                </div>
              </div>
            </div>

            {/* 1976 -> 2025 Interactive Horizontal 9-Era Timeline Cursor */}
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9BA8BC]">
                  {t.timelineCursorLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 font-mono text-[11px] tabular-nums text-[#6E7D94]">
                    0{selectedEraIndex + 1} / 0{CHRONICLE_ERAS.length}
                  </span>
                  <button
                    type="button"
                    onClick={handlePrevEra}
                    aria-label={t.prevEra}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2B374A] bg-[#0F141C] text-[#9BA8BC] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextEra}
                    aria-label={t.nextEra}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2B374A] bg-[#0F141C] text-[#9BA8BC] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Horizontal Rail (contained overflow-x-auto so page never overflows at 390px) */}
              <div className="relative mt-4 overflow-x-auto pb-2">
                <div className="relative flex min-w-max items-stretch gap-2">
                  {CHRONICLE_ERAS.map((era, idx) => {
                    const isSelected = idx === selectedEraIndex;
                    return (
                      <button
                        key={era.id}
                        type="button"
                        onClick={() => setSelectedEraIndex(idx)}
                        aria-pressed={isSelected}
                        className={`group flex w-[136px] shrink-0 flex-col justify-between rounded-md border px-3 py-2.5 text-left transition-all duration-200 sm:w-[148px] ${
                          isSelected
                            ? "border-[#F7931A] bg-[#F7931A]/12 text-[#F0F4F8]"
                            : "border-[#2B374A] bg-[#0F141C] text-[#9BA8BC] hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isSelected ? "text-[#F7931A]" : "text-[#CBD5E1]"
                            }`}
                          >
                            {era.year}
                          </span>
                          <span
                            className={`h-2 w-2 rounded-full transition-colors duration-200 ${
                              isSelected
                                ? "bg-[#F7931A]"
                                : "bg-[#2B374A] group-hover:bg-[#6E7D94]"
                            }`}
                          />
                        </div>
                        <span className="mt-2 line-clamp-2 text-xs font-medium leading-snug">
                          {era.title[lang]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Historical Anchor Card */}
              <div className="mt-4 rounded-md border border-[#2B374A] bg-[#0F141C] p-4 sm:p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#F7931A]/50 bg-[#F7931A]/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#F7931A]">
                        {activeEra.year}
                      </span>
                      <span className="rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[11px] text-[#F9BA56]">
                        {activeEra.milestone[lang]}
                      </span>
                      <span className="font-mono text-[11px] text-[#6E7D94]">
                        {activeEra.chapterHint[lang]}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#F0F4F8]">
                      {activeEra.title[lang]}
                    </h3>
                    <p className="max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
                      {activeEra.anchor[lang]}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                    <a
                      href={STORIES_URLS.zh}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#161D29] px-3 py-1.5 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      <span>{t.eraReadZh}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={STORIES_URLS.en}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#161D29] px-3 py-1.5 text-xs font-medium text-[#9BA8BC] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      <span>{t.eraReadEn}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 2: Wave 3 · Get-Started-with-Web3 + Bitcoin-Study-Quests   */}
      {/* ================================================================= */}
      <section
        id="education"
        aria-labelledby="education-heading"
        className="scroll-mt-20 border-b border-[#2B374A] py-12 sm:py-16"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {/* Section Header */}
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#F9BA56]">
                <Cpu className="h-3 w-3 text-[#F7931A]" />
                {t.eduEyebrow}
              </span>
              <h2
                id="education-heading"
                className="text-2xl font-bold tracking-tight text-[#F0F4F8] sm:text-3xl"
              >
                {t.eduTitle}
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-[#9BA8BC]">
                {t.eduSubtitle}
              </p>
            </div>

            {/* Verified Metric Strip */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {EDUCATION_METRICS.map((metric) => (
                <div
                  key={metric.label.en}
                  className="rounded-md border border-[#2B374A] bg-[#161D29] px-3.5 py-3"
                >
                  <div className="font-mono text-lg font-bold tabular-nums text-[#F0F4F8]">
                    {metric.value}
                  </div>
                  <div className="mt-0.5 text-xs text-[#9BA8BC]">
                    {metric.label[lang]}
                  </div>
                </div>
              ))}
            </div>

            {/* Two-Column Stack Cards */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Card A: Get-Started-with-Web3 (AI-Native Knowledge Layer + MCP) */}
              <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#2B374A] bg-[#161D29] p-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#F7931A]" />
                      <h3 className="font-mono text-base font-bold text-[#F0F4F8]">
                        {t.web3CardTitle}
                      </h3>
                    </div>
                    <span className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#F9BA56]">
                      {t.web3CardTag}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#9BA8BC]">
                    {t.web3CardDesc}
                  </p>

                  {/* Machine-readable artifacts list */}
                  <div className="space-y-2 rounded-md border border-[#2B374A] bg-[#0F141C] p-3">
                    {AI_NATIVE_ARTIFACTS.map((item) => (
                      <div
                        key={item.path}
                        className="flex flex-col gap-0.5 border-b border-[#2B374A]/60 pb-2 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#F9BA56]">
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                          <span>{item.path}</span>
                        </span>
                        <span className="text-xs text-[#9BA8BC] sm:text-right">
                          {item.desc[lang]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#2B374A]/80 pt-4">
                  <a
                    href={EDUCATION_URLS.web3Demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A] bg-[#F7931A] px-3 py-2 text-xs font-semibold text-[#0F141C] transition-colors duration-200 hover:bg-[#F9BA56]"
                  >
                    <span>{t.openDocs}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={EDUCATION_URLS.web3Github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                </div>
              </div>

              {/* Card B: Bitcoin-Study-Quests (14-Day Signet / Testnet Sandbox) */}
              <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#2B374A] bg-[#161D29] p-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-[#F7931A]" />
                      <h3 className="font-mono text-base font-bold text-[#F0F4F8]">
                        {t.questsCardTitle}
                      </h3>
                    </div>
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] tracking-wider text-emerald-300">
                      {t.questsCardTag}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#9BA8BC]">
                    {t.questsCardDesc}
                  </p>

                  <ul className="space-y-2.5 rounded-md border border-[#2B374A] bg-[#0F141C] p-3.5">
                    {t.questsBullets.map((line, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-[#CBD5E1]"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#F7931A]">
                          0{index + 1}
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#2B374A]/80 pt-4">
                  <a
                    href={EDUCATION_URLS.questsGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3.5 py-2 text-xs font-semibold text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A] hover:text-[#F9BA56]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>{t.openQuests}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 3: Verify, Don't Trust Proof-of-Work Ledger & Public Links */}
      {/* ================================================================= */}
      <section
        id="verify"
        aria-labelledby="verify-heading"
        className="scroll-mt-20 py-12 sm:py-16"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {/* Section Header */}
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                {t.verifyEyebrow}
              </span>
              <h2
                id="verify-heading"
                className="font-mono text-2xl font-bold tracking-tight text-[#F0F4F8] sm:text-3xl"
              >
                {t.verifyTitle}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#9BA8BC]">
                {t.verifySubtitle}
              </p>
            </div>

            {/* 3-Item Proof-of-Work Ledger */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {VERIFY_LEDGER_ENTRIES.map((entry) => {
                const badgeClass =
                  entry.badgeTone === "emerald"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : entry.badgeTone === "orange"
                      ? "border-[#F7931A]/40 bg-[#F7931A]/10 text-[#F7931A]"
                      : "border-[#F9BA56]/40 bg-[#F9BA56]/10 text-[#F9BA56]";

                const IconComponent =
                  entry.id === "boss-challenge"
                    ? ShieldCheck
                    : entry.id === "full-node"
                      ? Server
                      : Headphones;

                return (
                  <article
                    key={entry.id}
                    className="flex min-w-0 flex-col justify-between rounded-lg border border-[#2B374A] bg-[#161D29] p-5 transition-colors duration-200 hover:border-[#3E4F69]"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${badgeClass}`}
                        >
                          <IconComponent className="h-3 w-3" />
                          <span>{entry.badge[lang]}</span>
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#CBD5E1]">
                          {entry.metric}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#F0F4F8]">
                        {entry.title[lang]}
                      </h3>

                      <p className="text-xs leading-relaxed text-[#9BA8BC]">
                        {entry.summary[lang]}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#2B374A]/80 pt-3">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9BA8BC]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Public Entry Points + Bottom-line Policy Bar */}
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9BA8BC]">
                    {t.publicEntriesTitle}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={PUBLIC_ENTRY_LINKS.xPinnedDirectory}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A]/50 bg-[#F7931A]/10 px-3 py-2 text-xs font-semibold text-[#F9BA56] transition-colors duration-200 hover:bg-[#F7931A]/20"
                    >
                      <Pin className="h-3.5 w-3.5" />
                      <span>{t.xPinnedLabel}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <a
                      href={PUBLIC_ENTRY_LINKS.xProfile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                      <span>{t.xProfileLabel}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <a
                      href={PUBLIC_ENTRY_LINKS.githubProfile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      <Github className="h-3.5 w-3.5" />
                      <span>{t.githubProfileLabel}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Bottom-line Statement */}
                <div className="rounded-md border border-[#2B374A] bg-[#0F141C] px-4 py-3 lg:text-right">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E7D94]">
                    {t.bottomLineLabel}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#F0F4F8]">
                    {t.bottomLineText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ChronicleAndAssets;
