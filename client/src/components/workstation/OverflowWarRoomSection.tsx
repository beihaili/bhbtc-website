import { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  GitBranch,
  Mail,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import {
  BLOCK_74638_INPUT_SATS,
  BLOCK_74638_OUTPUT_SATS,
  INT64_MAX,
  MAX_MONEY_SATS,
  type OverflowWarRoomData,
  type OverflowWarRoomEvent,
  type WarRoomPhase,
  computeOverflowSimulation,
  copyCanvasPngToClipboard,
  downloadCanvasPng,
  formatSatsInteger,
  formatSatsToBtc,
  formatUtcTimeShort,
  navigateToArchiveId,
  renderWarRoomCard,
  toHex64,
} from "@/lib/forensicsWarRoomCanvas";

export interface OverflowWarRoomSectionProps {
  lang: "zh" | "en";
}

type SimulatorPresetId = "normal" | "edge" | "exploit";

const NORMAL_SATS = BigInt("5000000000"); // 50 BTC
const ZERO_SATS = BigInt(0);
const ONE_SAT = BigInt(1);
const SLIDER_SCALE = BigInt(1000);

let cachedWarRoomData: OverflowWarRoomData | null = null;
let inflightWarRoomPromise: Promise<OverflowWarRoomData> | null = null;

async function loadWarRoomData(): Promise<OverflowWarRoomData> {
  if (cachedWarRoomData) return cachedWarRoomData;
  if (!inflightWarRoomPromise) {
    inflightWarRoomPromise = fetch("/data/overflow-warroom.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading overflow-warroom.json`);
        }
        return res.json() as Promise<OverflowWarRoomData>;
      })
      .then((json) => {
        cachedWarRoomData = json;
        return json;
      })
      .catch((err) => {
        inflightWarRoomPromise = null;
        throw err;
      });
  }
  return inflightWarRoomPromise;
}

function sliderStepToSats(step: number): bigint {
  if (step <= 0) return ZERO_SATS;
  if (step >= 1000) return INT64_MAX;
  return (INT64_MAX * BigInt(step)) / SLIDER_SCALE;
}

function satsToSliderStep(sats: bigint): number {
  if (sats <= ZERO_SATS) return 0;
  if (sats >= INT64_MAX) return 1000;
  return Number((sats * SLIDER_SCALE) / INT64_MAX);
}

function formatUtcHHMM(isoUtc: string): string {
  const m = isoUtc.match(/T(\d{2}:\d{2})/);
  return m ? `${m[1]}Z` : "";
}

const PHASE_META: Record<
  WarRoomPhase,
  { zh: string; en: string; shortZh: string; shortEn: string }
> = {
  detect: {
    zh: "发现漏洞",
    en: "DETECT",
    shortZh: "#74638 发现异常",
    shortEn: "#74638 Detected",
  },
  alert: {
    zh: "全网告警",
    en: "ALERT",
    shortZh: "邮件紧急告警",
    shortEn: "Email Alert",
  },
  patch: {
    zh: "首版补丁",
    en: "PATCH",
    shortZh: "C++ 补丁草案",
    shortEn: "C++ Patch",
  },
  freeze: {
    zh: "暂停挖矿",
    en: "FREEZE",
    shortZh: "呼吁停止挖矿",
    shortEn: "Stop Generating",
  },
  commit: {
    zh: "提交 SVN",
    en: "COMMIT",
    shortZh: "SVN rev 132 [2h 36m]",
    shortEn: "SVN rev 132 [2h 36m]",
  },
  reorg: {
    zh: "主链反超",
    en: "REORG",
    shortZh: "好链反超重组",
    shortEn: "Reorg Overtake",
  },
};

const MILESTONE_PHASES: readonly WarRoomPhase[] = [
  "detect",
  "alert",
  "patch",
  "freeze",
  "commit",
  "reorg",
];

