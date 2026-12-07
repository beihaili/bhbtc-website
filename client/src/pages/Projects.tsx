import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { profile, projectLinks, socialLinks } from "@/site/profile";
import {
  ArrowRight,
  BookOpen,
  Code2,
  ExternalLink,
  Github,
  Layers,
  Terminal,
  Users,
} from "lucide-react";

const projects = [
  {
    title: "sats4tokens",
    subtitle: "HTTP 402 + Cashu NUT-24 / L402 LLM Gateway",
    type: "Wave 1 · MIT",
    icon: Terminal,
    problem:
      "AI Agent 与开发者按次调用大模型时，往往受限于信用卡订阅、KYC 与预充值账号。",
    value:
      "用 HTTP 402 与 Cashu NUT-24 / L402 实现按次聪计费，内置 WAL + NUT-13/NUT-09 崩溃恢复（0 sats lost / 0 double-pay）与 Ed25519 签名回执。2026-10-02 诞生于 bitcoin++ Berlin 2026（首笔主网调用 1,161 sats），2026-10-06 获 @CashuBTC 转发并收录至 awesome-cashu。",
    audience: "AI Agent 开发者、Claude Code 用户、Cashu / Lightning 协议工程团队",
    artifacts: [
      "135+ 单测 + 15 testnut E2E",
      "WAL + NUT-13 / NUT-09 恢复",
      "Ed25519 回执",
      "兼容 new-api / LiteLLM",
    ],
    tech: ["TypeScript", "HTTP 402", "Cashu NUT-24", "L402", "Ed25519"],
    links: {
      demo: projectLinks.sats4tokens.mainnet,
      demoLabel: "打开主网",
      github: projectLinks.sats4tokens.github,
    },
  },
  {
    title: "比特币那些事儿",
    subtitle: "Stories about Bitcoin",
    type: "Wave 2 · CC BY-SA 4.0 / MIT",
    icon: BookOpen,
    problem:
      "比特币历史常被拆成零散片段，新人很难从 1976 年哈耶克一路读到 2025 年完整脉络。",
    value:
      "覆盖 1976–2025 九个历史时期、39 章、约 27 万汉字，提供 v3.0 中英双语 PDF & EPUB 及社区短篇集「The Garden」，零付费墙、免注册阅读。",
    audience: "比特币新人、中文读者、历史研究者、长期持有者",
    artifacts: [
      "39 个章节 / 9 个时期",
      "约 27 万汉字",
      "v3.0 双语 PDF & EPUB",
      "社区短篇集 The Garden",
    ],
    tech: ["HonKit", "Markdown", "GitHub Pages", "Bilingual PDF/EPUB"],
    links: {
      demo: projectLinks.storiesAboutBitcoin.zh,
      demoLabel: "阅读中文版",
      secondaryDemo: projectLinks.storiesAboutBitcoin.en,
      secondaryLabel: "English Edition",
      github: projectLinks.storiesAboutBitcoin.github,
    },
  },
  {
    title: "Get Started with Web3 + Bitcoin Study Quests",
    subtitle: "AI-Native Open Knowledge Layer & 14-Day Signet Track",
    type: "Wave 3 · MIT / CC BY 4.0",
    icon: Code2,
    problem:
      "入门教程分散、缺少可供 Agent 直接检索的结构化接口，且新手实践常伴随主网资金风险。",
    value:
      "累计 585+ GitHub Stars，提供 11 模块、62 讲课程、63 术语与 124 条双语 AI 索引，内置 llms.txt、ai/manifest.json、ai/content-index.json 与 6 工具本地只读 MCP Server，配套 14 天 Signet / Testnet 零主网风险任务轨。",
    audience: "协议学习者、AI Agent 工具链开发者、开源社区维护者",
    artifacts: [
      "585+ GitHub Stars",
      "11 模块 / 62 讲 / 63 术语",
      "6 工具本地只读 MCP Server",
      "14 天 Signet / Testnet 任务轨",
    ],
    tech: ["React", "MCP Server", "llms.txt", "Bitcoin Signet"],
    links: {
      demo: projectLinks.getStartedWithWeb3.demo,
      demoLabel: "打开学习站",
      secondaryDemo: projectLinks.bitcoinStudyQuests.github,
      secondaryLabel: "14 天 Signet 任务",
      github: projectLinks.getStartedWithWeb3.github,
    },
  },
];

