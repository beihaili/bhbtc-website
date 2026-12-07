import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Globe,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  type SatoshiForensicsData,
  copyCanvasPngToClipboard,
  downloadCanvasPng,
  formatHourPad,
  navigateToArchiveId,
  renderForensicsCard,
} from "@/lib/forensicsWarRoomCanvas";

export interface SatoshiForensicsLabProps {
  lang: "zh" | "en";
}

interface TimezoneOption {
  id: "utc" | "london" | "us-east" | "us-west" | "beijing";
  offset: number;
  labelZh: string;
  labelEn: string;
  shortLabel: string;
  fitZh: string;
  fitEn: string;
  alignsSleep: "strong" | "partial" | "none" | "ref";
}

const TIMEZONE_OPTIONS: readonly TimezoneOption[] = [
  {
    id: "utc",
    offset: 0,
    labelZh: "UTC (0)",
    labelEn: "UTC (0)",
    shortLabel: "UTC",
    fitZh: "原始基准时间轴：07:00–11:59 UTC 为 5 小时静默窗（07/08/10/11 点 0 帖）。",
    fitEn: "Raw reference axis: 07:00–11:59 UTC forms a 5-hour dead silence window (0 posts at 07/08/10/11h).",
    alignsSleep: "ref",
  },
  {
    id: "london",
    offset: 0,
    labelZh: "伦敦 (0)",
    labelEn: "London (0)",
    shortLabel: "London",
    fitZh: "若位于伦敦（GMT/BST），07:00–11:59 静默落在上午工作时段，仅在高度昼夜颠倒作息下成立。",
    fitEn: "In London (GMT/BST), 07:00–11:59 silence falls across daytime morning hours unless sleep was inverted.",
    alignsSleep: "none",
  },
  {
    id: "us-east",
    offset: -5,
    labelZh: "美东 (-5)",
    labelEn: "US East (-5)",
    shortLabel: "US East",
    fitZh: "静默窗落入当地 02:00–06:59（EST），与 00:00–07:00 夜间睡眠带高度贴合，09:08 UTC 破例相当于凌晨 04:08。",
    fitEn: "Silence maps to 02:00–06:59 EST, aligning tightly inside the 00:00–07:00 sleep band; the 09:08 UTC breach equals 04:08 local.",
    alignsSleep: "strong",
  },
  {
    id: "us-west",
    offset: -8,
    labelZh: "美西 (-8)",
    labelEn: "US West (-8)",
    shortLabel: "US West",
    fitZh: "静默窗落入当地 23:00–03:59（PST），与早睡作息部分吻合，凌晨 04:00 后开始发帖。",
    fitEn: "Silence maps to 23:00–03:59 PST, overlapping early nocturnal sleep with activity resuming after 04:00 local.",
    alignsSleep: "partial",
  },
  {
    id: "beijing",
    offset: 8,
    labelZh: "北京 (+8)",
    labelEn: "Beijing (+8)",
    shortLabel: "Beijing",
    fitZh: "静默窗落入当地 15:00–19:59（CST）下午至傍晚，与夜间睡眠带完全错位。",
    fitEn: "Silence maps to 15:00–19:59 CST afternoon/evening, misaligned with a nocturnal sleep window.",
    alignsSleep: "none",
  },
];

let cachedForensicsData: SatoshiForensicsData | null = null;
let inflightForensicsPromise: Promise<SatoshiForensicsData> | null = null;

async function loadForensicsData(): Promise<SatoshiForensicsData> {
  if (cachedForensicsData) return cachedForensicsData;
  if (!inflightForensicsPromise) {
    inflightForensicsPromise = fetch("/data/satoshi-forensics.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading satoshi-forensics.json`);
        }
        return res.json() as Promise<SatoshiForensicsData>;
      })
      .then((json) => {
        cachedForensicsData = json;
        return json;
      })
      .catch((err) => {
        inflightForensicsPromise = null;
        throw err;
      });
  }
  return inflightForensicsPromise;
}