const COPY = {
  zh: {
    eyebrow: "CVE-2010-5139 · 2010-08-15 · BITCOIN DAY 589",
    title: "1844 亿枚比特币溢出危机：2 小时 36 分战情回放",
    subtitle:
      "用 64 位有符号整数模拟器复现区块 #74638 的溢出绕过原理，并按分钟回放中本聪从发现告警、写出 3 行 C++ 补丁、提交 SVN rev 132 到好链反超重组的完整原档。",
    copyPng: "复制 16:9 战情卡 PNG",
    copiedPng: "已复制到剪贴板",
    downloadPng: "下载 16:9 PNG",
    simTitle: "int64_t 有符号整数溢出模拟器",
    simSubtitle: "使用 BigInt 64 位补码实时演算 txout.nValue 求和回绕过程。",
    presetNormal: "正常转账: 50 + 50 BTC",
    presetEdge: "INT64_MAX 临界点",
    presetExploit: "区块 #74638 真实攻击",
    outputALabel: "输出 A (txout[0].nValue)",
    outputBLabel: "输出 B (txout[1].nValue)",
    rawSumLabel: "真实无符号总和 (uint64)",
    wrappedLabel: "有符号 int64_t 读数 (nValueOut)",
    overflowBanner: "触发 64 位符号位翻转 · 溢出回绕为负数",
    safeBanner: "未超过 INT64_MAX (0x7FFFFFFFFFFFFFFF) · 无符号位溢出",
    checkV039Title: "v0.3.9 漏洞校验逻辑（被绕过）",
    checkV039Pass: "单笔输出 >= 0 通过，且回绕后的 nValueOut <= 0.50 BTC 输入，导致 nValueOut > GetValueIn() 失效。",
    checkV039Normal: "当前两笔输出之和未回绕为负，按常规输入输出差额校验。",
    patchTitle: "中本聪 3 行 C++ 修复补丁 (topic823-msg9530 · 20:59 UTC)",
    patchRejected: "v0.3.10 拦截：超过 2100 万 BTC 上限",
    patchAccepted: "v0.3.10 放行：符合 MAX_MONEY 上限",
    warRoomTitle: "2 小时 36 分实时战情时间轴",
    play: "自动回放",
    pause: "暂停回放",
    chainRaceTitle: "坏链 vs 补丁好链 区块高度赛跑",
    badChainLabel: "溢出坏链 (v0.3.9)",
    patchedChainLabel: "补丁好链 (v0.3.10)",
    reorgComplete: "好链已反超 · 坏链孤立重组",
    badAhead: "坏链暂时领先 · 等待节点升级",
    openArchive: "在原档中打开",
    sourceLink: "原文出处",
    showFullText: "展开完整原文",
    showExcerpt: "收起为摘要",
    feedTitle: "全部战情电文",
    loadingText: "正在加载 2010-08-15 战情回放数据...",
    errorText: "战情数据加载失败，请刷新重试。",
    satoshiTag: "Satoshi",
    syncEqual: "同步 A = B",
    toggleBOneSat: "B 设为 +1 sat",
  },
  en: {
    eyebrow: "CVE-2010-5139 · AUG 15, 2010 · BITCOIN DAY 589",
    title: "The 184B BTC Overflow Incident: 2h 36m War Room Replay",
    subtitle:
      "Reproduce the signed 64-bit integer wraparound from Block #74638 live in BigInt math, and scrub minute-by-minute from detection to Satoshi's 3-line C++ fix, SVN rev 132, and the honest-chain reorg.",
    copyPng: "Copy 16:9 War Room PNG",
    copiedPng: "Copied PNG",
    downloadPng: "Download 16:9 PNG",
    simTitle: "Interactive int64_t Overflow Simulator",
    simSubtitle: "Live 64-bit two's complement BigInt math for txout.nValue summation.",
    presetNormal: "Normal: 50 + 50 BTC",
    presetEdge: "INT64_MAX Edge",
    presetExploit: "Real Block #74638 Exploit",
    outputALabel: "Output A (txout[0].nValue)",
    outputBLabel: "Output B (txout[1].nValue)",
    rawSumLabel: "True Unsigned Sum (uint64)",
    wrappedLabel: "Signed int64_t Sum (nValueOut)",
    overflowBanner: "64-BIT SIGN BIT FLIPPED · WRAPPED NEGATIVE",
    safeBanner: "Below INT64_MAX (0x7FFFFFFFFFFFFFFF) · No signed wraparound",
    checkV039Title: "Vulnerable v0.3.9 Check (Bypassed)",
    checkV039Pass: "Each txout.nValue >= 0 passed, and wrapped nValueOut <= 0.50 BTC input bypassed nValueOut > GetValueIn().",
    checkV039Normal: "No signed wraparound occurred; standard input vs output validation applies.",
    patchTitle: "Satoshi's 3-Line C++ Fix (topic823-msg9530 · 20:59 UTC)",
    patchRejected: "v0.3.10 REJECTED: Exceeds MAX_MONEY (21M BTC)",
    patchAccepted: "v0.3.10 ACCEPTED: Within MAX_MONEY bounds",
    warRoomTitle: "Scrubbable 2h 36m War Room Stream",
    play: "Play",
    pause: "Pause",
    chainRaceTitle: "Bad Chain vs Patched Chain Height Race",
    badChainLabel: "Overflow Chain (v0.3.9)",
    patchedChainLabel: "Patched Chain (v0.3.10)",
    reorgComplete: "PATCHED CHAIN OVERTAKE · BAD CHAIN ORPHANED",
    badAhead: "BAD CHAIN AHEAD · NODES UPGRADING",
    openArchive: "Open in Archive",
    sourceLink: "Source",
    showFullText: "Show Full Dispatch",
    showExcerpt: "Show Excerpt",
    feedTitle: "All War Room Dispatches",
    loadingText: "Loading Aug 15, 2010 war room dataset...",
    errorText: "Unable to load war room dataset. Please refresh and try again.",
    satoshiTag: "Satoshi",
    syncEqual: "Mirror A = B",
    toggleBOneSat: "Set B = 1 sat",
  },
} as const;