const principles = [
  "先定义问题，再选技术形式",
  "默认开源，保留可复现结构与测试",
  "既面向人阅读，也向 Agent 提供机器可读接口",
  "如实标注能力边界与托管风险",
];

export default function Projects() {
  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1 overflow-hidden">
        <section className="workstation-dot-grid relative overflow-hidden pt-28 pb-14 md:pt-32 md:pb-20 border-b border-border">
          <div className="container relative z-10">
            <div className="editorial-shell">
              <div className="max-w-4xl">
                <div className="editorial-eyebrow">
                  <Layers className="h-4 w-4" />
                  GitHub @{profile.githubUsername}
                </div>
                <h1 className="text-3xl font-bold leading-tight md:text-5xl">
                  开源协议、通史与 AI 可读知识层
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">
                  {`GitHub 账号 ${profile.githubUsername}（@${profile.handle}）维护的核心开源项目。所有项目公开源码、测试与文档，不设付费墙，不接广告。`}
                </p>
                <Button className="mt-7 rounded-md" asChild>
                  <a
                    href={socialLinks.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    打开 GitHub 主页
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <div className="container">
            <div className="editorial-shell space-y-6">
              {projects.map(project => {
                const Icon = project.icon;
                return (
                  <article
                    key={project.title}
                    className="editorial-panel overflow-hidden rounded-lg p-6 md:p-8"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                      <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-primary">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="font-mono text-xs font-semibold text-primary">
                            {project.type}
                          </div>
                          <h2 className="mt-1 text-2xl font-bold md:text-3xl">
                            {project.title}
                          </h2>
                          <p className="mt-1 font-mono text-xs text-muted-foreground">
                            {project.subtitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-5 md:grid-cols-3">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          解决的问题
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-foreground/90">
                          {project.problem}
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          可验证交付与事实
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-foreground/90">
                          {project.value}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-border bg-background/60 p-4">
                        <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          关键交付物
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {project.artifacts.map(item => (
                            <Badge
                              key={item}
                              variant="secondary"
                              className="rounded-md font-mono text-xs"
                            >
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border bg-background/60 p-4">
                        <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          技术栈与协议
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {project.tech.map(item => (
                            <Badge
                              key={item}
                              variant="outline"
                              className="rounded-md font-mono text-xs"
                            >
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <Button className="rounded-md" asChild>
                        <a
                          href={project.links.demo}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {project.links.demoLabel}
                          <ExternalLink className="ml-2 h-4 w-4" />
                        </a>
                      </Button>
                      {"secondaryDemo" in project.links &&
                        project.links.secondaryDemo && (
                          <Button variant="outline" className="rounded-md" asChild>
                            <a
                              href={project.links.secondaryDemo}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {project.links.secondaryLabel}
                              <ExternalLink className="ml-2 h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                      <Button variant="outline" className="rounded-md" asChild>
                        <a
                          href={project.links.github}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Github className="mr-2 h-4 w-4" />
                          查看源码
                        </a>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card/30 py-14">
          <div className="container">
            <div className="editorial-shell grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <div className="editorial-eyebrow">
                  <Users className="h-4 w-4" />
                  Engineering Principles
                </div>
                <h2 className="text-2xl font-bold md:text-4xl">
                  可运行、可检索、可长期维护
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {principles.map(principle => (
                  <div
                    key={principle}
                    className="editorial-card rounded-lg px-5 py-4 text-sm font-semibold"
                  >
                    {principle}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
