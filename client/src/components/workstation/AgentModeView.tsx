import { useWorkstation } from "@/contexts/WorkstationContext";
import {
  HTTP_402_SKELETON,
  MCP_ENDPOINTS_SNIPPET,
} from "@/data/workstationConfig";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  FileText,
  Terminal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type AgentTab = "llms" | "profile" | "protocol";

export function AgentModeView() {
  const { lang, setMode } = useWorkstation();
  const [activeTab, setActiveTab] = useState<AgentTab>("llms");
  const [llmsText, setLlmsText] = useState<string>("");
  const [profileJsonText, setProfileJsonText] = useState<string>("");
  const [llmsStatus, setLlmsStatus] = useState<number | null>(null);
  const [profileStatus, setProfileStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSpecs() {
      setLoading(true);
      try {
        const [llmsRes, profileRes] = await Promise.all([
          fetch("/llms.txt"),
          fetch("/ai/profile.json"),
        ]);
        if (cancelled) return;
        setLlmsStatus(llmsRes.status);
        setProfileStatus(profileRes.status);

        const [llmsBody, profileBody] = await Promise.all([
          llmsRes.ok ? llmsRes.text() : Promise.resolve(""),
          profileRes.ok ? profileRes.text() : Promise.resolve(""),
        ]);
        if (cancelled) return;
        setLlmsText(llmsBody);
        try {
          const parsed = JSON.parse(profileBody);
          setProfileJsonText(JSON.stringify(parsed, null, 2));
        } catch {
          setProfileJsonText(profileBody);
        }
      } catch {
        if (!cancelled) {
          setLlmsStatus(0);
          setProfileStatus(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadSpecs();
    return () => {
      cancelled = true;
    };
  }, []);

  const copyText = async (key: string, text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(successMsg);
      window.setTimeout(() => {
        setCopiedKey(prev => (prev === key ? null : prev));
      }, 1800);
    } catch {
      toast.error(lang === "zh" ? "复制失败" : "Copy failed");
    }
  };

  return (
    <section
      aria-label="Agent Spec View"
      className="workstation-dot-grid min-h-[calc(100vh-3.5rem)] py-8 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        {/* Spec Header Card */}
        <div className="rounded-lg border border-[#2B374A] bg-[#161D29] p-4 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="inline-flex flex-wrap items-center gap-2 font-mono text-xs text-[#F9BA56]">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                <span>AGENT SPEC MODE</span>
                <span className="text-[#475569]">|</span>
                <span className="tabular-nums text-[#94A3B8]">
                  /llms.txt {llmsStatus === 200 ? "200 OK" : "..."}
                </span>
                <span className="text-[#475569]">·</span>
                <span className="tabular-nums text-[#94A3B8]">
                  /ai/profile.json {profileStatus === 200 ? "200 OK" : "..."}
                </span>
              </div>
              <h1 className="mt-2 text-xl font-bold tracking-tight text-[#E6EDF3] sm:text-2xl">
                {lang === "zh"
                  ? "机器可读索引 · Claude Code / Codex / OpenClaw 直读视图"
                  : "Machine-Readable Index · Claude Code / Codex / OpenClaw Spec View"}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                {lang === "zh"
                  ? "当前页面直接拉取站点静态托管的 /llms.txt 与 /ai/profile.json，便于 Agent 零幻觉读取协议接口、中本聪原档 JSON 端点与工作量证明台账。"
                  : "Live view of static /llms.txt and /ai/profile.json served directly by bhbtc.xyz for zero-hallucination retrieval of HTTP 402 specs, Satoshi archive JSON, and proof-of-work records."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMode("human")}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[#2B374A] bg-[#0F141C] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {lang === "zh" ? "返回 Human 交互工作站" : "Back to Human View"}
              </span>
            </button>
          </div>

          {/* One-click Copy Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#2B374A] pt-4">
            <button
              type="button"
              onClick={() =>
                void copyText(
                  "markdown",
                  llmsText,
                  lang === "zh"
                    ? "已复制完整 llms.txt Markdown"
                    : "Copied full llms.txt Markdown"
                )
              }
              disabled={!llmsText}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#F7931A] px-3.5 py-2 text-xs font-semibold text-[#0F141C] transition-colors duration-150 hover:bg-[#F9BA56] disabled:opacity-50"
            >
              {copiedKey === "markdown" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>Copy as Markdown for LLM</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void copyText(
                  "curl",
                  "curl -fsSL https://bhbtc.xyz/llms.txt",
                  lang === "zh"
                    ? "已复制 curl 命令"
                    : "Copied curl command"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#0F141C] px-3.5 py-2 font-mono text-xs text-[#CBD5E1] transition-colors duration-150 hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
            >
              {copiedKey === "curl" ? (
                <Check className="h-3.5 w-3.5 text-[#22C55E]" />
              ) : (
                <Terminal className="h-3.5 w-3.5 text-[#F7931A]" />
              )}
              <span>Copy curl https://bhbtc.xyz/llms.txt</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[#2B374A] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8] transition-colors hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
              >
                /llms.txt
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/ai/profile.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[#2B374A] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8] transition-colors hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
              >
                /ai/profile.json
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/data/satoshi-archive.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[#2B374A] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8] transition-colors hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
              >
                /data/satoshi-archive.json
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Spec Tabs */}
        <div className="mt-5 overflow-hidden rounded-lg border border-[#2B374A] bg-[#111722]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] bg-[#161D29] px-3 py-2 sm:px-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("llms")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                  activeTab === "llms"
                    ? "bg-[#F7931A]/15 text-[#F9BA56] ring-1 ring-[#F7931A]/40"
                    : "text-[#94A3B8] hover:text-[#E6EDF3]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>llms.txt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                  activeTab === "profile"
                    ? "bg-[#F7931A]/15 text-[#F9BA56] ring-1 ring-[#F7931A]/40"
                    : "text-[#94A3B8] hover:text-[#E6EDF3]"
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>ai/profile.json</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("protocol")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                  activeTab === "protocol"
                    ? "bg-[#F7931A]/15 text-[#F9BA56] ring-1 ring-[#F7931A]/40"
                    : "text-[#94A3B8] hover:text-[#E6EDF3]"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>HTTP 402 &amp; MCP</span>
              </button>
            </div>

            <span className="font-mono text-[11px] text-[#64748B]">
              {activeTab === "llms"
                ? "text/plain; charset=utf-8"
                : activeTab === "profile"
                  ? "application/json; charset=utf-8"
                  : "sats4tokens + MCP endpoints"}
            </span>
          </div>

          <div className="p-4 sm:p-6">
            {loading && activeTab !== "protocol" ? (
              <div className="py-12 text-center font-mono text-xs text-[#94A3B8]">
                {lang === "zh" ? "正在读取静态接口..." : "Fetching static manifest..."}
              </div>
            ) : activeTab === "llms" ? (
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
                {llmsText}
              </pre>
            ) : activeTab === "profile" ? (
              <pre className="max-w-full overflow-x-auto whitespace-pre font-mono text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
                {profileJsonText}
              </pre>
            ) : (
              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F9BA56]">
                      sats4tokens · HTTP 402 Request Skeleton
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          "http402",
                          HTTP_402_SKELETON,
                          lang === "zh"
                            ? "已复制 HTTP 402 请求骨架"
                            : "Copied HTTP 402 request skeleton"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#2B374A] px-2 py-1 font-mono text-[11px] text-[#94A3B8] hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
                    >
                      {copiedKey === "http402" ? (
                        <Check className="h-3 w-3 text-[#22C55E]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>Copy</span>
                    </button>
                  </div>
                  <pre className="max-w-full overflow-x-auto rounded-md border border-[#2B374A] bg-[#0F141C] p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]">
                    {HTTP_402_SKELETON}
                  </pre>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F9BA56]">
                      Static AI Endpoints &amp; 6-Tool Read-Only MCP Server
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          "mcp",
                          MCP_ENDPOINTS_SNIPPET,
                          lang === "zh"
                            ? "已复制 MCP 与数据端点列表"
                            : "Copied MCP & data endpoints"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#2B374A] px-2 py-1 font-mono text-[11px] text-[#94A3B8] hover:border-[#F7931A]/50 hover:text-[#E6EDF3]"
                    >
                      {copiedKey === "mcp" ? (
                        <Check className="h-3 w-3 text-[#22C55E]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>Copy</span>
                    </button>
                  </div>
                  <pre className="max-w-full overflow-x-auto rounded-md border border-[#2B374A] bg-[#0F141C] p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]">
                    {MCP_ENDPOINTS_SNIPPET}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AgentModeView;
