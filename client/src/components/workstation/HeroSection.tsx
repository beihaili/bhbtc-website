import { useWorkstation } from "@/contexts/WorkstationContext";
import { HERO_COPY, HERO_METRICS } from "@/data/workstationConfig";
import { Archive, ArrowDownRight, Bot, Terminal } from "lucide-react";

export function HeroSection() {
  const { lang, setMode, jumpToSection } = useWorkstation();
  const copy = HERO_COPY[lang];

  return (
    <section
      id="top"
      className="workstation-dot-grid relative border-b border-[#2B374A]"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="max-w-4xl">
          {/* Credibility Eyebrow */}
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-md border border-[#2B374A] bg-[#161D29] px-3 py-1.5 font-mono text-[11px] text-[#CBD5E1] sm:text-xs">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#F7931A]" />
            <span className="break-words">{copy.eyebrow}</span>
          </div>

          {/* Main Heading */}
          <h1 className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[3.25rem]">
            <span className="block">{copy.titleLine1}</span>
            <span className="mt-1 block text-[#F7931A]">{copy.titleLine2}</span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[#94A3B8] sm:text-base sm:leading-7">
            {copy.subtitle}
          </p>

          {/* Primary CTAs */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => jumpToSection("sats4tokens")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#F7931A] px-5 text-sm font-semibold text-[#0F141C] transition-colors duration-150 hover:bg-[#F9BA56]"
            >
              <Terminal className="h-4 w-4 shrink-0" />
              <span>{copy.ctaPrimary}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToSection("archive")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#2B374A] bg-[#161D29] px-5 text-sm font-medium text-[#E6EDF3] transition-colors duration-150 hover:border-[#F7931A]/50 hover:bg-[#1C2535]"
            >
              <Archive className="h-4 w-4 shrink-0 text-[#F9BA56]" />
              <span>{copy.ctaSecondary}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode("agent")}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-transparent px-3 text-xs font-mono text-[#94A3B8] transition-colors duration-150 hover:border-[#2B374A] hover:bg-[#161D29] hover:text-[#F9BA56]"
            >
              <Bot className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.agentHint}</span>
            </button>
          </div>
        </div>

        {/* 4 Compact Verified Metric Tiles */}
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HERO_METRICS.map(tile => (
            <button
              key={tile.value}
              type="button"
              onClick={() => jumpToSection(tile.targetSection)}
              className="group rounded-lg border border-[#2B374A] bg-[#161D29] p-4 text-left transition-colors duration-200 hover:border-[#F7931A]/50 hover:bg-[#1A2332]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="tabular-nums font-mono text-xl font-bold tracking-tight text-[#F8FAFC] group-hover:text-[#F9BA56] sm:text-2xl">
                  {tile.value}
                </span>
                <ArrowDownRight className="mt-1 h-4 w-4 shrink-0 text-[#64748B] transition-colors duration-150 group-hover:text-[#F7931A]" />
              </div>
              <div className="mt-2 text-xs font-semibold text-[#CBD5E1]">
                {tile.label[lang]}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#7D8DA6]">
                {tile.sub[lang]}
              </div>
            </button>
          ))}
        </div>

        {/* Bottom Restrained Policy Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B374A]/70 pt-4 font-mono text-[11px] text-[#7D8DA6]">
          <span>{copy.policyNote}</span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#F9BA56]"
            >
              /llms.txt
            </a>
            <a
              href="/ai/profile.json"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#F9BA56]"
            >
              /ai/profile.json
            </a>
            <a
              href="/data/satoshi-archive.json"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#F9BA56]"
            >
              /data/satoshi-archive.json
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
