import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { profile, projectLinks, socialLinks } from "./profile";

const readText = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("profile and public discovery contract", () => {
  it("keeps canonical GitHub, X, and project links in one place", () => {
    expect(profile.githubUsername).toBe("beihaili");
    expect(profile.xHandle).toBe("bhbtc1337");
    expect(profile.githubBio).toBe("HODL&BUILD BITCOIN");
    expect(profile.xBio).toBe("bitcoiner / INTP / 学习比特币");

    expect(socialLinks).toEqual({
      github: "https://github.com/beihaili",
      x: "https://x.com/bhbtc1337",
      xPinnedDirectory: "https://x.com/bhbtc1337/status/2129814759268917479",
      email: "mailto:libohan0218@gmail.com",
    });

    expect(projectLinks.sats4tokens.mainnet).toBe(
      "https://sats4tokens.bhbtc.xyz/"
    );
    expect(projectLinks.sats4tokens.github).toBe(
      "https://github.com/beihaili/sats4tokens"
    );
    expect(projectLinks.storiesAboutBitcoin.zh).toBe(
      "https://beihaili.github.io/Stories-about-Bitcoin/zh/"
    );
    expect(projectLinks.storiesAboutBitcoin.en).toBe(
      "https://beihaili.github.io/Stories-about-Bitcoin/en/"
    );
    expect(projectLinks.storiesAboutBitcoin.github).toBe(
      "https://github.com/beihaili/Stories-about-Bitcoin"
    );
    expect(projectLinks.getStartedWithWeb3.demo).toBe(
      "https://beihaili.github.io/Get-Started-with-Web3/"
    );
    expect(projectLinks.getStartedWithWeb3.github).toBe(
      "https://github.com/beihaili/Get-Started-with-Web3"
    );
    expect(projectLinks.bitcoinStudyQuests.github).toBe(
      "https://github.com/beihaili/Bitcoin-Study-Quests"
    );
  });

  it("serves real static agent-readable files aligned to P0 wire truth and Wave A datasets", () => {
    const llms = readText("../../public/llms.txt");
    const profileJsonRaw = readText("../../public/ai/profile.json");
    const workstationConfig = readText("../data/workstationConfig.ts");
    const profileJson = JSON.parse(profileJsonRaw);

    for (const [label, content] of [
      ["llms.txt", llms],
      ["ai/profile.json", profileJsonRaw],
      ["workstationConfig.ts", workstationConfig],
    ] as const) {
      expect(content, label).not.toContain("cashu-402");
      expect(content, label).not.toContain("--breakpoint=A");
      expect(content, label).not.toContain("--breakpoint=B");
      expect(content, label).not.toContain("X-Receipt-Alg");
      expect(content, label).not.toContain("EPay");
      expect(content, label).not.toMatch(/POST\s+(https:\/\/sats4tokens\.bhbtc\.xyz)?\/v1\/chat\/completions/);
    }

    expect(llms).toContain("@bhbtc1337");
    expect(llms).toContain("https://sats4tokens.bhbtc.xyz/");
    expect(llms).toContain("POST https://sats4tokens.bhbtc.xyz/api/402/v1/chat/completions");
    expect(llms).toContain("X-Sats4Tokens-Receipt-Sig");
    expect(llms).toContain("/.well-known/sats4tokens.json");
    expect(llms).toContain("npm run crash-demo -- [cashu|lightning] [after-writeahead|after-mint]");
    expect(llms).toContain("https://bhbtc.xyz/data/satoshi-archive.json");
    expect(llms).toContain("https://bhbtc.xyz/data/satoshi-topic-atlas.json");
    expect(llms).toContain("https://bhbtc.xyz/data/datapackage.json");
    expect(llms).toContain("https://bhbtc.xyz/data/satoshi-archive-index.json");
    expect(llms).toContain("https://bhbtc.xyz/data/satoshi-archive-index.csv");
    expect(llms).toContain("https://bhbtc.xyz/data/whitepapers.json");
    expect(llms).toContain("https://bhbtc.xyz/data/whitepapers.csv");
    expect(llms).toContain("https://bhbtc.xyz/data/satoshi-forensics.json");
    expect(llms).toContain("https://bhbtc.xyz/data/overflow-warroom.json");
    expect(llms).toContain("https://bhbtc.xyz/q/<id>");
    expect(llms).toContain("https://github.com/beihaili/sats4tokens");
    expect(llms).toContain(
      "https://beihaili.github.io/Stories-about-Bitcoin/zh/"
    );
    expect(llms).toContain(
      "https://beihaili.github.io/Stories-about-Bitcoin/en/"
    );
    expect(llms).toContain("https://beihaili.github.io/Get-Started-with-Web3/");
    expect(llms).toContain("https://github.com/beihaili/Bitcoin-Study-Quests");
    expect(llms).toContain(
      "https://x.com/bhbtc1337/status/2129814759268917479"
    );

    expect(profileJson.identity.handle).toBe("@bhbtc1337");
    expect(profileJson.endpoints.llms_txt).toBe("https://bhbtc.xyz/llms.txt");
    expect(profileJson.endpoints.profile_json).toBe(
      "https://bhbtc.xyz/ai/profile.json"
    );
    expect(profileJson.endpoints.satoshi_archive_json).toBe(
      "https://bhbtc.xyz/data/satoshi-archive.json"
    );
    expect(profileJson.endpoints.satoshi_topic_atlas_json).toBe(
      "https://bhbtc.xyz/data/satoshi-topic-atlas.json"
    );
    expect(profileJson.endpoints.datapackage_json).toBe(
      "https://bhbtc.xyz/data/datapackage.json"
    );
    expect(profileJson.archive.datapackage_url).toBe(
      "https://bhbtc.xyz/data/datapackage.json"
    );
    expect(profileJson.endpoints.satoshi_archive_index_json).toBe(
      "https://bhbtc.xyz/data/satoshi-archive-index.json"
    );
    expect(profileJson.endpoints.satoshi_archive_index_csv).toBe(
      "https://bhbtc.xyz/data/satoshi-archive-index.csv"
    );
    expect(profileJson.endpoints.whitepapers_json).toBe(
      "https://bhbtc.xyz/data/whitepapers.json"
    );
    expect(profileJson.endpoints.whitepapers_csv).toBe(
      "https://bhbtc.xyz/data/whitepapers.csv"
    );
    expect(profileJson.endpoints.satoshi_forensics_json).toBe(
      "https://bhbtc.xyz/data/satoshi-forensics.json"
    );
    expect(profileJson.endpoints.overflow_warroom_json).toBe(
      "https://bhbtc.xyz/data/overflow-warroom.json"
    );
    expect(profileJson.protocols.sats4tokens.tracks.v2_branch.chat_completions_path).toBe(
      "POST /api/402/v1/chat/completions"
    );
    expect(profileJson.protocols.sats4tokens.tracks.v2_branch.receipt_headers).toContain(
      "X-Sats4Tokens-Receipt-Sig"
    );
    expect(profileJson.proof_of_work.boss_challenge.status).toBe("completed");
  });

  it("removes legacy Investopedia hero image, enforces summary_large_image OG, and excludes /q/ & /og/ in vercel.json", () => {
    const legacyImageUrl = new URL(
      "../../public/images/blockchain-network.png",
      import.meta.url
    );
    expect(existsSync(legacyImageUrl)).toBe(false);

    const indexHtml = readText("../../index.html");
    expect(indexHtml).not.toContain("%VITE_ANALYTICS_ENDPOINT%");
    expect(indexHtml).not.toContain("umami");
    expect(indexHtml).toContain('href="/favicon.svg"');
    expect(indexHtml).toContain('href="/llms.txt"');
    expect(indexHtml).toContain('href="/ai/profile.json"');
    expect(indexHtml).toContain('content="summary_large_image"');
    expect(indexHtml).toContain('content="https://bhbtc.xyz/og/site-og.png"');

    const viteConfig = readText("../../../vite.config.ts");
    expect(viteConfig).not.toContain("vitePluginManusRuntime");

    const vercelConfig = JSON.parse(readText("../../../vercel.json"));
    const rewriteSource: string = vercelConfig.rewrites[0].source;
    expect(rewriteSource).toContain("q/");
    expect(rewriteSource).toContain("og/");
    expect(rewriteSource).toContain("data/");
    expect(rewriteSource).toContain("ai/");
    expect(rewriteSource).toContain("llms\\.txt$");
  });

  it("uses clean routes in sitemap without legacy /blog, /ai, or /lab entries", () => {
    const sitemap = readText("../../public/sitemap.xml");

    expect(sitemap).toContain("<loc>https://bhbtc.xyz/</loc>");
    expect(sitemap).toContain("<loc>https://bhbtc.xyz/llms.txt</loc>");
    expect(sitemap).toContain("<loc>https://bhbtc.xyz/ai/profile.json</loc>");
    expect(sitemap).toContain("<loc>https://bhbtc.xyz/writing</loc>");
    expect(sitemap).toContain(
      "<loc>https://bhbtc.xyz/writing/boss-challenge-route-builder</loc>"
    );

    expect(sitemap).not.toContain("<loc>https://bhbtc.xyz/blog</loc>");
    expect(sitemap).not.toContain("https://bhbtc.xyz/blog/");
    expect(sitemap).not.toContain("<loc>https://bhbtc.xyz/ai</loc>");
    expect(sitemap).not.toContain("<loc>https://bhbtc.xyz/lab</loc>");
  });

  it("renders X with a dedicated icon instead of the old Twitter bird", () => {
    const socialFiles = [
      "../components/Navigation.tsx",
      "../components/Footer.tsx",
      "../pages/About.tsx",
      "../pages/Contact.tsx",
    ];

    for (const file of socialFiles) {
      expect(readText(file), file).not.toMatch(/\bTwitter\b/);
    }
  });
});
