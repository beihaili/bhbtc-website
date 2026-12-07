import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  GitBranch,
  Github,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Terminal,
  Zap,
} from "lucide-react";
import {
  CRASH_MATRIX,
  CRASH_RECOVERY_STEPS,
  DECIDE_SETTLE_ROWS,
  HONEST_BOUNDARIES,
  HTTP_402_STEPS,
  SATS4TOKENS_TRACKS,
  SATS4TOKENS_URLS,
  SETUP_SNIPPETS,
  VERIFIABLE_EVIDENCE,
  type CrashMatrixKey,
  type CrashPointId,
  type CrashRailId,
  type Lang,
  type SetupModeId,
} from "@/data/protocolData";

export interface Sats4TokensWorkbenchProps {
  lang: Lang;
}

type WorkbenchTab = "flow" | "crash";
type CrashPhase = "idle" | "running" | "crashed" | "recovering" | "recovered";

const COPY = {
  zh: {
    eyebrow: "WAVE 01 · 旗舰协议",
    subtitle:
      "用 Cashu 电子现金与闪电网络结算 AI API 额度，无需注册账号、无需信用卡，崩溃后严格只入账一次。",
    openMainnet: "打开主网网关",
    viewRepo: "GitHub (MIT)",
    tabFlow: "HTTP 402 流程 (v2)",
    tabCrash: "模拟 kill -9 崩溃恢复",
    v2Badge: "v2 · feat/v2-open-core-foundation",
    runRequest: "Run Request",
    running: "执行中...",
    reset: "重置",
    wireTitle: "v2 HTTP 402 协议帧与 Ed25519 回执",
    stepHint:
      "点击任意步骤查看真实路由与响应头，或运行完整 HTTP 402 -> 200 OK 流程。",
    receiptVerified:
      "X-Sats4Tokens-Receipt-Sig 可用 /.well-known/sats4tokens.json 离线验签",
    setupTitle: "快速接入命令",
    copyCmd: "复制",
    copied: "已复制",
    crashBanner: "真实 scripts/crash-demo.ts 2×2 混沌矩阵",
    railPrompt: "支付路径：",
    pointPrompt: "崩溃注入点：",
    railCashu: "Cashu (NUT-03/07)",
    railLightning: "Lightning (NUT-04/17)",
    simulateKill: "Simulate kill -9",
    restartProcess: "Restart Process",
    replaying: "自动恢复中...",
    crashStateLabel: "SIGKILL (exit 137) 进程已强杀",
    recoveringLabel:
      "recover() 扫描 SETTLING -> NUT-09 /v1/restore -> decideSettle()...",
    invariantBadge: "0 sats lost · 0 double-pay",
    invariantSub: "幂等账本校验通过 · 仅入账一次",
    terminalTitle: "recover() 恢复日志",
    ledgerTitle: "ledger.json 状态变更",
    ledgerBefore: "崩溃落盘 (SETTLING)",
    ledgerAfter: "恢复后 (PAID)",
    idleCrashHint:
      "选择支付路径与注入点，点击 Simulate kill -9 运行真实 2×2 恢复轨迹。",
    truthTableTitle: "decideSettle() 6 行恢复真值表",
    truthTableSource: "查看 src/ledger.ts",
    colFacts: "重启核验事实",
    colAction: "动作",
    colOutcome: "结算结果",
    evidenceTitle: "可验证证据",
    evidenceBadge: "VERIFIABLE PROOF",
    boundariesTitle: "坦诚边界",
    boundariesBadge: "TRUST LEDGER",
    sigkillInjected: "SIGKILL · exit 137",
  },
  en: {
    eyebrow: "WAVE 01 · FLAGSHIP PROTOCOL",
    subtitle:
      "Settle AI API access with Cashu ecash and Lightning. No account, no credit card, credited exactly once across crashes.",
    openMainnet: "Open Mainnet",
    viewRepo: "GitHub (MIT)",
    tabFlow: "HTTP 402 Flow (v2)",
    tabCrash: "Simulate kill -9 Recovery",
    v2Badge: "v2 · feat/v2-open-core-foundation",
    runRequest: "Run Request",
    running: "Running...",
    reset: "Reset",
    wireTitle: "v2 HTTP 402 Wire & Ed25519 Receipt Inspector",
    stepHint:
      "Click any step to inspect exact route and headers, or run the full HTTP 402 -> 200 OK sequence.",
    receiptVerified:
      "X-Sats4Tokens-Receipt-Sig verified offline via /.well-known/sats4tokens.json",
    setupTitle: "Quick Setup Commands",
    copyCmd: "Copy",
    copied: "Copied",
    crashBanner: "Real scripts/crash-demo.ts 2x2 chaos matrix",
    railPrompt: "Payment rail:",
    pointPrompt: "Crash point:",
    railCashu: "Cashu (NUT-03/07)",
    railLightning: "Lightning (NUT-04/17)",
    simulateKill: "Simulate kill -9",
    restartProcess: "Restart Process",
    replaying: "Recovering...",
    crashStateLabel: "SIGKILL (exit 137) Process Killed",
    recoveringLabel:
      "recover() scanning SETTLING -> NUT-09 /v1/restore -> decideSettle()...",
    invariantBadge: "0 sats lost · 0 double-pay",
    invariantSub: "Idempotent invariant verified · credited once",
    terminalTitle: "recover() Execution Trace",
    ledgerTitle: "ledger.json State Diff",
    ledgerBefore: "On Disk at Crash (SETTLING)",
    ledgerAfter: "After recover() (PAID)",
    idleCrashHint:
      "Select a payment rail and crash injection point, then click Simulate kill -9.",
    truthTableTitle: "decideSettle() 6-Row Recovery Truth Table",
    truthTableSource: "View src/ledger.ts",
    colFacts: "Observed Facts on Boot",
    colAction: "Action",
    colOutcome: "Settlement Behavior",
    evidenceTitle: "Verifiable Proof",
    evidenceBadge: "VERIFIABLE PROOF",
    boundariesTitle: "Honest Boundaries",
    boundariesBadge: "TRUST LEDGER",
    sigkillInjected: "SIGKILL · exit 137",
  },
} as const;