const COPY = {
  zh: {
    eyebrow: "SATOSHI FORENSICS LAB · 2008–2010",
    title: "中本聪作息与文本法医实验室",
    subtitle:
      "基于 581 条 2008–2010 核实原档，交互切换时区假设检视 5 小时绝对静默窗、09:08 UTC 维基解密破例发帖，以及句号后双空格与英美混拼实测数据。",
    copyPng: "复制 16:9 法医卡 PNG",
    copiedPng: "已复制到剪贴板",
    downloadPng: "下载 16:9 PNG",
    tzDialLabel: "时区假设拨盘",
    sleepBandLabel: "当地 00:00–07:00 睡眠带",
    chartHint: "点击任意非零柱条查看该小时原档样本，橙色柱条为 09:08 UTC 唯一破例。",
    silenceBadge: "5h 静默窗映射",
    breachEyebrow: "唯一破例 · 09:08:08 UTC",
    breachTitle: "维基解密风波打破 5 小时静默窗",
    breachCountdown: (days: number) => `距中本聪最后一条论坛公开发言仅 ${days} 天`,
    breachOpenArchive: "在原档中打开 #topic1735-msg26999",
    breachOpenFinal: "查看 7 天后的最后发言",
    sourceLink: "原文链接",
    hourInspectorTitle: "选中时段原档样本",
    hourZeroNote: "该小时内 2008–2010 中本聪公开发言记录为 0 条（处于 07:00–11:59 UTC 静默窗内）。",
    hourClickSample: "点击归档 ID 直接跳转原档并定位：",
    styloTitle: "句号后双空格文本指纹",
    styloSubtitle: "统计完整句末标点后紧跟双空格 vs 单空格的比例（已剥离引用块与代码块，并还原 &nbsp; / U+00A0）。",
    satoshiForum: "中本聪论坛原帖",
    satoshiEmail: "中本聪早期邮件",
    earlyPeers: "同期早期坛友",
    doubleSpaceUnit: "双空格占比",
    spellingTitle: "英式 + 美式拼写实测账本",
    spellingSubtitle: "原档同时出现英式拼写与美式拼写，避免单一国籍的过度推断。",
    colUk: "英式词形",
    colUs: "美式词形",
    colNote: "考据说明",
    auditBadgeTitle: "样本口径与孤例隔离声明",
    auditVerified: (total: number, bt: number, p2p: number, em: number) =>
      `核实主样本：${total} 条 2008–2010 发言（Bitcointalk ${bt} + P2P Foundation ${p2p} + 早期邮件 ${em}）。`,
    auditOutlierBtn: "定位核查 p2p-post14",
    loadingText: "正在加载中本聪法医数据集...",
    errorText: "法医数据集加载失败，请刷新重试。",
    postsUnit: "条",
    localLabel: "当地时段",
    utcLabel: "UTC 时段",
  },
  en: {
    eyebrow: "SATOSHI FORENSICS LAB · 2008–2010",
    title: "Satoshi Nakamoto Forensics Lab",
    subtitle:
      "Rotate timezone hypotheses across 581 verified 2008–2010 messages to test the 5-hour silence window, inspect the lone 09:08 UTC WikiLeaks breach, and audit double-space & spelling stylometry.",
    copyPng: "Copy 16:9 Forensic Card PNG",
    copiedPng: "Copied PNG",
    downloadPng: "Download 16:9 PNG",
    tzDialLabel: "Timezone Hypothesis Dial",
    sleepBandLabel: "00:00–07:00 Local Sleep Band",
    chartHint: "Click any non-zero bar to inspect sample posts; the orange bar marks the lone 09:08 UTC breach.",
    silenceBadge: "5h Silence Mapped",
    breachEyebrow: "LONE SLEEP BREACH · 09:08:08 UTC",
    breachTitle: "WikiLeaks Thread Broke the 5-Hour Silence",
    breachCountdown: (days: number) => `${days} days before Satoshi's final Bitcointalk post`,
    breachOpenArchive: "Open #topic1735-msg26999 in Archive",
    breachOpenFinal: "View Final Post (7d Later)",
    sourceLink: "Source",
    hourInspectorTitle: "Selected Hour Evidence",
    hourZeroNote: "Zero verified 2008–2010 Satoshi messages recorded in this hour (inside the 07:00–11:59 UTC silence window).",
    hourClickSample: "Jump directly to sample records in Archive:",
    styloTitle: "Double-Space After Period Stylometry",
    styloSubtitle: "Share of sentence endings followed by two spaces vs one space (quoted/code blocks stripped; &nbsp; and U+00A0 decoded).",
    satoshiForum: "Satoshi Forum Posts",
    satoshiEmail: "Satoshi Emails",
    earlyPeers: "Early Bitcointalk Peers",
    doubleSpaceUnit: "double-space rate",
    spellingTitle: "Honest UK + US Mixed Spelling Ledger",
    spellingSubtitle: "Both British and American spellings appear in primary texts, cautioning against single-country certainty.",
    colUk: "UK Variant",
    colUs: "US Variant",
    colNote: "Context Note",
    auditBadgeTitle: "Corpus Scope & 2014 Outlier Isolation",
    auditVerified: (total: number, bt: number, p2p: number, em: number) =>
      `Verified baseline: ${total} messages from 2008–2010 (${bt} Bitcointalk + ${p2p} P2P Foundation + ${em} Emails).`,
    auditOutlierBtn: "Inspect p2p-post14",
    loadingText: "Loading Satoshi forensics dataset...",
    errorText: "Unable to load forensics dataset. Please refresh and try again.",
    postsUnit: "posts",
    localLabel: "Local Hour",
    utcLabel: "UTC Hour",
  },
} as const;

