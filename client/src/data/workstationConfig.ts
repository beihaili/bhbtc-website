import type { WorkstationLang } from "@/contexts/WorkstationContext";
import { projectLinks, socialLinks } from "@/site/profile";

export interface TopBarLinkItem {
  id: string;
  label: { zh: string; en: string };
}

export interface HeroMetricTile {
  value: string;
  label: { zh: string; en: string };
  sub: { zh: string; en: string };
  targetSection: string;
}

export interface ArchiveHotQuery {
  query: string;
  label: { zh: string; en: string };
  description: { zh: string; en: string };
}

export const TOPBAR_SECTION_LINKS: TopBarLinkItem[] = [
  { id: "sats4tokens", label: { zh: "sats4tokens", en: "sats4tokens" } },
  { id: "archive", label: { zh: "原档", en: "Archive" } },
  { id: "atlas", label: { zh: "主题图谱", en: "Atlas" } },
  { id: "myths", label: { zh: "辟谣卡", en: "Myths" } },
  { id: "forensics", label: { zh: "法医", en: "Forensics" } },
  { id: "chronicle", label: { zh: "通史", en: "Chronicle" } },
];

export const HERO_METRICS: HeroMetricTile[] = [
  {
    value: "1,161 sats",
    label: { zh: "HTTP 402 主网首笔调用", en: "HTTP 402 Mainnet Call" },
    sub: {
      zh: "sats4tokens · bitcoin++ Berlin",
      en: "sats4tokens · bitcoin++ Berlin",
    },
    targetSection: "sats4tokens",
  },
  {
    value: "543 + 72",
    label: { zh: "中本聪原帖 + 密码朋克邮件", en: "Satoshi Posts + Emails" },
    sub: {
      zh: "2008–2010 · 16:9 / 4:5 / 对话卡",
      en: "2008–2010 · 16:9 / 4:5 / Duel Cards",
    },
    targetSection: "archive",
  },
  {
    value: "39 Ch · 270k",
    label: { zh: "通史章节 · 约 27 万汉字", en: "Chapters · 270k Chars" },
    sub: {
      zh: "9 个时期 · v3.0 PDF / EPUB",
      en: "9 Eras · v3.0 PDF / EPUB",
    },
    targetSection: "chronicle",
  },
  {
    value: "585+ Stars",
    label: { zh: "6 工具只读 MCP · 14 天 Signet", en: "6-Tool MCP · 14d Signet" },
    sub: {
      zh: "11 模块 · 62 讲 · 124 条 AI 索引",
      en: "11 Modules · 62 Lessons · 124 AI Entries",
    },
    targetSection: "education",
  },
];

export const ARCHIVE_HOT_QUERIES: ArchiveHotQuery[] = [
  {
    query: "quantum",
    label: { zh: "检索原档：Quantum (量子计算)", en: "Archive Query: Quantum" },
    description: {
      zh: "中本聪对量子计算与 SHA-256 迁移的原始回复",
      en: "Satoshi's original replies on quantum computing & hash migration",
    },
  },
  {
    query: "lost",
    label: { zh: "检索原档：Lost Coins (丢失私钥)", en: "Archive Query: Lost Coins" },
    description: {
      zh: "“Lost coins only make everyone else's coins worth slightly more.”",
      en: "\"Lost coins only make everyone else's coins worth slightly more.\"",
    },
  },
  {
    query: "scaling",
    label: { zh: "检索原档：Scaling (区块扩容)", en: "Archive Query: Scaling" },
    description: {
      zh: "早期关于区块大小、SPV 与节点带宽的讨论",
      en: "Early threads on block size, SPV, and node bandwidth",
    },
  },
  {
    query: "20 years",
    label: { zh: "检索原档：20 Years (20 年预言)", en: "Archive Query: 20 Years" },
    description: {
      zh: "2010 年关于 20 年后交易量或为零或巨大的著名判断",
      en: "2010 quote on transaction volume in 20 years",
    },
  },
];

export const HERO_COPY: Record<
  WorkstationLang,
  {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    agentHint: string;
    policyNote: string;
  }
