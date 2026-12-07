import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  type ArchiveDataset,
  HOT_TOPIC_PRESETS,
  type OverflowWarRoomData,
  type SatoshiForensicsData,
  buildArchiveDeepLink,
  buildArchiveHash,
  buildPostToXIntentUrl,
  buildQuoteShareUrl,
  filterArchiveItems,
  formatBitcoinDayLabel,
  getArchiveFooterStamp,
  getSourceShortLabel,
  parseArchiveHash,
  pickDefaultHighlightIndices,
  splitPostIntoSentences,
} from "./satoshiArchive";
import { CARD_DIMENSIONS, wrapCanvasText } from "../lib/archiveCardCanvas";

const PUBLIC_DIR = path.resolve(process.cwd(), "client/public");
const ARCHIVE_JSON_PATH = path.join(PUBLIC_DIR, "data/satoshi-archive.json");
const FORENSICS_JSON_PATH = path.join(PUBLIC_DIR, "data/satoshi-forensics.json");
const WARROOM_JSON_PATH = path.join(PUBLIC_DIR, "data/overflow-warroom.json");

function loadArchiveFromDisk(): ArchiveDataset {
  return JSON.parse(fs.readFileSync(ARCHIVE_JSON_PATH, "utf8")) as ArchiveDataset;
}

function loadForensicsFromDisk(): SatoshiForensicsData {
  return JSON.parse(
    fs.readFileSync(FORENSICS_JSON_PATH, "utf8")
  ) as SatoshiForensicsData;
}