export function SatoshiForensicsLab({ lang }: SatoshiForensicsLabProps) {
  const t = COPY[lang];

  const [data, setData] = useState<SatoshiForensicsData | null>(
    cachedForensicsData
  );
  const [error, setError] = useState<string | null>(null);
  const [selectedTzId, setSelectedTzId] = useState<TimezoneOption["id"]>("utc");
  const [selectedUtcHour, setSelectedUtcHour] = useState<number>(9);
  const [copyDone, setCopyDone] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  useEffect(() => {
    let active = true;
    loadForensicsData()
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const activeTz = useMemo(
    () =>
      TIMEZONE_OPTIONS.find((opt) => opt.id === selectedTzId) ??
      TIMEZONE_OPTIONS[0],
    [selectedTzId]
  );

  const hourlyByUtc = useMemo(() => {
    const map = new Map<
      number,
      { hour: number; count: number; sampleIds: string[] }
    >();
    if (!data) return map;
    for (const entry of data.hourlyUtc) {
      map.set(entry.hour, entry);
    }
    return map;
  }, [data]);

  const shiftedBars = useMemo(() => {
    const startH = data?.silenceWindowUtc.startHour ?? 7;
    const endH = data?.silenceWindowUtc.endHour ?? 11;

    return Array.from({ length: 24 }, (_, localHour) => {
      const utcHour = (localHour - activeTz.offset + 48) % 24;
      const bucket = hourlyByUtc.get(utcHour) ?? {
        hour: utcHour,
        count: 0,
        sampleIds: [],
      };
      return {
        localHour,
        utcHour,
        count: bucket.count,
        sampleIds: bucket.sampleIds,
        isBreach: utcHour === 9,
        isSilence: utcHour >= startH && utcHour <= endH,
      };
    });
  }, [data, activeTz.offset, hourlyByUtc]);

  const maxHourCount = useMemo(
    () => Math.max(1, ...shiftedBars.map((b) => b.count)),
    [shiftedBars]
  );

  const selectedBar = useMemo(
    () =>
      shiftedBars.find((b) => b.utcHour === selectedUtcHour) ??
      shiftedBars.find((b) => b.isBreach) ??
      shiftedBars[0],
    [shiftedBars, selectedUtcHour]
  );

  const shiftedSilenceLabel = useMemo(() => {
    const s = ((data?.silenceWindowUtc.startHour ?? 7) + activeTz.offset + 24) % 24;
    const e = ((data?.silenceWindowUtc.endHour ?? 11) + activeTz.offset + 24) % 24;
    return `${formatHourPad(s)}:00–${formatHourPad(e)}:59`;
  }, [data, activeTz.offset]);

  const handleCopyPng = async () => {
    if (!data) return;
    const canvas = document.createElement("canvas");
    renderForensicsCard(canvas, {
      data,
      tzOffset: activeTz.offset,
      tzLabel: activeTz.shortLabel,
      lang,
    });
    const filename = `satoshi-forensics-${activeTz.id}.png`;
    const res = await copyCanvasPngToClipboard(canvas, filename);
    if (res.ok) {
      setCopyDone(true);
      window.setTimeout(() => setCopyDone(false), 2000);
      if (res.method === "clipboard") {
        toast.success(
          lang === "zh"
            ? "已复制 16:9 法医卡片 PNG，可直接粘贴发布"
            : "16:9 Forensic Card PNG copied to clipboard"
        );
      } else {
        toast.info(
          lang === "zh"
            ? "当前浏览器限制图片剪贴板，已自动下载 PNG 文件"
            : "Clipboard image write unavailable; downloaded PNG instead"
        );
      }
    }
  };

  const handleDownloadPng = () => {
    if (!data) return;
    const canvas = document.createElement("canvas");
    renderForensicsCard(canvas, {
      data,
      tzOffset: activeTz.offset,
      tzLabel: activeTz.shortLabel,
      lang,
    });
    downloadCanvasPng(canvas, `satoshi-forensics-${activeTz.id}.png`);
    setDownloadDone(true);
    window.setTimeout(() => setDownloadDone(false), 1800);
    toast.success(
      lang === "zh"
        ? "已导出 1600×900 法医卡片 PNG"
        : "Downloaded 1600×900 Forensic Card PNG"
    );
  };

  return (
    <section
      id="forensics"
      className="w-full overflow-x-clip border-t border-[#2B374A] bg-[#0F141C] py-14 text-slate-100 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + 1-Click Card Actions */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 font-mono text-[11px] tracking-wider text-[#F7931A]">
              <FileSearch className="h-3.5 w-3.5 shrink-0" />
              <span>{t.eyebrow}</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {t.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!data}
              onClick={handleCopyPng}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F7931A] px-3.5 py-2 text-xs font-semibold text-[#0F141C] transition-colors duration-150 hover:bg-[#F9BA56] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copyDone ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{copyDone ? t.copiedPng : t.copyPng}</span>
            </button>
            <button
              type="button"
              disabled={!data}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2B374A] bg-[#161D29] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors duration-150 hover:border-[#F7931A]/60 hover:text-[#F9BA56] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloadDone ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
              ) : (
                <Download className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{t.downloadPng}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/20 p-5 text-sm text-red-300">
            {t.errorText} ({error})
          </div>
        )}

        {!data && !error && (
          <div className="rounded-xl border border-[#2B374A] bg-[#161D29] p-8 font-mono text-xs text-slate-400">
            {t.loadingText}
          </div>
        )}

        {data && (
          <div className="space-y-6">
            {/* Top Main Grid: 24h Histogram Dial (left) + Lone 09:08 UTC Breach Callout (right) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left 8 cols: Timezone Hypothesis Dial + 24-hour Bar Chart */}
              <div className="min-w-0 rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-6 lg:col-span-8">
                {/* Dial Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#2B374A] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <Globe className="h-4 w-4 shrink-0 text-[#F7931A]" />
                    <span>{t.tzDialLabel}</span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={t.tzDialLabel}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {TIMEZONE_OPTIONS.map((opt) => {
                      const active = opt.id === selectedTzId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          data-tz-id={opt.id}
                          data-tz-offset={opt.offset}
                          aria-label={`${opt.labelEn} / ${opt.labelZh}`}
                          onClick={() => setSelectedTzId(opt.id)}
                          className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors duration-150 tabular-nums ${
                            active
                              ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                              : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-slate-500 hover:text-slate-100"
                          }`}
                        >
                          {lang === "zh" ? opt.labelZh : opt.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Timezone Alignment Strip */}
                <div className="mt-4 flex flex-col gap-2 rounded-lg border border-[#2B374A] bg-[#101621] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-relaxed text-slate-300">
                    {lang === "zh" ? activeTz.fitZh : activeTz.fitEn}
                  </p>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded border px-2 py-1 font-mono text-[11px] tabular-nums sm:self-center ${
                      activeTz.alignsSleep === "strong"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : activeTz.alignsSleep === "partial"
                          ? "border-[#F7931A]/40 bg-[#F7931A]/10 text-[#F9BA56]"
                          : "border-[#2B374A] bg-[#161D29] text-slate-300"
                    }`}
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>
                      {t.silenceBadge}: {shiftedSilenceLabel}
                    </span>
                  </span>
                </div>

                {/* 24-Hour Shifted Bar Chart */}
                <div className="mt-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-sky-300">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm border border-sky-400/50 bg-sky-400/15" />
                      {t.sleepBandLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#F9BA56]">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F7931A]" />
                      09:08 UTC (1 {t.postsUnit})
                    </span>
                  </div>

                  <div className="rounded-lg border border-[#2B374A] bg-[#101621] px-2.5 pb-3 pt-4 sm:px-4">
                    <div className="relative pt-4">
                      {/* Shaded 00:00–07:00 Local Sleep Band (exact 7 / 24 width of the 24-column grid) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 top-0 rounded-md border border-dashed border-sky-400/35 bg-sky-400/[0.07]"
                        style={{
                          width: "calc(7 / 24 * 100%)",
                        }}
                      >
                        <span className="hidden px-2 pt-1 font-mono text-[10px] text-sky-300/90 sm:inline-block">
                          00:00–07:00
                        </span>
                      </div>

                      {/* 24 Hour Bar Columns */}
                      <div className="relative z-10 grid h-52 grid-cols-[repeat(24,minmax(0,1fr))] items-end gap-[2px] sm:h-60 sm:gap-1">
                      {shiftedBars.map((bar) => {
                        const isSelected = bar.utcHour === selectedBar?.utcHour;
                        const heightPct =
                          bar.count > 0
                            ? Math.max(
                                bar.isBreach ? 14 : 5,
                                Math.round((bar.count / maxHourCount) * 100)
                              )
                            : 0;

                        return (
                          <button
                            key={bar.localHour}
                            type="button"
                            data-local-hour={bar.localHour}
                            data-utc-hour={bar.utcHour}
                            data-breach={bar.isBreach ? "true" : undefined}
                            aria-label={`${formatHourPad(bar.localHour)}:00 local (${formatHourPad(bar.utcHour)}:00 UTC): ${bar.count} ${t.postsUnit}`}
                            onClick={() => setSelectedUtcHour(bar.utcHour)}
                            className="group relative flex h-full flex-col items-center justify-end focus:outline-none"
                          >
                            {/* Count label for breach or selected bar */}
                            {(bar.isBreach || (isSelected && bar.count > 0)) && (
                              <span
                                className={`mb-1 font-mono text-[10px] font-semibold tabular-nums ${
                                  bar.isBreach
                                    ? "text-[#F7931A]"
                                    : "text-slate-200"
                                }`}
                              >
                                {bar.count}
                              </span>
                            )}

                            {/* Actual Bar */}
                            <div
                              style={{
                                height: bar.count > 0 ? `${heightPct}%` : "3px",
                              }}
                              className={`w-full rounded-t-[3px] transition-all duration-200 ${
                                bar.isBreach
                                  ? isSelected
                                    ? "bg-[#F7931A] ring-2 ring-[#F9BA56] ring-offset-1 ring-offset-[#101621]"
                                    : "bg-[#F7931A] hover:bg-[#F9BA56]"
                                  : bar.count === 0
                                    ? bar.isSilence
                                      ? "bg-[#F7931A]/35"
                                      : "bg-slate-700/60"
                                    : isSelected
                                      ? "bg-slate-200 ring-1 ring-[#F9BA56]"
                                      : "bg-[#4A607F] group-hover:bg-[#6A83A8]"
                              }`}
                            />
                          </button>
                        );
                      })}
                      </div>
                    </div>

                    {/* X-Axis Local Hour Ticks */}
                    <div className="mt-2 grid grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px] border-t border-[#2B374A]/80 pt-1.5 font-mono text-[10px] tabular-nums sm:gap-1">
                      {shiftedBars.map((bar) => {
                        const showDesktop = bar.localHour % 2 === 0;
                        const showMobile = bar.localHour % 3 === 0;
                        return (
                          <div
                            key={bar.localHour}
                            className={`text-center ${
                              bar.isBreach
                                ? "font-semibold text-[#F7931A]"
                                : bar.utcHour === selectedBar?.utcHour
                                  ? "text-slate-100"
                                  : "text-slate-500"
                            }`}
                          >
                            <span
                              className={
                                showMobile
                                  ? "inline sm:hidden"
                                  : "hidden"
                              }
                            >
                              {formatHourPad(bar.localHour)}
                            </span>
                            <span
                              className={
                                showDesktop
                                  ? "hidden sm:inline"
                                  : "hidden"
                              }
                            >
                              {formatHourPad(bar.localHour)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">{t.chartHint}</p>
                </div>

                {/* Selected Hour Evidence Drawer */}
                {selectedBar && (
                  <div className="mt-4 rounded-lg border border-[#2B374A] bg-[#101621] p-3.5 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-slate-100">
                          {t.hourInspectorTitle}
                        </span>
                        <span className="rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 text-slate-300">
                          {t.localLabel} {formatHourPad(selectedBar.localHour)}:00
                        </span>
                        <span className="rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 text-[#F9BA56]">
                          {t.utcLabel} {formatHourPad(selectedBar.utcHour)}:00
                        </span>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-200">
                        {selectedBar.count} {t.postsUnit}
                      </span>
                    </div>

                    {selectedBar.count === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">
                        {t.hourZeroNote}
                      </p>
                    ) : (
                      <div className="mt-2.5">
                        <p className="text-xs text-slate-400">
                          {t.hourClickSample}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(selectedBar.sampleIds.length > 0
                            ? selectedBar.sampleIds
                            : selectedBar.isBreach
                              ? [data.sleepBreach.id]
                              : []
                          ).map((sampleId) => (
                            <button
                              key={sampleId}
                              type="button"
                              onClick={() => navigateToArchiveId(sampleId)}
                              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors duration-150 ${
                                sampleId === data.sleepBreach.id
                                  ? "border-[#F7931A]/60 bg-[#F7931A]/15 text-[#F9BA56] hover:bg-[#F7931A]/25"
                                  : "border-[#2B374A] bg-[#161D29] text-slate-300 hover:border-[#F7931A]/50 hover:text-slate-100"
                              }`}
                            >
                              <span>#{sampleId}</span>
                              <ArrowUpRight className="h-3 w-3 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right 4 cols: The Lone 09:08:08 UTC Sleep Breach Callout */}
              <div className="flex min-w-0 flex-col justify-between rounded-xl border border-[#F7931A]/40 bg-[#161D29] p-4 sm:p-6 lg:col-span-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded border border-[#F7931A]/40 bg-[#F7931A]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F9BA56]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                    <span>{t.breachEyebrow}</span>
                  </div>

                  <h3 className="mt-3 text-lg font-semibold text-slate-50">
                    {t.breachTitle}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                    <span>{data.sleepBreach.timestampUtc}</span>
                    <span>·</span>
                    <span>{data.sleepBreach.timestampBeijing}</span>
                  </div>

                  {/* RHorning Challenge */}
                  <div className="mt-4 rounded-lg border border-[#2B374A] bg-[#101621] p-3">
                    <div className="font-mono text-[11px] text-slate-400">
                      {data.sleepBreach.challengerAuthor} ·{" "}
                      {data.sleepBreach.threadTitle}
                    </div>
                    <p className="mt-1.5 text-xs italic leading-relaxed text-slate-400">
                      “{data.sleepBreach.challengerQuote}”
                    </p>
                  </div>

                  {/* Satoshi Reply */}
                  <div className="mt-3 rounded-lg border-l-2 border-[#F7931A] bg-[#101621] p-3.5">
                    <div className="font-mono text-[11px] font-semibold text-[#F7931A]">
                      Satoshi Nakamoto
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#FFF7E8]">
                      “{data.sleepBreach.quote}”
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-2 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 font-mono text-xs text-slate-300 tabular-nums">
                    <Activity className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                    <span>
                      {t.breachCountdown(data.sleepBreach.daysBeforeFinalPost)} (
                      {data.sleepBreach.finalPostUtc.slice(0, 10)})
                    </span>
                  </div>
                </div>

                {/* Direct Deep Links */}
                <div className="mt-5 flex flex-col gap-2 border-t border-[#2B374A] pt-4">
                  <button
                    type="button"
                    onClick={() => navigateToArchiveId(data.sleepBreach.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F7931A]/15 px-3 py-2 font-mono text-xs font-semibold text-[#F9BA56] ring-1 ring-[#F7931A]/45 transition-colors duration-150 hover:bg-[#F7931A]/25"
                  >
                    <span>{t.breachOpenArchive}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        navigateToArchiveId(data.sleepBreach.finalPostId)
                      }
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 transition-colors hover:text-[#F9BA56]"
                    >
                      <span>{t.breachOpenFinal}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </button>

                    <a
                      href={data.sleepBreach.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 transition-colors hover:text-slate-100"
                    >
                      <span>{t.sourceLink}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Grid: Double-Space Stylometry + UK/US Mixed Spelling Ledger */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Double-Space After Period Bars */}
              <div className="min-w-0 rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-6 lg:col-span-6">
                <h3 className="text-base font-semibold text-slate-50">
                  {t.styloTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {t.styloSubtitle}
                </p>

                <div className="mt-5 space-y-4">
                  {(
                    [
                      {
                        label: t.satoshiForum,
                        metric: data.stylometry.doubleSpace.satoshiForum,
                        barClass: "bg-[#F7931A]",
                        textClass: "text-[#F9BA56]",
                      },
                      {
                        label: t.satoshiEmail,
                        metric: data.stylometry.doubleSpace.satoshiEmail,
                        barClass: "bg-[#F9BA56]",
                        textClass: "text-[#F9BA56]",
                      },
                      {
                        label: t.earlyPeers,
                        metric: data.stylometry.doubleSpace.earlyPeers,
                        barClass: "bg-slate-500",
                        textClass: "text-slate-300",
                      },
                    ] as const
                  ).map((row) => {
                    const total = row.metric.doubleCount + row.metric.singleCount;
                    return (
                      <div key={row.label}>
                        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-slate-200">
                            {row.label}
                          </span>
                          <div className="flex items-baseline gap-2 font-mono text-xs tabular-nums">
                            <span className="text-slate-400">
                              {row.metric.doubleCount} / {total}
                            </span>
                            <span className={`text-sm font-bold ${row.textClass}`}>
                              {row.metric.percent.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-[#0F141C] ring-1 ring-[#2B374A]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                            style={{
                              width: `${Math.min(100, Math.max(2, row.metric.percent))}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-lg border border-[#2B374A] bg-[#101621] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-slate-400">
                  {lang === "zh"
                    ? "方法备注：清洗前先移除 <div class=\"quote\"> 与 <div class=\"code\">，解码 HTML 实体 &nbsp; 与 Unicode U+00A0，再正则统计句末标点后 2+ 空格占比。"
                    : "Method: <div class=\"quote\"> and <div class=\"code\"> blocks stripped; HTML &nbsp; and U+00A0 decoded prior to counting sentence-ending double vs single spaces."}
                </div>
              </div>

              {/* Honest UK + US Mixed Spelling Ledger */}
              <div className="min-w-0 rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-6 lg:col-span-6">
                <h3 className="text-base font-semibold text-slate-50">
                  {t.spellingTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {t.spellingSubtitle}
                </p>

                <div className="mt-4 overflow-x-auto rounded-lg border border-[#2B374A]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#2B374A] bg-[#101621] font-mono text-[11px] text-slate-400">
                        <th className="px-3 py-2 font-medium">{t.colUk}</th>
                        <th className="px-3 py-2 font-medium">{t.colUs}</th>
                        <th className="px-3 py-2 font-medium">{t.colNote}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2B374A]/70 font-mono tabular-nums">
                      {data.stylometry.spellingLedger.map((row) => (
                        <tr
                          key={`${row.uk}-${row.us}`}
                          className="bg-[#161D29] transition-colors hover:bg-[#1B2433]"
                        >
                          <td className="px-3 py-2 text-slate-100">
                            <span>{row.uk}</span>
                            <span className="ml-1.5 rounded bg-[#F7931A]/15 px-1.5 py-0.5 text-[11px] text-[#F9BA56]">
                              {row.ukCount}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-300">
                            <span>{row.us || "—"}</span>
                            {row.us && (
                              <span
                                className={`ml-1.5 rounded px-1.5 py-0.5 text-[11px] ${
                                  row.usCount > 0
                                    ? "bg-sky-500/15 text-sky-300"
                                    : "bg-slate-800 text-slate-500"
                                }`}
                              >
                                {row.usCount}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-sans text-[11px] text-slate-400">
                            {(lang === "zh" ? row.noteZh : row.noteEn) || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Methodological Audit Strip & 2014 Disputed Outlier */}
            <div className="rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F7931A]" />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-100">
                        {t.auditBadgeTitle}
                      </span>
                      <span className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#F9BA56]">
                        {data.verifiedCount} VERIFIED (2008–2010)
                      </span>
                      <span className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] tabular-nums text-amber-300">
                        1 DISPUTED OUTLIER ({data.disputedOutlier.timestampUtc.slice(0, 10)})
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      {t.auditVerified(
                        data.verifiedCount,
                        data.breakdown.bitcointalk,
                        data.breakdown.p2pfoundation,
                        data.breakdown.email
                      )}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-400">
                      <span className="font-mono text-slate-300">
                        {data.disputedOutlier.id}
                      </span>{" "}
                      (“{data.disputedOutlier.excerpt}”):{" "}
                      {lang === "zh"
                        ? data.disputedOutlier.reasonZh
                        : data.disputedOutlier.reasonEn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigateToArchiveId(data.disputedOutlier.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#2B374A] bg-[#0F141C] px-3 py-2 font-mono text-xs text-slate-300 transition-colors duration-150 hover:border-[#F7931A]/60 hover:text-[#F9BA56] lg:self-center"
                >
                  <span>{t.auditOutlierBtn}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default SatoshiForensicsLab;