> = {
  zh: {
    eyebrow: "@bhbtc1337 · 北海 / Beihai · Interactive Archive & Protocol Workstation",
    titleLine1: "比特币协议、原始档案",
    titleLine2: "与开源工程工作站",
    subtitle:
      "用 sats4tokens 演练 Cashu/Lightning 崩溃恢复与 v2 HTTP 402，检索 2008–2010 中本聪原档、时区法医与 184B 溢出战情回放，阅读 39 章开源通史与 6 工具只读 MCP 知识层。所有指标附原始代码、原帖链接或主网记录。",
    ctaPrimary: "体验 sats4tokens 402 / kill -9",
    ctaSecondary: "检索 2008–2010 中本聪原档",
    agentHint: "支持 Agent 模式直读 /llms.txt 与 /ai/profile.json",
    policyNote: "Verify, Don't Trust · 不带单、不喊涨跌、不接广告",
  },
  en: {
    eyebrow: "@bhbtc1337 · Beihai / 北海 · Interactive Archive & Protocol Workstation",
    titleLine1: "Bitcoin Protocol, Primary Archive",
    titleLine2: "& Open-Source Workstation",
    subtitle:
      "Explore sats4tokens crash-recovery and v2 HTTP 402, search the 2008–2010 Satoshi archive with forensics and the Aug 15 2010 184B overflow war room, plus a 39-chapter Bitcoin chronicle and 6-tool read-only MCP knowledge layer. Every claim links to verifiable code, primary sources, or mainnet records.",
    ctaPrimary: "Try sats4tokens 402 / kill -9",
    ctaSecondary: "Search 2008–2010 Archive",
    agentHint: "Switch to Agent mode for raw /llms.txt & /ai/profile.json",
    policyNote: "Verify, Don't Trust · No trade calls, no price shills, no paid ads.",
  },
};

export const HTTP_402_SKELETON = `# Mainnet (main live): Key Shop (Lightning NUT-04/17 & Cashu NUT-03/07/09/13 -> capped key)
# Supports NWC (NIP-47) auto top-up & BIP-137/322 /claim at https://sats4tokens.bhbtc.xyz/

# v2 branch (feat/v2-open-core-foundation): Discovery + Per-Request HTTP 402
curl -fsSL https://sats4tokens.bhbtc.xyz/.well-known/sats4tokens.json

# 1) Unpaid request -> HTTP 402 with X-Cashu (NUT-24) / WWW-Authenticate: L402
curl -i -X POST https://sats4tokens.bhbtc.xyz/api/402/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"ping"}]}'

# 2) Paid retry -> HTTP 200 OK + X-Sats4Tokens-Receipt & X-Sats4Tokens-Receipt-Sig (Ed25519)
curl -i -X POST https://sats4tokens.bhbtc.xyz/api/402/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "X-Cashu: cashuB<nut24-ecash-token>" \\
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"ping"}]}'

# 3) Local crash-recovery verification (WAL + NUT-13 + NUT-09 -> 0 sats lost)
npm run crash-demo -- cashu after-writeahead`;

export const MCP_ENDPOINTS_SNIPPET = `# Static Machine-Readable Endpoints (bhbtc.xyz)
GET https://bhbtc.xyz/llms.txt
GET https://bhbtc.xyz/ai/profile.json
GET https://bhbtc.xyz/data/satoshi-archive.json
GET https://bhbtc.xyz/data/satoshi-forensics.json
GET https://bhbtc.xyz/data/overflow-warroom.json
GET https://bhbtc.xyz/q/<id>   # Static pre-rendered X/OG quote cards

# Get-Started-with-Web3 AI Layer & Local Read-Only MCP Server (6 tools)
# Repo: ${projectLinks.getStartedWithWeb3.github}
GET https://beihaili.github.io/Get-Started-with-Web3/llms.txt
GET https://beihaili.github.io/Get-Started-with-Web3/ai/manifest.json
GET https://beihaili.github.io/Get-Started-with-Web3/ai/content-index.json`;

export const AGENT_EXTERNAL_LINKS = [
  {
    id: "sats4tokens-mainnet",
    label: { zh: "打开 sats4tokens 主网", en: "Open sats4tokens Mainnet" },
    url: projectLinks.sats4tokens.mainnet,
  },
  {
    id: "sats4tokens-github",
    label: { zh: "GitHub: beihaili/sats4tokens", en: "GitHub: beihaili/sats4tokens" },
    url: projectLinks.sats4tokens.github,
  },
  {
    id: "stories-zh",
    label: {
      zh: "《比特币那些事儿》中文版 (39 章)",
      en: "Stories about Bitcoin (ZH · 39 Ch)",
    },
    url: projectLinks.storiesAboutBitcoin.zh,
  },
  {
    id: "github-profile",
    label: { zh: "GitHub @beihaili", en: "GitHub @beihaili" },
    url: socialLinks.github,
  },
  {
    id: "x-pinned",
    label: { zh: "X 置顶作品目录 (@bhbtc1337)", en: "X Pinned Directory (@bhbtc1337)" },
    url: socialLinks.xPinnedDirectory,
  },
];