export function OverflowWarRoomSection({ lang }: OverflowWarRoomSectionProps) {
  const t = COPY[lang];

  const [data, setData] = useState<OverflowWarRoomData | null>(
    cachedWarRoomData
  );
  const [error, setError] = useState<string | null>(null);

  // Simulator BigInt state — defaults to real Block #74638 exploit
  const [activePreset, setActivePreset] = useState<SimulatorPresetId | "custom">(
    "exploit"
  );
  const [outputASats, setOutputASats] = useState<bigint>(
    BLOCK_74638_OUTPUT_SATS
  );
  const [outputBSats, setOutputBSats] = useState<bigint>(
    BLOCK_74638_OUTPUT_SATS
  );

  // War Room scrubber state
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [expandedFullText, setExpandedFullText] = useState(false);
  const [copyDone, setCopyDone] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  useEffect(() => {
    let active = true;
    loadWarRoomData()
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

  const events = data?.events ?? [];
  const safeIndex =
    events.length > 0 ? Math.min(activeIndex, events.length - 1) : 0;
  const selectedEvent: OverflowWarRoomEvent | null = events[safeIndex] ?? null;

  // Reset full-text expansion when changing dispatch
  useEffect(() => {
    setExpandedFullText(false);
  }, [safeIndex]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || events.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= events.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isPlaying, events.length]);

  const sim = useMemo(
    () =>
      computeOverflowSimulation(
        outputASats,
        outputBSats,
        BLOCK_74638_INPUT_SATS
      ),
    [outputASats, outputBSats]
  );

  // Map the 6 milestone pills to actual indices in data.events
  const milestones = useMemo(() => {
    return MILESTONE_PHASES.map((phase) => {
      let idx = events.findIndex((e) => e.phase === phase && e.milestone);
      if (idx === -1) {
        idx = events.findIndex((e) => e.phase === phase);
      }
      const ev = idx >= 0 ? events[idx] : null;
      const utcPrefix = ev ? formatUtcHHMM(ev.timestampUtc) : "";
      return {
        phase,
        index: idx,
        event: ev,
        utcPrefix,
      };
    }).filter((m) => m.index >= 0 && m.event !== null);
  }, [events]);

  // Height meter domain
  const chainBounds = useMemo(() => {
    const base = (data?.incident.badBlockHeight ?? 74638) - 1;
    const peak = Math.max(
      base + 56,
      ...events.map((e) => Math.max(e.badChainHeight, e.patchedChainHeight))
    );
    return { base, peak, span: Math.max(1, peak - base) };
  }, [data, events]);

  const applyPreset = (preset: SimulatorPresetId) => {
    setActivePreset(preset);
    if (preset === "normal") {
      setOutputASats(NORMAL_SATS);
      setOutputBSats(NORMAL_SATS);
    } else if (preset === "edge") {
      setOutputASats(INT64_MAX);
      setOutputBSats(ONE_SAT);
    } else {
      setOutputASats(BLOCK_74638_OUTPUT_SATS);
      setOutputBSats(BLOCK_74638_OUTPUT_SATS);
    }
  };

  const handleTogglePlay = () => {
    if (events.length <= 1) return;
    if (!isPlaying && safeIndex >= events.length - 1) {
      setActiveIndex(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleCopyPng = async () => {
    if (!data || !selectedEvent) return;
    const canvas = document.createElement("canvas");
    renderWarRoomCard(canvas, { data, selectedEvent, lang });
    const filename = `overflow-warroom-${selectedEvent.archiveId}.png`;
    const res = await copyCanvasPngToClipboard(canvas, filename);
    if (res.ok) {
      setCopyDone(true);
      window.setTimeout(() => setCopyDone(false), 2000);
      if (res.method === "clipboard") {
        toast.success(
          lang === "zh"
            ? "已复制 16:9 战情卡片 PNG，可直接粘贴发布"
            : "16:9 War Room PNG copied to clipboard"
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
    if (!data || !selectedEvent) return;
    const canvas = document.createElement("canvas");
    renderWarRoomCard(canvas, { data, selectedEvent, lang });
    downloadCanvasPng(canvas, `overflow-warroom-${selectedEvent.archiveId}.png`);
    setDownloadDone(true);
    window.setTimeout(() => setDownloadDone(false), 1800);
    toast.success(
      lang === "zh"
        ? "已导出 1600×900 战情卡片 PNG"
        : "Downloaded 1600×900 War Room PNG"
    );
  };

  const badPct = selectedEvent
    ? Math.max(
        4,
        Math.min(
          100,
          ((selectedEvent.badChainHeight - chainBounds.base) /
            chainBounds.span) *
            100
        )
      )
    : 4;

  const patchedPct = selectedEvent
    ? Math.max(
        4,
        Math.min(
          100,
          ((selectedEvent.patchedChainHeight - chainBounds.base) /
            chainBounds.span) *
            100
        )
      )
    : 4;

  const patchedOvertaken = Boolean(
    selectedEvent &&
      selectedEvent.patchedChainHeight > selectedEvent.badChainHeight
  );

  return (
    <section
      id="warroom"
      className="w-full overflow-x-clip border-t border-[#2B374A] bg-[#0F141C] py-14 text-slate-100 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Viral Card Buttons */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded border border-red-500/40 bg-red-950/25 px-2.5 py-1 font-mono text-[11px] tracking-wider text-red-300">
              <AlertOctagon className="h-3.5 w-3.5 shrink-0 text-red-400" />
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
              disabled={!data || !selectedEvent}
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
              disabled={!data || !selectedEvent}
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

        {/* Incident Key Telemetry Strip */}
        {data && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-3.5">
              <div className="font-mono text-[11px] text-slate-400">
                {lang === "zh" ? "异常区块高度" : "EXPLOIT BLOCK"}
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-red-400 sm:text-xl">
                #{data.incident.badBlockHeight}
              </div>
            </div>
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-3.5">
              <div className="font-mono text-[11px] text-slate-400">
                {lang === "zh" ? "凭空增发总量" : "MINTED VIA OVERFLOW"}
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-100 sm:text-xl">
                184.46B BTC
              </div>
            </div>
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-3.5">
              <div className="font-mono text-[11px] text-slate-400">
                {lang === "zh" ? "发现至提交补丁" : "DETECT TO SVN PATCH"}
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#F7931A] sm:text-xl">
                {data.incident.patchDurationLabel}
              </div>
            </div>
            <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-3.5">
              <div className="font-mono text-[11px] text-slate-400">
                {lang === "zh" ? "战情原帖记录" : "TOPIC #823 LOG"}
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-100 sm:text-xl">
                {data.incident.satoshiPostCount} / {data.incident.totalTopicPosts}
              </div>
            </div>
          </div>
        )}

        {/* Main 2-Column Interactive Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT / TOP: Interactive int64_t Overflow Simulator */}
          <div className="min-w-0 rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-50">
                  <Cpu className="h-4 w-4 shrink-0 text-[#F7931A]" />
                  <span>{t.simTitle}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{t.simSubtitle}</p>
              </div>
            </div>

            {/* Preset Buttons */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "normal" as const, label: t.presetNormal },
                  { id: "edge" as const, label: t.presetEdge },
                  { id: "exploit" as const, label: t.presetExploit },
                ] as const
              ).map((preset) => {
                const active = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-preset={preset.id}
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors duration-150 ${
                      active
                        ? preset.id === "exploit"
                          ? "border-red-500/70 bg-red-500/15 text-red-300"
                          : "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                        : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-slate-500 hover:text-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Output A & B Sliders */}
            <div className="mt-4 space-y-3 rounded-lg border border-[#2B374A] bg-[#101621] p-3.5">
              {/* Output A */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[11px]">
                  <span className="text-slate-300">{t.outputALabel}</span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                    nValue &gt;= 0 PASS
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={1}
                  aria-label={t.outputALabel}
                  value={satsToSliderStep(outputASats)}
                  onChange={(e) => {
                    setActivePreset("custom");
                    setOutputASats(sliderStepToSats(Number(e.target.value)));
                  }}
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#2B374A] accent-[#F7931A]"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 font-mono text-[11px] tabular-nums">
                  <span className="text-slate-100">
                    {formatSatsToBtc(outputASats)} BTC
                  </span>
                  <span className="text-slate-400">{toHex64(outputASats)}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-500">
                  {formatSatsInteger(outputASats)} sats
                </div>
              </div>

              <div className="border-t border-[#2B374A]/70 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[11px]">
                  <span className="text-slate-300">{t.outputBLabel}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePreset("custom");
                        setOutputBSats(outputASats);
                      }}
                      className="rounded border border-[#2B374A] bg-[#161D29] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-[#F7931A]/50 hover:text-[#F9BA56]"
                    >
                      {t.syncEqual}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePreset("custom");
                        setOutputBSats(ONE_SAT);
                      }}
                      className="rounded border border-[#2B374A] bg-[#161D29] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-[#F7931A]/50 hover:text-[#F9BA56]"
                    >
                      {t.toggleBOneSat}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={1}
                  aria-label={t.outputBLabel}
                  value={satsToSliderStep(outputBSats)}
                  onChange={(e) => {
                    setActivePreset("custom");
                    setOutputBSats(sliderStepToSats(Number(e.target.value)));
                  }}
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#2B374A] accent-[#F7931A]"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 font-mono text-[11px] tabular-nums">
                  <span className="text-slate-100">
                    {formatSatsToBtc(outputBSats)} BTC
                  </span>
                  <span className="text-slate-400">{toHex64(outputBSats)}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-500">
                  {formatSatsInteger(outputBSats)} sats
                </div>
              </div>
            </div>

            {/* Live Sum & Two's Complement Wrap Readout */}
            <div className="mt-3 space-y-2.5">
              <div className="rounded-lg border border-[#2B374A] bg-[#101621] p-3 font-mono tabular-nums">
                <div className="text-[11px] text-slate-400">{t.rawSumLabel}</div>
                <div className="mt-1 break-all text-sm font-semibold text-slate-100">
                  {formatSatsToBtc(sim.rawUnsignedSum)} BTC
                </div>
                <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                  <span className="break-all">
                    {formatSatsInteger(sim.rawUnsignedSum)} sats
                  </span>
                  <span>{sim.rawUnsignedHex}</span>
                </div>
              </div>

              <div
                data-overflow-wrapped={sim.wrappedNegative ? "true" : "false"}
                className={`rounded-lg border p-3.5 font-mono tabular-nums transition-colors duration-200 ${
                  sim.wrappedNegative
                    ? "border-red-500/60 bg-red-950/35 text-red-200"
                    : "border-emerald-500/40 bg-emerald-950/20 text-emerald-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span>{t.wrappedLabel}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      sim.wrappedNegative
                        ? "bg-red-500/20 text-red-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {sim.wrappedNegative ? "BIT 63 = 1 (NEGATIVE)" : "BIT 63 = 0"}
                  </span>
                </div>

                <div
                  className={`mt-1.5 break-all text-lg font-bold sm:text-xl ${
                    sim.wrappedNegative ? "text-red-400" : "text-emerald-300"
                  }`}
                >
                  {formatSatsToBtc(sim.wrappedSignedSats)} BTC
                </div>

                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] opacity-90">
                  <span className="break-all">
                    {formatSatsInteger(sim.wrappedSignedSats)} sats
                  </span>
                  <span>{sim.wrappedSignedHex}</span>
                </div>

                <div className="mt-2 border-t border-current/20 pt-2 font-sans text-xs">
                  {sim.wrappedNegative ? t.overflowBanner : t.safeBanner}
                </div>
              </div>
            </div>

            {/* Why v0.3.9 Missed It + Satoshi's 3-line C++ Patch */}
            <div className="mt-3 rounded-lg border border-[#2B374A] bg-[#101621] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-slate-200">
                  {t.checkV039Title}
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    sim.v039Bypassed
                      ? "bg-red-500/20 text-red-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {sim.v039Bypassed ? "BYPASSED" : "NORMAL"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {sim.v039Bypassed ? t.checkV039Pass : t.checkV039Normal}
              </p>

              {/* Satoshi C++ Patch */}
              <div className="mt-3 border-t border-[#2B374A] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#F9BA56]">
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
                    <span>{t.patchTitle}</span>
                  </span>
                </div>

                <pre className="mt-2 overflow-x-auto rounded-md border border-[#2B374A] bg-[#0B1017] p-3 font-mono text-[11px] leading-5 text-slate-300">
                  <code>
                    <span className="block text-slate-500">
                      {"  int64 nTotal = 0;"}
                    </span>
                    <span className="block text-slate-500">
                      {"  foreach(const CTxOut& txout, vout) {"}
                    </span>
                    <span className="block text-slate-500">
                      {"    if (txout.nValue < 0) return error(...);"}
                    </span>
                    <span className="block bg-emerald-500/10 text-emerald-300">
                      {"+   if (txout.nValue > 21000000 * COIN)"}
                    </span>
                    <span className="block bg-emerald-500/10 text-emerald-300">
                      {'+     return error("txout.nValue too high");'}
                    </span>
                    <span className="block bg-emerald-500/10 text-emerald-300">
                      {"+   nTotal += txout.nValue;"}
                    </span>
                    <span className="block bg-emerald-500/10 text-emerald-300">
                      {"+   if (nTotal > 21000000 * COIN)"}
                    </span>
                    <span className="block bg-emerald-500/10 text-emerald-300">
                      {'+     return error("txout total too high");'}
                    </span>
                    <span className="block text-slate-500">{"  }"}</span>
                  </code>
                </pre>

                <div
                  className={`mt-2 inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] ${
                    sim.v0310Rejected
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-[#2B374A] bg-[#161D29] text-slate-300"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {sim.v0310Rejected ? t.patchRejected : t.patchAccepted} (
                    {formatSatsToBtc(MAX_MONEY_SATS)} BTC)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT / BOTTOM: Scrubbable 2h 36m War Room Stream */}
          <div className="min-w-0 rounded-xl border border-[#2B374A] bg-[#161D29] p-4 sm:p-6 lg:col-span-7">
            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-950/20 p-4 text-sm text-red-300">
                {t.errorText} ({error})
              </div>
            )}

            {!data && !error && (
              <div className="rounded-lg border border-[#2B374A] bg-[#101621] p-6 font-mono text-xs text-slate-400">
                {t.loadingText}
              </div>
            )}

            {data && selectedEvent && (
              <div className="space-y-4">
                {/* Header + Playback Controls */}
                <div className="flex flex-col gap-3 border-b border-[#2B374A] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-50">
                    <GitBranch className="h-4 w-4 shrink-0 text-[#F7931A]" />
                    <span>{t.warRoomTitle}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#F7931A] px-3 py-1.5 font-mono text-xs font-semibold text-[#0F141C] transition-colors duration-150 hover:bg-[#F9BA56]"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Play className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{isPlaying ? t.pause : t.play}</span>
                    </button>

                    <button
                      type="button"
                      aria-label="Previous dispatch"
                      disabled={safeIndex <= 0}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveIndex((prev) => Math.max(0, prev - 1));
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2B374A] bg-[#0F141C] text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      aria-label="Next dispatch"
                      disabled={safeIndex >= events.length - 1}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveIndex((prev) =>
                          Math.min(events.length - 1, prev + 1)
                        );
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2B374A] bg-[#0F141C] text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>

                    <span className="ml-1 font-mono text-xs tabular-nums text-slate-400">
                      {safeIndex + 1} / {events.length}
                    </span>
                  </div>
                </div>

                {/* Milestone Quick-Jump Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {milestones.map((m) => {
                    const isCurrent = m.index === safeIndex;
                    const isActivePhase = selectedEvent.phase === m.phase;
                    const meta = PHASE_META[m.phase];
                    return (
                      <button
                        key={m.phase}
                        type="button"
                        data-milestone={m.phase}
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveIndex(m.index);
                        }}
                        className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                          isCurrent
                            ? "border-[#F7931A] bg-[#F7931A]/20 text-[#F9BA56]"
                            : isActivePhase
                              ? "border-[#F7931A]/50 bg-[#F7931A]/10 text-slate-200"
                              : "border-[#2B374A] bg-[#0F141C] text-slate-300 hover:border-slate-500 hover:text-slate-100"
                        }`}
                      >
                        <span className="text-[#F7931A]">{m.utcPrefix}</span>{" "}
                        <span>{lang === "zh" ? meta.shortZh : meta.shortEn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Timeline Range Scrubber */}
                <div className="rounded-lg border border-[#2B374A] bg-[#101621] px-3.5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                    <span className="text-[#F9BA56]">
                      T+{selectedEvent.elapsedMinutes}m
                    </span>
                    <span className="text-slate-300">
                      {formatUtcTimeShort(selectedEvent.timestampUtc)} ·{" "}
                      {selectedEvent.timestampBeijing}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, events.length - 1)}
                    value={safeIndex}
                    aria-label="War room timeline scrubber"
                    onChange={(e) => {
                      setIsPlaying(false);
                      setActiveIndex(Number(e.target.value));
                    }}
                    className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#2B374A] accent-[#F7931A]"
                  />
                </div>

                {/* Live Bad Chain vs Patched Chain Height Race */}
                <div className="rounded-lg border border-[#2B374A] bg-[#101621] p-3.5">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-200">
                      {t.chainRaceTitle}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        patchedOvertaken
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-red-500/40 bg-red-500/15 text-red-300"
                      }`}
                    >
                      {patchedOvertaken ? t.reorgComplete : t.badAhead}
                    </span>
                  </div>

                  <div className="space-y-2.5 font-mono text-xs tabular-nums">
                    {/* Bad Chain */}
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-red-300">{t.badChainLabel}</span>
                        <span className="font-semibold text-red-400">
                          #{selectedEvent.badChainHeight}{" "}
                          <span className="text-[11px] font-normal text-slate-400">
                            (+
                            {Math.max(
                              0,
                              selectedEvent.badChainHeight - chainBounds.base
                            )}
                            )
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F141C] ring-1 ring-[#2B374A]">
                        <div
                          className="h-full rounded-full bg-red-500/80 transition-all duration-300"
                          style={{ width: `${badPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Patched Chain */}
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span
                          className={
                            patchedOvertaken
                              ? "text-emerald-300"
                              : "text-[#F9BA56]"
                          }
                        >
                          {t.patchedChainLabel}
                        </span>
                        <span
                          className={`font-semibold ${
                            patchedOvertaken
                              ? "text-emerald-300"
                              : "text-[#F7931A]"
                          }`}
                        >
                          #{selectedEvent.patchedChainHeight}{" "}
                          <span className="text-[11px] font-normal text-slate-400">
                            (+
                            {Math.max(
                              0,
                              selectedEvent.patchedChainHeight - chainBounds.base
                            )}
                            )
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F141C] ring-1 ring-[#2B374A]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            patchedOvertaken ? "bg-emerald-400" : "bg-[#F7931A]"
                          }`}
                          style={{ width: `${patchedPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Active Authentic Event Card */}
                <article className="rounded-xl border border-[#2B374A] bg-[#101621] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          selectedEvent.isSatoshi
                            ? "border-[#F7931A]/50 bg-[#F7931A]/15 text-[#F9BA56]"
                            : "border-[#2B374A] bg-[#161D29] text-slate-200"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            selectedEvent.isSatoshi
                              ? "bg-[#F7931A]"
                              : "bg-slate-400"
                          }`}
                        />
                        <span>{selectedEvent.author}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[11px] text-slate-400">
                        {selectedEvent.source === "email" ? (
                          <Mail className="h-3 w-3 shrink-0" />
                        ) : (
                          <MessageSquare className="h-3 w-3 shrink-0" />
                        )}
                        <span>
                          {selectedEvent.source === "email"
                            ? "bitcoin-list"
                            : "Bitcointalk #823"}
                        </span>
                      </span>

                      <span className="rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {PHASE_META[selectedEvent.phase][lang]}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-semibold tabular-nums text-[#F7931A]">
                      T+{selectedEvent.elapsedMinutes}m
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-50 sm:text-lg">
                    {lang === "zh"
                      ? selectedEvent.headlineZh
                      : selectedEvent.headlineEn}
                  </h3>

                  <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                    {selectedEvent.timestampUtc} ·{" "}
                    {selectedEvent.timestampBeijing} · #{selectedEvent.archiveId}
                  </div>

                  {/* Original Post Text */}
                  <div className="mt-3.5 max-h-64 overflow-y-auto rounded-lg border-l-2 border-[#F7931A] bg-[#0B1017] p-3.5">
                    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-200">
                      {expandedFullText
                        ? selectedEvent.fullText
                        : selectedEvent.excerpt || selectedEvent.fullText}
                    </pre>
                  </div>

                  {/* Card Action Bar */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B374A] pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigateToArchiveId(selectedEvent.archiveId)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#F7931A]/50 bg-[#F7931A]/15 px-2.5 py-1.5 font-mono text-xs font-medium text-[#F9BA56] transition-colors hover:bg-[#F7931A]/25"
                      >
                        <span>
                          {t.openArchive} #{selectedEvent.archiveId}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </button>

                      {selectedEvent.fullText.length >
                        (selectedEvent.excerpt?.length ?? 0) + 24 && (
                        <button
                          type="button"
                          onClick={() => setExpandedFullText((prev) => !prev)}
                          className="rounded-md border border-[#2B374A] bg-[#161D29] px-2.5 py-1.5 font-mono text-xs text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100"
                        >
                          {expandedFullText ? t.showExcerpt : t.showFullText}
                        </button>
                      )}
                    </div>

                    <a
                      href={selectedEvent.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-slate-400 transition-colors hover:text-slate-100"
                    >
                      <span>{t.sourceLink}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </div>
                </article>

                {/* Compact Event Stream List */}
                <div className="rounded-lg border border-[#2B374A] bg-[#101621] p-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-400">
                    <span>{t.feedTitle}</span>
                    <span className="tabular-nums">{events.length}</span>
                  </div>
                  <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                    {events.map((ev, idx) => {
                      const active = idx === safeIndex;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setActiveIndex(idx);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors duration-150 ${
                            active
                              ? "border-[#F7931A]/60 bg-[#F7931A]/12 text-slate-50"
                              : "border-transparent bg-[#161D29]/60 text-slate-300 hover:border-[#2B374A] hover:bg-[#161D29]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#F7931A]">
                              T+{ev.elapsedMinutes}m
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                ev.isSatoshi
                                  ? "bg-[#F7931A]/15 text-[#F9BA56]"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {ev.isSatoshi ? t.satoshiTag : ev.author}
                            </span>
                            <span className="truncate text-xs">
                              {lang === "zh" ? ev.headlineZh : ev.headlineEn}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-500">
                            {formatUtcHHMM(ev.timestampUtc)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default OverflowWarRoomSection;
