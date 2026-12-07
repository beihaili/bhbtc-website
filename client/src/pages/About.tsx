import BTCDonation from "@/components/BTCDonation";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { XIcon } from "@/components/XIcon";
import { profile, projectLinks, socialLinks } from "@/site/profile";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Github,
  HardDrive,
  ShieldCheck,
  Target,
  Terminal,
} from "lucide-react";
import { Link } from "wouter";

const capabilityMap = [
  {
    title: "协议工程",
    icon: Terminal,
    text: "沿着 Bitcoin Core、Taproot、闪电网络与 Cashu NUT-24 推进工程实现，构建 sats4tokens HTTP 402 网关并通过 135+ 单测与 15 项 testnut E2E 校验。",
  },
  {
    title: "原档与开源写作",
    icon: BookOpen,
    text: "整理 2008–2010 中本聪 543 帖与 72 封早期密码朋克邮件，完成 39 章、约 27 万汉字的《比特币那些事儿》开源双语通史。",
  },
  {
    title: "可验证运行环境",
    icon: HardDrive,
    text: "独立运行比特币主网全节点（761GB+ 数据，区块高度 902,873+），所有教程与测试默认在 Signet / Testnet 或本地只读 MCP 中验证。",
  },
];

const timeline = [
  {
    year: "2023",
    title: "启动开源入门知识库",
    text: "开源 Get Started with Web3，逐步沉淀 11 个模块、62 讲课程与 63 个术语，并演进为包含 124 条双语 AI 索引与 6 工具只读 MCP Server 的公开知识层（585+ Stars）。",
  },
  {
    year: "2024",
    title: "连载《比特币那些事儿》",
    text: "按 1976–2025 九个时期编写中文比特币通史，目前已更新至 39 章、约 27 万汉字，发布 v3.0 中英双语 PDF/EPUB 及社区短篇集「The Garden」。",
  },
  {
    year: "2025",
    title: "Chaincode Labs BOSS Challenge 全程通关",
    text: "完成 Signet 钱包构建、Taproot 2-of-2 多签（OP_CHECKSIGADD）、6 策略 Coin Selection 与 LND 多跳路由及洋葱包工程实践。",
  },
  {
    year: "2026.04",
    title: "做客播客《发现比特币》#97 期",
    text: "2026-04-25 录制 50 分钟对谈（YouTube / Spotify 可检索），复盘从 312 流动性冲击转向比特币源码阅读与开源写作的路径。",
  },
  {
    year: "2026.10",
    title: "sats4tokens 在 bitcoin++ Berlin 2026 诞生",
    text: "2026-10-02 用手机钱包完成首笔 1,161 sats 主网 HTTP 402 调用。2026-10-06 获 @CashuBTC 转发并收录至 awesome-cashu (LLM Purchase)。",
  },
];

const skills = [
  ...profile.currentFocus,
  "Cashu NUT-24 / NUT-13 / NUT-09",
  "OP_CHECKSIGADD / Taproot",
  "Coin Selection & Signet",
  "Local Read-Only MCP Server",
  "自托管与全节点验证",
];

export default function About() {
  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1 overflow-hidden">
        <section className="workstation-dot-grid relative overflow-hidden pt-28 pb-16 md:pt-32 md:pb-20 border-b border-border">
          <div className="container relative z-10">
            <div className="editorial-shell grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
              <div className="mx-auto w-full max-w-sm lg:mx-0">
                <div className="editorial-panel overflow-hidden rounded-lg p-3">
                  <img
                    src="/images/profile-avatar.png"
                    alt="北海"
                    className="aspect-square w-full rounded-md object-cover"
                  />
                  <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs font-bold">
                    <div className="rounded-md bg-primary px-3 py-2 text-primary-foreground">
                      ₿ @{profile.handle}
                    </div>
                    <div className="rounded-md bg-muted px-3 py-2 text-muted-foreground">
                      HODL&amp;BUILD
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="editorial-eyebrow">
                  <Target className="h-4 w-4" />
                  About · Verify, Don't Trust
                </div>
                <h1 className="max-w-3xl text-3xl font-bold leading-tight md:text-5xl">
                  写代码、理原档，公开可验证的工作量。
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">
                  我是{profile.name}，X 上的 @{profile.xHandle}，GitHub 上的{" "}
                  {profile.githubUsername}。已完成 Chaincode Labs BOSS Challenge
                  全部工程任务，本地运行比特币主网全节点，持续维护 sats4tokens、
                  2008–2010 中本聪原档与开源比特币中文写作。
                </p>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">
                  公开边界：{profile.policyZh}。所有协议与历史材料均附原始代码仓库、原帖链接或主网记录。
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button className="rounded-md" asChild>
                    <Link href="/">
                      返回交互工作站
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="rounded-md" asChild>
                    <a
                      href={socialLinks.github}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Github className="mr-2 h-4 w-4" />
                      GitHub
                    </a>
                  </Button>
                  <Button variant="outline" className="rounded-md" asChild>
                    <a
                      href={socialLinks.xPinnedDirectory}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <XIcon className="mr-2 h-4 w-4" />X 置顶目录
                    </a>
                  </Button>
                  <Button variant="outline" className="rounded-md" asChild>
                    <a
                      href={projectLinks.llmsTxt}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      llms.txt
                    </a>
                  </Button>
                  <BTCDonation />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="editorial-section">
          <div className="container">
            <div className="editorial-shell">
              <div className="mb-10 max-w-3xl">
                <div className="editorial-eyebrow">
                  <Compass className="h-4 w-4" />
                  Workstreams
                </div>
                <h2 className="text-3xl font-bold md:text-4xl">
                  三条可核验主线
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {capabilityMap.map(item => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="editorial-card rounded-lg p-6"
                    >
                      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-primary/12 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-xl font-bold">{item.title}</h3>
                      <p className="mt-3 text-sm leading-7 text-muted-foreground">
                        {item.text}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card/30 py-16 md:py-20">
          <div className="container">
            <div className="editorial-shell grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
              <div className="lg:sticky lg:top-24">
                <div className="editorial-eyebrow">Proof-of-Work Log</div>
                <h2 className="text-3xl font-bold md:text-4xl">
                  公开节点记录
                </h2>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">
                  每一步只保留能打开源码、能复现测试、能核对时间线的记录。
                </p>
              </div>

              <div className="space-y-3">
                {timeline.map(item => (
                  <div
                    key={item.year}
                    className="editorial-card grid gap-4 rounded-lg p-5 md:grid-cols-[6.5rem_1fr]"
                  >
                    <div className="tabular-nums font-mono text-2xl font-bold text-primary">
                      {item.year}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="editorial-section">
          <div className="container">
            <div className="editorial-shell text-center">
              <div className="editorial-eyebrow">
                <ShieldCheck className="h-4 w-4" />
                Technical Focus
              </div>
              <h2 className="mx-auto max-w-3xl text-2xl font-bold md:text-4xl">
                工具与协议栈
              </h2>
              <div className="mt-7 flex flex-wrap justify-center gap-2.5">
                {skills.map(skill => (
                  <Badge
                    key={skill}
                    variant="secondary"
                    className="rounded-md px-3.5 py-1.5 font-mono text-xs"
                  >
                    {skill}
                  </Badge>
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
