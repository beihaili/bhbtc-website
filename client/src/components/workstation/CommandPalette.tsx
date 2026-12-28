import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useWorkstation } from "@/contexts/WorkstationContext";
import {
  AGENT_EXTERNAL_LINKS,
  ARCHIVE_HOT_QUERIES,
} from "@/data/workstationConfig";
import {
  Activity,
  AlertTriangle,
  Archive,
  BookOpen,
  Bot,
  Copy,
  ExternalLink,
  FileCode2,
  GraduationCap,
  Languages,
  Layers,
  ShieldCheck,
  Swords,
  Terminal,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export function CommandPalette() {
  const {
    lang,
    toggleLang,
    mode,
    setMode,
    paletteOpen,
    setPaletteOpen,
    jumpToSection,
  } = useWorkstation();
  const [, setLocation] = useLocation();

  const closeAndRun = (fn: () => void) => {
    setPaletteOpen(false);
    fn();
  };

  const jumpToArchiveId = (postId: string) => {
    const targetHash = `#archive?id=${encodeURIComponent(postId)}`;
    const navigateNow = () => {
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      } else {
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }
      const el = document.getElementById("archive");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    if (mode !== "human") {
      setMode("human");
      window.setTimeout(navigateNow, 60);
    } else {
      navigateNow();
    }
  };

  const copyCurlLlms = async () => {
    const cmd = "curl -fsSL https://bhbtc.xyz/llms.txt";
    try {
      await navigator.clipboard.writeText(cmd);
      toast.success(
        lang === "zh"
          ? "已复制 curl https://bhbtc.xyz/llms.txt"
          : "Copied curl https://bhbtc.xyz/llms.txt"
      );
    } catch {
      toast.error(lang === "zh" ? "复制失败，请手动复制" : "Copy failed");
    }
  };

  const openExternal = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <CommandDialog
      open={paletteOpen}
      onOpenChange={setPaletteOpen}
      title={lang === "zh" ? "工作站命令面板" : "Workstation Command Palette"}
      description={
        lang === "zh"
          ? "快速切换模式、语言、跳转模块或检索 2008–2010 中本聪原档"
          : "Switch mode or language, jump to sections, or search the 2008–2010 Satoshi archive"
      }
      className="border border-[#2B374A] bg-[#161D29] text-[#E6EDF3] sm:max-w-xl"
    >
      <CommandInput
        placeholder={
          lang === "zh"
            ? "搜索模块、法医/战情室、原档关键词 (quantum / lost / 184B) 或命令..."
            : "Search modules, Forensics/War Room, archive queries (quantum / lost / CVE), or actions..."
        }
        className="text-[#E6EDF3] placeholder:text-[#64748B]"
      />
      <CommandList className="max-h-[400px] bg-[#161D29]">
        <CommandEmpty className="py-8 text-center text-xs text-[#94A3B8]">
          {lang === "zh" ? "没有匹配的命令或入口。" : "No matching command found."}
        </CommandEmpty>

        {/* Mode & Language */}
        <CommandGroup
          heading={lang === "zh" ? "模式与语言" : "Mode & Language"}
        >
          <CommandItem
            value="switch agent mode llms txt machine readable"
            onSelect={() =>
              closeAndRun(() =>
                setMode(mode === "agent" ? "human" : "agent")
              )
            }
          >
            {mode === "agent" ? (
              <User className="h-4 w-4 text-[#F7931A]" />
            ) : (
              <Bot className="h-4 w-4 text-[#F7931A]" />
            )}
            <span>
              {mode === "agent"
                ? lang === "zh"
                  ? "切换回 Human 工作站视图"
                  : "Switch to Human Workstation View"
                : lang === "zh"
                  ? "切换到 Agent 模式 (llms.txt / profile.json)"
                  : "Switch to Agent Mode (llms.txt / profile.json)"}
            </span>
            <CommandShortcut>
              {mode === "agent" ? "Human" : "Agent"}
            </CommandShortcut>
          </CommandItem>

          <CommandItem
            value="toggle language zh en chinese english 中文 英文"
            onSelect={() => closeAndRun(toggleLang)}
          >
            <Languages className="h-4 w-4 text-[#F9BA56]" />
            <span>
              {lang === "zh"
                ? "切换界面语言为 English"
                : "Switch Interface Language to 中文"}
            </span>
            <CommandShortcut>{lang === "zh" ? "EN" : "中文"}</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="bg-[#2B374A]" />

        {/* Jump to Sections */}
        <CommandGroup
          heading={lang === "zh" ? "跳转工作站模块" : "Jump to Sections"}
        >
          <CommandItem
            value="sats4tokens http 402 cashu kill -9 crash recovery decideSettle"
            onSelect={() => closeAndRun(() => jumpToSection("sats4tokens"))}
          >
            <Terminal className="h-4 w-4 text-[#F7931A]" />
            <span>
              {lang === "zh"
                ? "sats4tokens · HTTP 402 与 crash-demo 崩溃恢复"
                : "sats4tokens · HTTP 402 & crash-demo Recovery"}
            </span>
            <CommandShortcut>#sats4tokens</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="satoshi archive 2008 2010 bitcointalk emails card studio"
            onSelect={() => closeAndRun(() => jumpToSection("archive"))}
          >
            <Archive className="h-4 w-4 text-[#F9BA56]" />
            <span>
              {lang === "zh"
                ? "2008–2010 中本聪原档检索与多格式制卡台"
                : "2008–2010 Satoshi Archive & Card Studio"}
            </span>
            <CommandShortcut>#archive</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="satoshi topic atlas 582 heatmap consensus scaling privacy monetary scripting governance"
            onSelect={() => closeAndRun(() => jumpToSection("atlas"))}
          >
            <Layers className="h-4 w-4 text-[#38BDF8]" />
            <span>
              {lang === "zh"
                ? "中本聪 582 原档语义主题图谱与热力图"
                : "Satoshi 582-Archive Semantic Topic Atlas"}
            </span>
            <CommandShortcut>#atlas</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="bitcoin myth buster scorecard misconceptions quiz energy anonymous quantum spv"
            onSelect={() => closeAndRun(() => jumpToSection("myths"))}
          >
            <ShieldCheck className="h-4 w-4 text-[#34D399]" />
            <span>
              {lang === "zh"
                ? "比特币常见误区原档辟谣计分卡（12 题）"
                : "Bitcoin Myth-Buster Scorecard (12 Verbatim Myths)"}
            </span>
            <CommandShortcut>#myths</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="satoshi forensics lab 09:08 utc wikileaks breach timezone stylometry double space 95.1"
            onSelect={() => closeAndRun(() => jumpToSection("forensics"))}
          >
            <Activity className="h-4 w-4 text-[#F7931A]" />
            <span>
              {lang === "zh"
                ? "中本聪法医实验室 · 09:08 UTC 破例与 95.1% 双空格文体"
                : "Satoshi Forensics Lab · 09:08 UTC Breach & Stylometry"}
            </span>
            <CommandShortcut>#forensics</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="overflow war room 184b btc cve-2010-5139 block 74638 svn 132 int64"
            onSelect={() => closeAndRun(() => jumpToSection("warroom"))}
          >
            <AlertTriangle className="h-4 w-4 text-[#F9BA56]" />
            <span>
              {lang === "zh"
                ? "184B BTC 溢出战情室 · CVE-2010-5139 (2h 36m 回放)"
                : "184B BTC Overflow War Room · CVE-2010-5139"}
            </span>
            <CommandShortcut>#warroom</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="stories about bitcoin chronicle 1976 2025 timeline 39 chapters"
            onSelect={() => closeAndRun(() => jumpToSection("chronicle"))}
          >
            <BookOpen className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh"
                ? "《比特币那些事儿》1976–2025 交互编年史"
                : "Stories about Bitcoin · 1976–2025 Chronicle"}
            </span>
            <CommandShortcut>#chronicle</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="get started with web3 bitcoin study quests mcp signet"
            onSelect={() => closeAndRun(() => jumpToSection("education"))}
          >
            <GraduationCap className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh"
                ? "Get Started with Web3 · 6 工具 MCP 与 Signet 任务轨"
                : "Get Started with Web3 · 6-Tool MCP & Signet Quests"}
            </span>
            <CommandShortcut>#education</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="verify dont trust boss challenge full node podcast ledger"
            onSelect={() => closeAndRun(() => jumpToSection("verify"))}
          >
            <ShieldCheck className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh"
                ? "Verify, Don't Trust · 工作量证明台账"
                : "Verify, Don't Trust · Proof-of-Work Ledger"}
            </span>
            <CommandShortcut>#verify</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="bg-[#2B374A]" />

        {/* Landmark Posts & Archive Hot Queries */}
        <CommandGroup
          heading={
            lang === "zh"
              ? "原档经典交锋与高频检索"
              : "Landmark Duels & Archive Queries"
          }
        >
          <CommandItem
            value="dan larimer bytemaster duel topic532-msg6306 dont have time to try to convince you"
            onSelect={() =>
              closeAndRun(() => jumpToArchiveId("topic532-msg6306"))
            }
          >
            <Swords className="h-4 w-4 text-[#F7931A]" />
            <div className="flex flex-col">
              <span>
                {lang === "zh"
                  ? "经典交锋：Dan Larimer vs 中本聪"
                  : "Classic Duel: Dan Larimer vs Satoshi"}
              </span>
              <span className="text-[11px] text-[#8B9BB4]">
                &quot;If you don&apos;t believe me or don&apos;t get it, I don&apos;t have time...&quot;
              </span>
            </div>
            <CommandShortcut className="font-mono">
              topic532-msg6306
            </CommandShortcut>
          </CommandItem>

          <CommandItem
            value="wikileaks 09:08 utc sleep breach rhorning topic1735-msg26999"
            onSelect={() =>
              closeAndRun(() => jumpToArchiveId("topic1735-msg26999"))
            }
          >
            <Activity className="h-4 w-4 text-[#F9BA56]" />
            <div className="flex flex-col">
              <span>
                {lang === "zh"
                  ? "09:08 UTC 睡眠窗口破例：WikiLeaks 原帖"
                  : "09:08 UTC Sleep Breach: WikiLeaks Thread"}
              </span>
              <span className="text-[11px] text-[#8B9BB4]">
                &quot;No, don&apos;t &apos;bring it on&apos;.&quot; (2010-12-05)
              </span>
            </div>
            <CommandShortcut className="font-mono">
              topic1735-msg26999
            </CommandShortcut>
          </CommandItem>

          {ARCHIVE_HOT_QUERIES.map(item => (
            <CommandItem
              key={item.query}
              value={`archive query ${item.query} ${item.label.zh} ${item.label.en}`}
              onSelect={() =>
                closeAndRun(() => jumpToSection("archive", item.query))
              }
            >
              <Archive className="h-4 w-4 text-[#F9BA56]" />
              <div className="flex flex-col">
                <span>{item.label[lang]}</span>
                <span className="text-[11px] text-[#8B9BB4]">
                  {item.description[lang]}
                </span>
              </div>
              <CommandShortcut className="font-mono">
                ?q={item.query}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator className="bg-[#2B374A]" />

        {/* Agent & External */}
        <CommandGroup
          heading={lang === "zh" ? "Agent 接口与外部入口" : "Agent & External"}
        >
          <CommandItem
            value="copy curl llms.txt https://bhbtc.xyz/llms.txt"
            onSelect={() => closeAndRun(() => void copyCurlLlms())}
          >
            <Copy className="h-4 w-4 text-[#F7931A]" />
            <span>
              {lang === "zh"
                ? "复制 curl https://bhbtc.xyz/llms.txt"
                : "Copy curl https://bhbtc.xyz/llms.txt"}
            </span>
            <CommandShortcut>curl</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="open raw llms.txt"
            onSelect={() => closeAndRun(() => openExternal("/llms.txt"))}
          >
            <FileCode2 className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh" ? "打开原始 /llms.txt" : "Open raw /llms.txt"}
            </span>
            <CommandShortcut>/llms.txt</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="open raw ai profile json"
            onSelect={() => closeAndRun(() => openExternal("/ai/profile.json"))}
          >
            <FileCode2 className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh"
                ? "打开原始 /ai/profile.json"
                : "Open raw /ai/profile.json"}
            </span>
            <CommandShortcut>.json</CommandShortcut>
          </CommandItem>

          <CommandItem
            value="research writing notes blog articles"
            onSelect={() => closeAndRun(() => setLocation("/writing"))}
          >
            <BookOpen className="h-4 w-4 text-[#94A3B8]" />
            <span>
              {lang === "zh"
                ? "进入研究写作 (/writing)"
                : "Open Research Notes (/writing)"}
            </span>
            <CommandShortcut>/writing</CommandShortcut>
          </CommandItem>

          {AGENT_EXTERNAL_LINKS.map(link => (
            <CommandItem
              key={link.id}
              value={`${link.label.zh} ${link.label.en} ${link.url}`}
              onSelect={() => closeAndRun(() => openExternal(link.url))}
            >
              <ExternalLink className="h-4 w-4 text-[#94A3B8]" />
              <span>{link.label[lang]}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export default CommandPalette;