export function Sats4TokensWorkbench({ lang }: Sats4TokensWorkbenchProps) {
  const t = COPY[lang];

  const [activeTab, setActiveTab] = useState<WorkbenchTab>("flow");

  // Tab 1: HTTP 402 Flow state (v2)
  const [flowStep, setFlowStep] = useState<number>(0);
  const [flowRunning, setFlowRunning] = useState<boolean>(false);
  const [flowCompleted, setFlowCompleted] = useState<boolean>(false);
  const [setupMode, setSetupMode] = useState<SetupModeId>("mainnet");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Tab 2: Real 2x2 kill -9 Crash Recovery state
  const [rail, setRail] = useState<CrashRailId>("cashu");
  const [crashPoint, setCrashPoint] = useState<CrashPointId>("after-mint");
  const [crashPhase, setCrashPhase] = useState<CrashPhase>("idle");
  const [crashActiveStep, setCrashActiveStep] = useState<number>(-1);
  const [crashLogLines, setCrashLogLines] = useState<string[]>([]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const copyText = useCallback(
    async (text: string, id: string) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopiedId(id);
      schedule(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    },
    [schedule]
  );

  // Tab 1 actions
  const handleRunFlow = useCallback(() => {
    clearTimers();
    setFlowRunning(true);
    setFlowCompleted(false);
    setFlowStep(0);

    schedule(() => setFlowStep(1), 220);
    schedule(() => setFlowStep(2), 500);
    schedule(() => {
      setFlowStep(3);
      setFlowRunning(false);
      setFlowCompleted(true);
    }, 780);
  }, [clearTimers, schedule]);

  const handleResetFlow = useCallback(() => {
    clearTimers();
    setFlowRunning(false);
    setFlowCompleted(false);
    setFlowStep(0);
  }, [clearTimers]);

  const handleSelectFlowStep = useCallback(
    (index: number) => {
      clearTimers();
      setFlowRunning(false);
      setFlowStep(index);
      setFlowCompleted(index === HTTP_402_STEPS.length - 1);
    },
    [clearTimers]
  );

  // Tab 2 actions
  const matrixKey: CrashMatrixKey = `${rail}:${crashPoint}`;
  const currentScenario = CRASH_MATRIX[matrixKey];

  const runRecoverySequence = useCallback(
    (key: CrashMatrixKey, currentLang: Lang) => {
      const scenario = CRASH_MATRIX[key];
      const baseLogs = [...scenario.crashLogs[currentLang]];
      const recLogs = scenario.recoveryLogs[currentLang];

      setCrashPhase("recovering");
      setCrashActiveStep(4);
      setCrashLogLines([...baseLogs, recLogs[0], recLogs[1]]);

      schedule(() => {
        setCrashLogLines([...baseLogs, recLogs[0], recLogs[1], recLogs[2]]);
      }, 240);

      schedule(() => {
        setCrashActiveStep(5);
        setCrashPhase("recovered");
        setCrashLogLines([...baseLogs, ...recLogs]);
      }, 520);
    },
    [schedule]
  );

  const handleSimulateKill9 = useCallback(() => {
    clearTimers();
    const key: CrashMatrixKey = `${rail}:${crashPoint}`;
    const scenario = CRASH_MATRIX[key];
    const logs = scenario.crashLogs[lang];

    setCrashPhase("running");
    setCrashActiveStep(0);
    setCrashLogLines([logs[0], logs[1]]);

    schedule(() => {
      setCrashActiveStep(scenario.crashStepIndex);
      setCrashPhase("crashed");
      setCrashLogLines([...logs]);
    }, 220);

    schedule(() => {
      runRecoverySequence(key, lang);
    }, 880);
  }, [clearTimers, crashPoint, lang, rail, runRecoverySequence, schedule]);

  const handleManualRestart = useCallback(() => {
    clearTimers();
    runRecoverySequence(matrixKey, lang);
  }, [clearTimers, lang, matrixKey, runRecoverySequence]);

  const handleResetCrash = useCallback(() => {
    clearTimers();
    setCrashPhase("idle");
    setCrashActiveStep(-1);
    setCrashLogLines([]);
  }, [clearTimers]);

  const handleSelectRail = useCallback(
    (nextRail: CrashRailId) => {
      clearTimers();
      setRail(nextRail);
      setCrashPhase("idle");
      setCrashActiveStep(-1);
      setCrashLogLines([]);
    },
    [clearTimers]
  );

  const handleSelectCrashPoint = useCallback(
    (nextPoint: CrashPointId) => {
      clearTimers();
      setCrashPoint(nextPoint);
      setCrashPhase("idle");
      setCrashActiveStep(-1);
      setCrashLogLines([]);
    },
    [clearTimers]
  );

  useEffect(() => {
    const scenario = CRASH_MATRIX[matrixKey];
    if (crashPhase === "crashed") {
      setCrashLogLines([...scenario.crashLogs[lang]]);
    } else if (crashPhase === "recovered") {
      setCrashLogLines([
        ...scenario.crashLogs[lang],
        ...scenario.recoveryLogs[lang],
      ]);
    }
  }, [lang, matrixKey, crashPhase]);

  const currentFlow = HTTP_402_STEPS[flowStep];
  const activeSetup = SETUP_SNIPPETS[setupMode];

  return (
    <section
      id="sats4tokens"
      aria-labelledby="sats4tokens-heading"
      className="scroll-mt-20 border-b border-[#2B374A] bg-[#0F141C] py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Flagship Container with subtle Bitcoin orange border highlight */}
        <div className="min-w-0 overflow-hidden rounded-lg border border-[#F7931A]/40 bg-[#161D29] shadow-[0_0_0_1px_rgba(247,147,26,0.08)]">
          {/* Top Header */}
          <div className="border-b border-[#2B374A] px-4 py-5 sm:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#F7931A]/40 bg-[#F7931A]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#F7931A]">
                    <Zap className="h-3 w-3" />
                    {t.eyebrow}
                  </span>
                  <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                    main: Key Shop Live
                  </span>
                  <span className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 font-mono text-[11px] text-[#F9BA56]">
                    v2: HTTP 402 + Ed25519
                  </span>
                </div>
                <h2
                  id="sats4tokens-heading"
                  className="font-mono text-2xl font-bold tracking-tight text-[#F0F4F8] sm:text-3xl"
                >
                  sats4tokens
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[#9BA8BC]">
                  {t.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                <a
                  href={SATS4TOKENS_URLS.mainnet}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A] bg-[#F7931A] px-3.5 py-2 text-xs font-semibold text-[#0F141C] transition-colors duration-200 hover:bg-[#F9BA56]"
                >
                  <span>{t.openMainnet}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={SATS4TOKENS_URLS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3.5 py-2 text-xs font-medium text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>{t.viewRepo}</span>
                </a>
              </div>
            </div>

            {/* Honest main vs v2 Protocol Framing Strip */}
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {SATS4TOKENS_TRACKS.map((track) => {
                const isMain = track.id === "main";
                return (
                  <div
                    key={track.id}
                    className={`min-w-0 rounded-md border p-3 ${
                      isMain
                        ? "border-emerald-500/35 bg-[#0F141C]"
                        : "border-[#2B374A] bg-[#0F141C]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          isMain
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-[#F9BA56]/40 bg-[#F9BA56]/10 text-[#F9BA56]"
                        }`}
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>{track.badge}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#6E7D94]">
                        {track.status[lang]}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#F0F4F8]">
                      {track.title[lang]}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#9BA8BC]">
                      {track.summary[lang]}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {track.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="rounded border border-[#2B374A] bg-[#161D29] px-1.5 py-0.5 font-mono text-[10px] text-[#CBD5E1]"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Tab Switcher */}
            <div
              role="tablist"
              aria-label="sats4tokens workbench modes"
              className="mt-5 flex flex-wrap gap-2 border-t border-[#2B374A]/80 pt-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "flow"}
                onClick={() => setActiveTab("flow")}
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  activeTab === "flow"
                    ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                    : "border-[#2B374A] bg-[#0F141C] text-[#9BA8BC] hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>{t.tabFlow}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "crash"}
                onClick={() => setActiveTab("crash")}
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  activeTab === "crash"
                    ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                    : "border-[#2B374A] bg-[#0F141C] text-[#9BA8BC] hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                }`}
              >
                <Skull className="h-3.5 w-3.5" />
                <span>{t.tabCrash}</span>
              </button>
            </div>
          </div>

          {/* Interactive Workbench Body */}
          <div className="p-4 sm:p-6">
            {activeTab === "flow" ? (
              <div className="space-y-5">
                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRunFlow}
                      disabled={flowRunning}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A] bg-[#F7931A] px-3.5 py-2 font-mono text-xs font-semibold text-[#0F141C] transition-colors duration-200 hover:bg-[#F9BA56] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{flowRunning ? t.running : t.runRequest}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetFlow}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 font-mono text-xs font-medium text-[#9BA8BC] transition-colors duration-200 hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.reset}</span>
                    </button>
                    <a
                      href={SATS4TOKENS_URLS.v2Branch}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[#F9BA56]/40 bg-[#F9BA56]/10 px-2 py-1 font-mono text-[11px] font-medium text-[#F9BA56] transition-colors duration-200 hover:bg-[#F9BA56]/20"
                    >
                      <GitBranch className="h-3 w-3" />
                      <span>{t.v2Badge}</span>
                    </a>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="text-[#6E7D94]">STEP</span>
                    <span className="rounded border border-[#2B374A] bg-[#0F141C] px-2 py-0.5 text-[#F9BA56]">
                      0{flowStep + 1} / 04
                    </span>
                    {flowCompleted && (
                      <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>200 OK</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* 4-Step Pipeline Strip */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {HTTP_402_STEPS.map((step, idx) => {
                    const isActive = idx === flowStep;
                    const isPassed =
                      idx < flowStep || (flowCompleted && idx === 3);

                    const borderClass = isActive
                      ? step.statusTone === "emerald"
                        ? "border-emerald-400/70 bg-emerald-500/10"
                        : "border-[#F7931A] bg-[#F7931A]/10"
                      : isPassed
                        ? "border-[#2B374A] bg-[#111822]"
                        : "border-[#2B374A]/80 bg-[#0F141C]/80 hover:border-[#3E4F69]";

                    const tagClass =
                      step.statusTone === "emerald"
                        ? "text-emerald-300 border-emerald-500/40 bg-emerald-500/10"
                        : step.statusTone === "orange"
                          ? "text-[#F7931A] border-[#F7931A]/40 bg-[#F7931A]/10"
                          : step.statusTone === "amber"
                            ? "text-[#F9BA56] border-[#F9BA56]/40 bg-[#F9BA56]/10"
                            : "text-[#9BA8BC] border-[#2B374A] bg-[#161D29]";

                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => handleSelectFlowStep(idx)}
                        className={`min-w-0 rounded-md border p-3 text-left transition-all duration-200 ${borderClass}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold tabular-nums text-[#6E7D94]">
                            {step.index}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${tagClass}`}
                          >
                            {step.statusTag}
                          </span>
                        </div>
                        <p className="mt-2 break-words font-mono text-xs font-semibold text-[#F0F4F8]">
                          {step.label[lang]}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#9BA8BC]">
                          {step.summary[lang]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* HTTP Wire Inspector */}
                <div className="min-w-0 overflow-hidden rounded-md border border-[#2B374A] bg-[#0A0E14]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] bg-[#111822] px-3.5 py-2">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#9BA8BC]">
                      <Terminal className="h-3.5 w-3.5 text-[#F7931A]" />
                      <span>{t.wireTitle}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#6E7D94]">
                      {currentFlow.statusTag}
                    </span>
                  </div>
                  <div className="overflow-x-auto p-3.5">
                    <pre className="font-mono text-xs leading-relaxed text-[#E6EDF3]">
                      <code>{currentFlow.httpBlock}</code>
                    </pre>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B374A]/80 bg-[#0F141C] px-3.5 py-2 text-[11px]">
                    <span className="text-[#9BA8BC]">
                      {flowCompleted ? t.receiptVerified : t.stepHint}
                    </span>
                    {flowCompleted && (
                      <span className="font-mono text-emerald-300">
                        X-Sats4Tokens-Receipt-Sig · Ed25519
                      </span>
                    )}
                  </div>
                </div>

                {/* 2-Pill Copyable Setup Block: Mainnet (main live) vs HTTP 402 (v2 branch) */}
                <div className="min-w-0 rounded-md border border-[#2B374A] bg-[#0F141C] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9BA8BC]">
                        {t.setupTitle}
                      </span>
                      <div className="inline-flex rounded border border-[#2B374A] bg-[#0A0E14] p-0.5">
                        {(["mainnet", "v2"] as const).map((mode) => {
                          const selected = setupMode === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setSetupMode(mode)}
                              className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-200 ${
                                selected
                                  ? "bg-[#F7931A]/20 text-[#F9BA56]"
                                  : "text-[#9BA8BC] hover:text-[#E6EDF3]"
                              }`}
                            >
                              {SETUP_SNIPPETS[mode].pillLabel[lang]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(activeSetup.command, "setup-main")}
                      className="inline-flex items-center gap-1.5 rounded border border-[#2B374A] bg-[#161D29] px-2.5 py-1 font-mono text-[11px] text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      {copiedId === "setup-main" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-300">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t.copyCmd}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#9BA8BC]">
                    {activeSetup.hint[lang]}
                  </p>

                  <div className="mt-2 overflow-x-auto rounded border border-[#2B374A]/70 bg-[#0A0E14] px-3 py-2">
                    <code className="whitespace-nowrap font-mono text-xs text-[#F9BA56]">
                      {activeSetup.command}
                    </code>
                  </div>

                  {activeSetup.secondaryCommand && (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#6E7D94]">
                          {activeSetup.secondaryLabel?.[lang]}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              activeSetup.secondaryCommand!,
                              "setup-discovery"
                            )
                          }
                          className="inline-flex items-center gap-1 rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[10px] text-[#9BA8BC] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                        >
                          {copiedId === "setup-discovery" ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span className="text-emerald-300">
                                {t.copied}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>{t.copyCmd}</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="overflow-x-auto rounded border border-[#2B374A]/70 bg-[#0A0E14] px-3 py-1.5">
                        <code className="whitespace-nowrap font-mono text-xs text-[#CBD5E1]">
                          {activeSetup.secondaryCommand}
                        </code>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* TAB 2: Real 2x2 Chaos Matrix + ledger.json Diff + 6-Row decideSettle() Truth Table */
              <div className="space-y-5">
                {/* 2x2 Matrix Control Panel */}
                <div className="space-y-3 rounded-md border border-[#2B374A] bg-[#0F141C] p-3.5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-2.5">
                      <div className="font-mono text-[11px] text-[#9BA8BC]">
                        {t.crashBanner}
                      </div>

                      {/* Rail Selector */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-[#9BA8BC]">
                          {t.railPrompt}
                        </span>
                        {(
                          [
                            { id: "cashu", label: t.railCashu },
                            { id: "lightning", label: t.railLightning },
                          ] as const
                        ).map((item) => {
                          const selected = rail === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelectRail(item.id)}
                              className={`rounded border px-2.5 py-1 font-mono text-xs transition-colors duration-200 ${
                                selected
                                  ? "border-[#F7931A] bg-[#F7931A]/15 text-[#F9BA56]"
                                  : "border-[#2B374A] bg-[#161D29] text-[#9BA8BC] hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Crash Point Selector */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-[#9BA8BC]">
                          {t.pointPrompt}
                        </span>
                        {(["after-writeahead", "after-mint"] as const).map(
                          (pt) => {
                            const selected = crashPoint === pt;
                            return (
                              <button
                                key={pt}
                                type="button"
                                onClick={() => handleSelectCrashPoint(pt)}
                                className={`rounded border px-2.5 py-1 font-mono text-xs transition-colors duration-200 ${
                                  selected
                                    ? "border-red-500/70 bg-red-500/15 text-red-300"
                                    : "border-[#2B374A] bg-[#161D29] text-[#9BA8BC] hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                                }`}
                              >
                                {pt}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      <button
                        type="button"
                        onClick={handleSimulateKill9}
                        disabled={
                          crashPhase === "running" ||
                          crashPhase === "recovering"
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-500/80 bg-red-500/20 px-3.5 py-2 font-mono text-xs font-semibold text-red-200 transition-colors duration-200 hover:bg-red-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Skull className="h-3.5 w-3.5" />
                        <span>
                          {crashPhase === "recovering"
                            ? t.replaying
                            : t.simulateKill}
                        </span>
                      </button>

                      {(crashPhase === "crashed" ||
                        crashPhase === "recovered") && (
                        <button
                          type="button"
                          onClick={handleManualRestart}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#F7931A]/70 bg-[#F7931A]/15 px-3 py-2 font-mono text-xs font-semibold text-[#F9BA56] transition-colors duration-200 hover:bg-[#F7931A]/25"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>{t.restartProcess}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetCrash}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#161D29] px-3 py-2 font-mono text-xs text-[#9BA8BC] transition-colors duration-200 hover:border-[#3E4F69] hover:text-[#E6EDF3]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t.reset}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Exact CLI Command Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#2B374A]/80 bg-[#0A0E14] px-3 py-2">
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      <code className="whitespace-nowrap font-mono text-xs text-[#F9BA56]">
                        $ {currentScenario.command}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(currentScenario.command, "crash-cmd")
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#2B374A] bg-[#161D29] px-2 py-0.5 font-mono text-[10px] text-[#E6EDF3] transition-colors duration-200 hover:border-[#F7931A]/60 hover:text-[#F9BA56]"
                    >
                      {copiedId === "crash-cmd" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-300">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t.copyCmd}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Live Status Banners */}
                {crashPhase === "crashed" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-500/60 bg-red-500/10 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 font-mono text-xs font-semibold text-red-300">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{t.crashStateLabel}</span>
                    </div>
                    <span className="font-mono text-[11px] text-red-200/80">
                      {currentScenario.title[lang]}
                    </span>
                  </div>
                )}

                {crashPhase === "recovering" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#F9BA56]/60 bg-[#F9BA56]/10 px-3.5 py-2.5">
                    <span className="font-mono text-xs font-semibold text-[#F9BA56]">
                      {t.recoveringLabel}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#E6EDF3]">
                      SETTLING -&gt; NUT-09 -&gt; {currentScenario.decisionAction}
                    </span>
                  </div>
                )}

                {crashPhase === "recovered" && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span className="font-mono text-xs font-bold tracking-tight text-emerald-300">
                        {t.invariantBadge}
                      </span>
                      <span className="text-xs text-emerald-200/80">
                        · {t.invariantSub}
                      </span>
                    </div>
                    <span className="rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 font-mono text-[11px] text-red-300">
                      {rail} / {crashPoint} · decideSettle() =&gt;{" "}
                      {currentScenario.decisionAction}
                    </span>
                  </div>
                )}

                {/* 6-Step State Machine Grid */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {CRASH_RECOVERY_STEPS.map((step, idx) => {
                    const isSelectedCrashNode = step.crashPoint === crashPoint;
                    const hitSigkillHere =
                      isSelectedCrashNode &&
                      (crashPhase === "crashed" ||
                        crashPhase === "recovering" ||
                        crashPhase === "recovered");
                    const isRecoveryNode = idx >= 4;
                    const isRecoveredActive =
                      (crashPhase === "recovering" && idx === 4) ||
                      (crashPhase === "recovered" && isRecoveryNode);
                    const isBeforeCrashCompleted =
                      crashPhase !== "idle" &&
                      idx <= currentScenario.crashStepIndex &&
                      !(crashPhase === "running" && idx > crashActiveStep);
                    const isUnreachedInWriteAhead =
                      crashPoint === "after-writeahead" &&
                      (idx === 2 || idx === 3) &&
                      crashPhase === "crashed";

                    let cardStyle =
                      "border-[#2B374A] bg-[#0F141C] text-[#9BA8BC]";
                    if (hitSigkillHere && crashPhase === "crashed") {
                      cardStyle =
                        "border-red-500/80 bg-red-500/15 text-[#F0F4F8]";
                    } else if (isRecoveredActive) {
                      cardStyle =
                        "border-emerald-500/60 bg-emerald-500/10 text-[#F0F4F8]";
                    } else if (hitSigkillHere) {
                      cardStyle =
                        "border-red-500/50 bg-[#161D29] text-[#F0F4F8]";
                    } else if (
                      isBeforeCrashCompleted ||
                      crashPhase === "recovered"
                    ) {
                      cardStyle =
                        "border-[#F7931A]/45 bg-[#111822] text-[#F0F4F8]";
                    } else if (isUnreachedInWriteAhead) {
                      cardStyle =
                        "border-[#2B374A]/60 bg-[#0F141C]/50 opacity-55";
                    }

                    return (
                      <div
                        key={step.id}
                        className={`min-w-0 rounded-md border p-3 transition-all duration-200 ${cardStyle}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-semibold tabular-nums text-[#6E7D94]">
                            0{step.stepNumber}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {step.crashPoint && (
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  hitSigkillHere
                                    ? "border-red-500/70 bg-red-500/20 text-red-200"
                                    : isSelectedCrashNode
                                      ? "border-red-500/40 bg-red-500/10 text-red-300"
                                      : "border-[#2B374A] bg-[#161D29] text-[#6E7D94]"
                                }`}
                              >
                                {hitSigkillHere
                                  ? t.sigkillInjected
                                  : step.crashPoint}
                              </span>
                            )}
                            <span className="rounded border border-[#2B374A] bg-[#0A0E14] px-1.5 py-0.5 font-mono text-[10px] text-[#9BA8BC]">
                              {step.techTag}
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 text-xs font-semibold text-[#F0F4F8]">
                          {step.title[lang]}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#9BA8BC]">
                          {step.detail[lang]}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Live Recovery Trace + ledger.json State Diff */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Terminal Log */}
                  <div className="min-w-0 overflow-hidden rounded-md border border-[#2B374A] bg-[#0A0E14]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] bg-[#111822] px-3.5 py-2">
                      <span className="font-mono text-[11px] text-[#9BA8BC]">
                        {t.terminalTitle}
                      </span>
                      <span className="font-mono text-[11px] text-[#6E7D94]">
                        {rail} · {crashPoint}
                      </span>
                    </div>
                    <div className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed">
                      {crashLogLines.length === 0 ? (
                        <p className="text-[#6E7D94]">{t.idleCrashHint}</p>
                      ) : (
                        <div className="space-y-1">
                          {crashLogLines.map((line, i) => {
                            const lineClass = line.includes("[FATAL]")
                              ? "font-semibold text-red-400"
                              : line.includes("0 sats lost")
                                ? "font-semibold text-emerald-300"
                                : line.includes("[BOOT]") ||
                                    line.includes("[05]")
                                  ? "text-[#F9BA56]"
                                  : "text-[#CBD5E1]";
                            return (
                              <div
                                key={i}
                                className={`whitespace-pre ${lineClass}`}
                              >
                                {line}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ledger.json Diff */}
                  <div className="min-w-0 overflow-hidden rounded-md border border-[#2B374A] bg-[#0A0E14]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] bg-[#111822] px-3.5 py-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#9BA8BC]">
                        <FileCode2 className="h-3.5 w-3.5 text-[#F7931A]" />
                        <span>{t.ledgerTitle}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#6E7D94]">
                        SETTLING -&gt; NUT-09 -&gt; PAID
                      </span>
                    </div>
                    <div className="grid grid-cols-1 divide-y divide-[#2B374A] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                      <div className="min-w-0 p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold text-red-300">
                          <span>{t.ledgerBefore}</span>
                        </div>
                        <div className="overflow-x-auto">
                          <pre className="font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
                            <code>{currentScenario.ledgerCrashedJson}</code>
                          </pre>
                        </div>
                      </div>
                      <div className="min-w-0 p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-300">
                          <ArrowRight className="h-3 w-3" />
                          <span>{t.ledgerAfter}</span>
                        </div>
                        <div className="overflow-x-auto">
                          <pre className="font-mono text-[11px] leading-relaxed text-emerald-200/90">
                            <code>{currentScenario.ledgerRecoveredJson}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact 6-Row decideSettle() Truth Table */}
                <div className="min-w-0 overflow-hidden rounded-md border border-[#2B374A] bg-[#0F141C]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] bg-[#111822] px-3.5 py-2.5">
                    <span className="font-mono text-xs font-semibold text-[#F0F4F8]">
                      {t.truthTableTitle}
                    </span>
                    <a
                      href={SATS4TOKENS_URLS.ledgerSource}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#F9BA56] transition-colors duration-200 hover:text-[#F7931A]"
                    >
                      <span>{t.truthTableSource}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#2B374A] bg-[#0A0E14] font-mono text-[10px] uppercase tracking-wider text-[#6E7D94]">
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">{t.colFacts}</th>
                          <th className="px-3 py-2">{t.colAction}</th>
                          <th className="px-3 py-2">{t.colOutcome}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2B374A]/70">
                        {DECIDE_SETTLE_ROWS.map((row) => {
                          const isMatched =
                            crashPhase === "recovered" &&
                            row.row === currentScenario.matchedTruthRow;

                          const actionClass =
                            row.action === "finish"
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                              : row.action === "retry"
                                ? "border-[#F7931A]/40 bg-[#F7931A]/15 text-[#F9BA56]"
                                : row.action === "wait"
                                  ? "border-[#2B374A] bg-[#161D29] text-[#CBD5E1]"
                                  : "border-red-500/40 bg-red-500/15 text-red-300";

                          return (
                            <tr
                              key={row.row}
                              className={`transition-colors duration-200 ${
                                isMatched
                                  ? "bg-emerald-500/10"
                                  : "hover:bg-[#161D29]/60"
                              }`}
                            >
                              <td className="px-3 py-2 font-mono text-[11px] tabular-nums text-[#6E7D94]">
                                {row.row}
                              </td>
                              <td className="px-3 py-2 text-[#E6EDF3]">
                                {row.facts[lang]}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${actionClass}`}
                                >
                                  {row.action}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[#9BA8BC]">
                                {row.outcome[lang]}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Side-by-Side Verifiable Proof & Honest Boundaries (ALWAYS visible) */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#2B374A] pt-6 lg:grid-cols-2">
              {/* Verifiable Proof Card */}
              <div className="min-w-0 rounded-md border border-[#2B374A] bg-[#111822] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A]/80 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-semibold text-[#F0F4F8]">
                      {t.evidenceTitle}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] tracking-wider text-emerald-300">
                    {t.evidenceBadge}
                  </span>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {VERIFIABLE_EVIDENCE.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#CBD5E1]"
                    >
                      <span className="mt-0.5 shrink-0 rounded border border-[#2B374A] bg-[#0F141C] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#F9BA56]">
                        {item.tag}
                      </span>
                      <span className="min-w-0">{item.text[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Honest Boundaries (Trust Ledger) Card */}
              <div className="min-w-0 rounded-md border border-[#F9BA56]/35 bg-[#111822] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A]/80 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#F9BA56]" />
                    <h3 className="text-sm font-semibold text-[#F0F4F8]">
                      {t.boundariesTitle}
                    </h3>
                  </div>
                  <span className="rounded border border-[#F9BA56]/40 bg-[#F9BA56]/10 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-[#F9BA56]">
                    {t.boundariesBadge}
                  </span>
                </div>
                <ol className="mt-3 space-y-3">
                  {HONEST_BOUNDARIES.map((item) => (
                    <li
                      key={item.id}
                      className="rounded border border-[#2B374A]/80 bg-[#0F141C] p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold tabular-nums text-[#F9BA56]">
                          {item.index}
                        </span>
                        <span className="text-xs font-semibold text-[#F0F4F8]">
                          {item.title[lang]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#9BA8BC]">
                        {item.detail[lang]}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Sats4TokensWorkbench;
