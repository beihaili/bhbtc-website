import { Github, Mail } from "lucide-react";
import { Link } from "wouter";
import { primaryNavigation } from "@/site/routes";
import { profile, projectLinks, socialLinks } from "@/site/profile";
import { XIcon } from "@/components/XIcon";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#2B374A] bg-[#0B0F16] text-[#E6EDF3]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr_1fr] md:items-start">
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded border border-[#F7931A]/40 bg-[#F7931A]/12 font-mono text-sm font-bold text-[#F7931A]">
                ₿
              </div>
              <div>
                <div className="font-mono text-sm font-bold text-[#F8FAFC]">
                  @{profile.handle} · {profile.name}
                </div>
                <div className="font-mono text-[11px] text-[#7D8DA6]">
                  {profile.githubBio}
                </div>
              </div>
            </div>
            <p className="max-w-sm text-xs leading-6 text-[#8B9BB4]">
              {profile.policyZh} · {profile.policyEn}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-[#7D8DA6]">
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

          <div>
            <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Site Routes
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {primaryNavigation.map(item => (
                <Link key={item.path} href={item.path}>
                  <span className="text-[#8B9BB4] transition-colors hover:text-[#F9BA56]">
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Open-Source Assets
            </div>
            <div className="grid gap-2 text-xs">
              <a
                href={projectLinks.sats4tokens.mainnet}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B9BB4] transition-colors hover:text-[#F9BA56]"
              >
                sats4tokens (HTTP 402 · Mainnet)
              </a>
              <a
                href={projectLinks.storiesAboutBitcoin.zh}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B9BB4] transition-colors hover:text-[#F9BA56]"
              >
                Stories about Bitcoin (39 Ch · ZH/EN)
              </a>
              <a
                href={projectLinks.getStartedWithWeb3.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B9BB4] transition-colors hover:text-[#F9BA56]"
              >
                Get Started with Web3 (585+ Stars · MCP)
              </a>
              <a
                href={projectLinks.bitcoinStudyQuests.github}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B9BB4] transition-colors hover:text-[#F9BA56]"
              >
                Bitcoin Study Quests (14d Signet Track)
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-[#2B374A]/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-mono text-xs text-[#64748B]">
            © {currentYear} {profile.name} (@{profile.handle}) · Verify, Don't
            Trust.
          </div>
          <div className="flex items-center gap-2.5">
            {[
              {
                href: socialLinks.github,
                label: "GitHub",
                icon: Github,
              },
              {
                href: socialLinks.x,
                label: "X",
                icon: XIcon,
              },
              {
                href: socialLinks.email,
                label: "Email",
                icon: Mail,
              },
            ].map(item => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={
                    item.href.startsWith("mailto:") ? undefined : "_blank"
                  }
                  rel={
                    item.href.startsWith("mailto:")
                      ? undefined
                      : "noopener noreferrer"
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2B374A] bg-[#161D29] text-[#94A3B8] transition-colors hover:border-[#F7931A]/50 hover:text-[#F7931A]"
                  aria-label={item.label}
                >
                  <Icon className="h-3.5 w-3.5" />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
