import { useWorkstation } from "@/contexts/WorkstationContext";
import { TOPBAR_SECTION_LINKS } from "@/data/workstationConfig";
import { Bot, Search, User } from "lucide-react";

export function TopBar() {
  const {
    lang,
    toggleLang,
    mode,
    setMode,
    setPaletteOpen,
    jumpToSection,
  } = useWorkstation();

  return (
    <header className="sticky top-0 z-50 border-b border-[#2B374A] bg-[#0F141C]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Left Identity */}
        <a
          href="#top"
          onClick={e => {
            e.preventDefault();
            if (mode !== "human") setMode("human");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex shrink-0 items-center gap-2 text-left transition-opacity duration-150 hover:opacity-90"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#F7931A]/40 bg-[#F7931A]/12 font-mono text-sm font-bold text-[#F7931A]">
            ₿
          </span>
          <span className="font-mono text-xs font-semibold tracking-tight text-[#E6EDF3] sm:text-sm">
            @bhbtc1337
            <span className="hidden text-[#7D8DA6] sm:inline">
              {" "}
              · bhbtc.xyz
            </span>
          </span>
        </a>

        {/* Center Section Navigation (Desktop) */}
        <nav
          aria-label="Workstation sections"
          className="hidden items-center gap-1 lg:flex"
        >
          {TOPBAR_SECTION_LINKS.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => jumpToSection(item.id)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-[#94A3B8] transition-colors duration-150 hover:bg-[#161D29] hover:text-[#E6EDF3]"
            >
              {item.label[lang]}
            </button>
          ))}
        </nav>

        {/* Right Controls: Human/Agent Switch + ⌘K + ZH/EN */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Human / Agent Segmented Toggle */}
          <div
            role="group"
            aria-label={
              lang === "zh" ? "切换人类与 Agent 视图" : "Switch Human and Agent view"
            }
            className="flex items-center rounded-md border border-[#2B374A] bg-[#161D29] p-0.5"
          >
            <button
              type="button"
              aria-pressed={mode === "human"}
              onClick={() => setMode("human")}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors duration-150 sm:px-2.5 sm:text-xs ${
                mode === "human"
                  ? "bg-[#243044] text-[#E6EDF3]"
                  : "text-[#8B9BB4] hover:text-[#E6EDF3]"
              }`}
            >
              <User className="h-3 w-3 shrink-0" />
              <span>Human</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === "agent"}
              onClick={() => setMode("agent")}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors duration-150 sm:px-2.5 sm:text-xs ${
                mode === "agent"
                  ? "bg-[#F7931A] text-[#0F141C] font-semibold"
                  : "text-[#8B9BB4] hover:text-[#E6EDF3]"
              }`}
            >
              <Bot className="h-3 w-3 shrink-0" />
              <span>Agent</span>
              <span className="hidden font-mono text-[10px] opacity-85 md:inline">
                (llms.txt)
              </span>
            </button>
          </div>

          {/* ⌘K Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label={
              lang === "zh" ? "打开命令面板 (⌘K)" : "Open Command Palette (⌘K)"
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2B374A] bg-[#161D29] px-2 text-xs text-[#94A3B8] transition-colors duration-150 hover:border-[#F7931A]/50 hover:text-[#E6EDF3] sm:px-2.5"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <kbd className="font-mono text-[11px] font-medium text-[#CBD5E1]">
              ⌘K
            </kbd>
          </button>

          {/* ZH / EN Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === "zh" ? "Switch to English" : "切换为中文"}
            className="inline-flex h-8 items-center justify-center rounded-md border border-[#2B374A] bg-[#161D29] px-2 font-mono text-[11px] font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-[#F7931A]/50 hover:text-[#F9BA56] sm:px-2.5 sm:text-xs"
          >
            <span className={lang === "zh" ? "text-[#F7931A]" : "text-[#64748B]"}>
              中
            </span>
            <span className="mx-0.5 text-[#475569]">/</span>
            <span className={lang === "en" ? "text-[#F7931A]" : "text-[#64748B]"}>
              EN
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopBar;