function loadWarRoomFromDisk(): OverflowWarRoomData {
  return JSON.parse(
    fs.readFileSync(WARROOM_JSON_PATH, "utf8")
  ) as OverflowWarRoomData;
}

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe("satoshi-archive.json data invariants", () => {
  const dataset = loadArchiveFromDisk();

  it("includes all 543 Satoshi forum posts and all 72 early emails with platform split", () => {
    const satoshiForum = dataset.items.filter(
      (item) => item.source === "bitcointalk" && item.isSatoshi
    );
    const satoshiBct = dataset.items.filter(
      (item) => item.sourcePlatform === "bitcointalk" && item.isSatoshi
    );
    const satoshiP2p = dataset.items.filter(
      (item) => item.sourcePlatform === "p2pfoundation" && item.isSatoshi
    );
    const emails = dataset.items.filter((item) => item.sourcePlatform === "email");
    const outliers = dataset.items.filter((item) => item.disputedOutlier);

    expect(satoshiForum).toHaveLength(543);
    expect(satoshiBct).toHaveLength(539);
    expect(satoshiP2p).toHaveLength(4);
    expect(emails).toHaveLength(72);
    expect(outliers.map((o) => o.id)).toEqual(["p2p-post14"]);
    expect(dataset.stats.verifiedSatoshi2008To2010).toBe(581);
    expect(dataset.stats.total).toBe(dataset.items.length);
  });

  it("includes all 8 key controversial topics with surrounding debate replies", () => {
    const keyTopics = [191, 198, 202, 360, 532, 571, 823, 1735];
    for (const tid of keyTopics) {
      const topicPosts = dataset.items.filter((item) => item.topicId === tid);
      const satoshiInTopic = topicPosts.filter((item) => item.isSatoshi);
      const repliesInTopic = topicPosts.filter((item) => !item.isSatoshi);

      expect(topicPosts.length).toBeGreaterThanOrEqual(6);
      expect(satoshiInTopic.length).toBeGreaterThanOrEqual(1);
      expect(repliesInTopic.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("assigns deterministic unique IDs, Bitcoin Day stamps, and classic duel pairs", () => {
    const ids = dataset.items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    const byId = new Map(dataset.items.map((item) => [item.id, item]));

    const msg2133 = byId.get("topic202-msg2133")!;
    expect(msg2133).toBeDefined();
    expect(msg2133.isSatoshi).toBe(true);
    expect(msg2133.sourcePlatform).toBe("bitcointalk");
    expect(msg2133.timestampBeijing).toBe("2010-07-10 21:36 +08:00");
    expect(msg2133.duelPartnerId).toBe("topic202-msg1920");

    const lostCoins = byId.get("topic198-msg1647")!;
    expect(lostCoins.bitcoinDay).toBe(534);
    expect(formatBitcoinDayLabel(lostCoins)).toBe("DAY 534");
    expect(lostCoins.duelPartnerId).toBe("topic198-msg1640");

    const larimerDuel = byId.get("topic532-msg6306")!;
    expect(larimerDuel.duelPartnerId).toBe("topic532-msg6269");
    expect(larimerDuel.duelDeltaLabel).toMatch(/^\+5h 01m$/);

    const wikileaksBreach = byId.get("topic1735-msg26999")!;
    expect(wikileaksBreach.duelPartnerId).toBe("topic1735-msg26876");

    const finneyDuel = byId.get("email-34")!;
    expect(finneyDuel.duelPartnerId).toBe("email-33");

    const whitepaperEmail = byId.get("email-1")!;
    expect(whitepaperEmail.bitcoinDay).toBeLessThan(0);
    expect(formatBitcoinDayLabel(whitepaperEmail)).toMatch(/^T-\d+D TO GENESIS$/);

    const outlier = byId.get("p2p-post14")!;
    expect(outlier.disputedOutlier).toBe(true);
    expect(formatBitcoinDayLabel(outlier)).toBe("2014 DISPUTED OUTLIER");
    expect(getArchiveFooterStamp(outlier)).toContain("2014 DISPUTED OUTLIER");

    for (const preset of HOT_TOPIC_PRESETS) {
      expect(byId.has(preset.featuredId)).toBe(true);
    }
  });

  it("formats every timestampBeijing strictly as UTC+8 YYYY-MM-DD HH:mm +08:00", () => {
    const beijingRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} \+08:00$/;

    for (const item of dataset.items) {
      expect(item.timestampBeijing).toMatch(beijingRegex);

      const utcMs = Date.parse(item.timestampUtc);
      expect(Number.isNaN(utcMs)).toBe(false);

      const expectedDate = new Date(utcMs + 8 * 60 * 60 * 1000);
      const yyyy = expectedDate.getUTCFullYear();
      const mm = String(expectedDate.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(expectedDate.getUTCDate()).padStart(2, "0");
      const hh = String(expectedDate.getUTCHours()).padStart(2, "0");
      const min = String(expectedDate.getUTCMinutes()).padStart(2, "0");
      expect(item.timestampBeijing).toBe(`${yyyy}-${mm}-${dd} ${hh}:${min} +08:00`);
    }
  });

  it("stores clean plain text without residual HTML tags and authentic source URLs", () => {
    const residualHtmlRe = /<\/?(?:div|br|span|a|p|img|table|tr|td|b|i)\b/i;

    for (const item of dataset.items) {
      expect(item.text.length).toBeGreaterThan(0);
      expect(residualHtmlRe.test(item.text)).toBe(false);
      expect(item.sourceUrl).toMatch(/^https?:\/\//);
    }
  });
});

describe("satoshi-forensics.json and overflow-warroom.json invariants", () => {
  const forensics = loadForensicsFromDisk();
  const warroom = loadWarRoomFromDisk();

  it("verifies 581 baseline Satoshi messages, 09:08 UTC breach, and stylometry metrics", () => {
    expect(forensics.verifiedCount).toBe(581);
    expect(forensics.breakdown).toEqual({
      bitcointalk: 539,
      p2pfoundation: 3,
      email: 39,
    });
    expect(forensics.disputedOutlier.id).toBe("p2p-post14");
    expect(forensics.disputedOutlier.timestampUtc).toBe("2014-03-07T01:17:00Z");

    expect(forensics.hourlyUtc).toHaveLength(24);
    const totalHourly = forensics.hourlyUtc.reduce((acc, b) => acc + b.count, 0);
    expect(totalHourly).toBe(581);

    // Silence window 07..11 UTC: zero at 07/08/10/11, single breach at 09
    expect(forensics.hourlyUtc[7].count).toBe(0);
    expect(forensics.hourlyUtc[8].count).toBe(0);
    expect(forensics.hourlyUtc[9].count).toBe(1);
    expect(forensics.hourlyUtc[9].sampleIds).toContain("topic1735-msg26999");
    expect(forensics.hourlyUtc[10].count).toBe(0);
    expect(forensics.hourlyUtc[11].count).toBe(0);

    expect(forensics.sleepBreach.id).toBe("topic1735-msg26999");
    expect(forensics.sleepBreach.daysBeforeFinalPost).toBe(7);
    expect(forensics.sleepBreach.finalPostId).toBe("topic2228-msg29479");

    // Stylometry double-space signature
    expect(forensics.stylometry.doubleSpace.satoshiForum.percent).toBeGreaterThan(
      94
    );
    expect(forensics.stylometry.doubleSpace.satoshiEmail.percent).toBeGreaterThan(
      94
    );
    expect(forensics.stylometry.doubleSpace.earlyPeers.percent).toBeLessThan(35);

    const ukWords = forensics.stylometry.spellingLedger.map((r) => r.uk);
    expect(ukWords).toEqual(
      expect.arrayContaining([
        "neighbour",
        "grey",
        "favour",
        "analyse",
        "defence",
        "bloody",
        "colour",
        "catalogue",
      ])
    );
  });

  it("verifies Aug 15, 2010 CVE-2010-5139 overflow war room stream and milestones", () => {
    expect(warroom.incident.cve).toBe("CVE-2010-5139");
    expect(warroom.incident.dateUtc).toBe("2010-08-15");
    expect(warroom.incident.bitcoinDay).toBe(589);
    expect(warroom.incident.badBlockHeight).toBe(74638);
    expect(warroom.incident.svnRevision).toBe(132);
    expect(warroom.incident.patchDurationLabel).toBe("2h 36m");
    expect(warroom.incident.totalTopicPosts).toBe(68);
    expect(warroom.incident.satoshiPostCount).toBe(15);

    expect(warroom.events.length).toBeGreaterThanOrEqual(18);
    expect(warroom.events[0].archiveId).toBe("topic823-msg9494");
    expect(warroom.events[0].elapsedMinutes).toBe(0);

    // Strictly chronological
    for (let i = 1; i < warroom.events.length; i += 1) {
      expect(
        warroom.events[i].timestampUtc >= warroom.events[i - 1].timestampUtc
      ).toBe(true);
    }

    const byArchiveId = new Map(warroom.events.map((e) => [e.archiveId, e]));
    expect(byArchiveId.has("email-61")).toBe(true);
    expect(byArchiveId.has("topic823-msg9530")).toBe(true);
    expect(byArchiveId.has("topic823-msg9531")).toBe(true);
    expect(byArchiveId.get("topic823-msg9548")?.elapsedMinutes).toBe(156);

    const reorg = byArchiveId.get("topic823-msg9734")!;
    expect(reorg.patchedChainHeight).toBeGreaterThan(reorg.badChainHeight);
  });
});

describe("static pre-rendered OG PNGs and /q/<id>/index.html pages", () => {
  const dataset = loadArchiveFromDisk();

  it("verifies site-og.png and every landmark /q/<id> OG PNG (1200x630) + HTML redirect", () => {
    const siteOgPath = path.join(PUBLIC_DIR, "og/site-og.png");
    expect(fs.existsSync(siteOgPath)).toBe(true);
    expect(readPngDimensions(siteOgPath)).toEqual({ width: 1200, height: 630 });

    const ogEntries = dataset.items.filter((i) => i.hasStaticOg);
    expect(ogEntries.length).toBeGreaterThanOrEqual(30);

    for (const entry of ogEntries) {
      const pngPath = path.join(PUBLIC_DIR, `og/q/${entry.id}.png`);
      const htmlPath = path.join(PUBLIC_DIR, `q/${entry.id}/index.html`);

      expect(fs.existsSync(pngPath)).toBe(true);
      expect(fs.existsSync(htmlPath)).toBe(true);
      expect(readPngDimensions(pngPath)).toEqual({ width: 1200, height: 630 });

      const html = fs.readFileSync(htmlPath, "utf8");
      expect(html).toContain(`https://bhbtc.xyz/og/q/${entry.id}.png`);
      expect(html).toContain('name="twitter:card" content="summary_large_image"');
      expect(html).toContain("@bhbtc1337");
      expect(html).toContain(`/#archive?id=${entry.id}`);
    }
  });
});

describe("archive search, duels, X intent, sentence splitting, and canvas helpers", () => {
  const dataset = loadArchiveFromDisk();

  it("filters by source tab including classic duels and multi-term search query", () => {
    expect(
      filterArchiveItems(dataset.items, {
        query: "",
        filter: "satoshi",
        tag: null,
      })
    ).toHaveLength(543);

    expect(
      filterArchiveItems(dataset.items, {
        query: "",
        filter: "email",
        tag: null,
      })
    ).toHaveLength(72);

    const duelResults = filterArchiveItems(dataset.items, {
      query: "",
      filter: "duels",
      tag: null,
    });
    expect(duelResults.length).toBe(dataset.stats.duelPairs * 2);

    const exactLookup = filterArchiveItems(dataset.items, {
      query: "topic202-msg2133",
      filter: "all",
      tag: null,
    });
    expect(exactLookup[0]?.id).toBe("topic202-msg2133");
  });

  it("splits posts into clean sentences while separating quoted context", () => {
    const msg2133 = dataset.items.find((i) => i.id === "topic202-msg2133")!;
    const sentences = splitPostIntoSentences(msg2133.text);

    expect(sentences.some((s) => s.isQuote)).toBe(true);
    expect(sentences.some((s) => !s.isQuote)).toBe(true);

    const defaults = pickDefaultHighlightIndices(sentences);
    expect(defaults.length).toBeGreaterThanOrEqual(1);
    expect(defaults.length).toBeLessThanOrEqual(2);
    for (const idx of defaults) {
      expect(sentences[idx]?.isQuote).toBe(false);
    }

    const abbrevSentences = splitPostIntoSentences(
      "Download Bitcoin v0.1 (e.g. for Windows) today. Lost coins cost BC0.01 or more."
    );
    expect(abbrevSentences).toHaveLength(2);
  });

  it("builds #archive deep-links, /q/<id> share URLs, and Post-to-X intents", () => {
    expect(parseArchiveHash("#archive?id=topic202-msg2133")).toEqual({
      isArchiveHash: true,
      id: "topic202-msg2133",
      query: null,
      tag: null,
    });

    expect(buildArchiveHash({ id: "topic202-msg2133" })).toBe(
      "#archive?id=topic202-msg2133"
    );
    expect(
      buildArchiveDeepLink("https://bhbtc.xyz/#old", { id: "topic202-msg2133" })
    ).toBe("https://bhbtc.xyz/#archive?id=topic202-msg2133");

    const lostCoins = dataset.items.find((i) => i.id === "topic198-msg1647")!;
    expect(buildQuoteShareUrl("https://bhbtc.xyz", lostCoins)).toBe(
      "https://bhbtc.xyz/q/topic198-msg1647"
    );
    const xIntent = buildPostToXIntentUrl({
      entry: lostCoins,
      highlightedText:
        "Lost coins only make everyone else's coins worth slightly more.",
    });
    expect(xIntent).toContain("https://x.com/intent/tweet?text=");
    expect(decodeURIComponent(xIntent)).toContain(
      "https://bhbtc.xyz/q/topic198-msg1647"
    );
    expect(decodeURIComponent(xIntent)).toContain("via @bhbtc1337");

    expect(getSourceShortLabel(lostCoins)).toBe(
      "bitcointalk.org/index.php?topic=198#msg1647"
    );
  });

  it("defines 16:9, 4:5 portrait, and 2-panel duel dimensions and wraps CJK text cleanly", () => {
    expect(CARD_DIMENSIONS["16:9"]).toEqual({ width: 1600, height: 900 });
    expect(CARD_DIMENSIONS["4:5"]).toEqual({ width: 1080, height: 1350 });
    expect(CARD_DIMENSIONS.duel).toEqual({ width: 1600, height: 900 });

    const fakeMeasurer = {
      measureText(text: string) {
        let width = 0;
        for (const ch of Array.from(text)) {
          width += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)
            ? 22
            : 11;
        }
        return { width };
      },
    };

    const sampleZh =
      "2010年7月，中本聪在Bitcointalk明确提出：如果量子计算逐步演进，协议可通过升级签名算法完成平滑迁移，无需推倒重来。";
    const wrapped = wrapCanvasText(fakeMeasurer, sampleZh, 440, 2);

    expect(wrapped.lines.length).toBeLessThanOrEqual(2);
    expect(wrapped.truncated).toBe(true);
    for (const line of wrapped.lines) {
      expect(fakeMeasurer.measureText(line).width).toBeLessThanOrEqual(440);
    }
    expect(wrapped.lines[wrapped.lines.length - 1].endsWith("…")).toBe(true);
  });
});
