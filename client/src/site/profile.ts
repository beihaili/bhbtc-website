export const profile = {
  name: "北海",
  nameEn: "Beihai",
  handle: "bhbtc1337",
  githubUsername: "beihaili",
  xHandle: "bhbtc1337",
  siteUrl: "https://bhbtc.xyz",
  githubBio: "HODL&BUILD BITCOIN",
  xBio: "bitcoiner / INTP / 学习比特币",
  email: "libohan0218@gmail.com",
  policyZh: "不带单、不喊涨跌、不接广告",
  policyEn: "No trade calls, no price shills, no paid ads.",
  currentFocus: [
    "HTTP 402 & Cashu NUT-24",
    "Bitcoin Core & Taproot",
    "Lightning Network & L402",
    "Satoshi Primary Archive",
    "Open-source Bitcoin Writing",
  ],
} as const;

export const socialLinks = {
  github: `https://github.com/${profile.githubUsername}`,
  x: `https://x.com/${profile.xHandle}`,
  xPinnedDirectory: "https://x.com/bhbtc1337/status/2129814759268917479",
  email: `mailto:${profile.email}`,
} as const;

export const projectLinks = {
  sats4tokens: {
    mainnet: "https://sats4tokens.bhbtc.xyz/",
    github: "https://github.com/beihaili/sats4tokens",
  },
  storiesAboutBitcoin: {
    demo: "https://beihaili.github.io/Stories-about-Bitcoin/zh/",
    zh: "https://beihaili.github.io/Stories-about-Bitcoin/zh/",
    en: "https://beihaili.github.io/Stories-about-Bitcoin/en/",
    github: "https://github.com/beihaili/Stories-about-Bitcoin",
  },
  getStartedWithWeb3: {
    demo: "https://beihaili.github.io/Get-Started-with-Web3/",
    github: "https://github.com/beihaili/Get-Started-with-Web3",
  },
  bitcoinStudyQuests: {
    github: "https://github.com/beihaili/Bitcoin-Study-Quests",
  },
  website: "https://github.com/beihaili/bhbtc-website",
  llmsTxt: "https://bhbtc.xyz/llms.txt",
  aiProfile: "https://bhbtc.xyz/ai/profile.json",
  satoshiArchive: "https://bhbtc.xyz/data/satoshi-archive.json",
} as const;
