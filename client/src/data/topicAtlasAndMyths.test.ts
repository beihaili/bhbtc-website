import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ArchiveDataset } from "./satoshiArchive";
import {
  ATLAS_CORE_TOPICS,
  type AtlasDataset,
  filterAtlasEntries,
  formatAtlasDayStamp,
  sanitizeExternalHttpUrl,
} from "./topicAtlas";
import { BITCOIN_MYTHS } from "./bitcoinMyths";
import { SatoshiTopicAtlas } from "../components/workstation/SatoshiTopicAtlas";
import { MythBusterScorecard } from "../components/workstation/MythBusterScorecard";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const PUBLIC_DIR = path.join(REPO_ROOT, "client/public");
const ARCHIVE_PATH = path.join(PUBLIC_DIR, "data/satoshi-archive.json");
const ATLAS_PATH = path.join(PUBLIC_DIR, "data/satoshi-topic-atlas.json");
const INDEXER_SCRIPT = path.join(REPO_ROOT, "scripts/build-topic-atlas.mjs");

function normalizeWs(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function stripQuoteLines(value: string): string {
  const lines = value.split(/\r?\n/).filter((l) => !l.trim().startsWith(">"));
  const own = normalizeWs(lines.join(" "));
  return own || normalizeWs(value);
}

const RAW_HTML_OR_XSS_RE =
  /<\/?(?:script|iframe|svg|img|object|embed|style|link|meta|div|span|a)\b|javascript:|vbscript:|data:text\/html|\bon[a-z]+\s*=/i;

describe("satoshi-topic-atlas.json deterministic indexer & integrity", () => {
  const archive = JSON.parse(
    fs.readFileSync(ARCHIVE_PATH, "utf8")
  ) as ArchiveDataset;
  const atlas = JSON.parse(fs.readFileSync(ATLAS_PATH, "utf8")) as AtlasDataset;
  const archiveById = new Map(archive.items.map((item) => [item.id, item]));

  it("matches deterministic offline indexer output byte-for-byte", () => {
    const output = execFileSync(process.execPath, [INDEXER_SCRIPT, "--check"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    expect(output).toContain("OK (582 entries deterministic match");
  });

  it("indexes all 582 Satoshi entries (581 verified + 1 disputed 2014 outlier) with zero fabrication", () => {
    const satoshiInArchive = archive.items.filter((i) => i.isSatoshi);
    expect(satoshiInArchive).toHaveLength(582);
    expect(atlas.entries).toHaveLength(582);
    expect(atlas.stats.totalSatoshi).toBe(582);
    expect(atlas.stats.verifiedSatoshi2008To2010).toBe(581);
    expect(atlas.stats.disputedOutlierCount).toBe(1);

    const ids = atlas.entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(582);

    const primarySum = Object.values(atlas.stats.primaryCounts).reduce(
      (a, b) => a + b,
      0
    );
    expect(primarySum).toBe(582);

    for (const topicId of ATLAS_CORE_TOPICS) {
      expect(atlas.stats.topicCounts[topicId]).toBeGreaterThan(0);
    }

    for (const entry of atlas.entries) {
      const source = archiveById.get(entry.id);
      expect(source, `Missing archive source for ${entry.id}`).toBeDefined();
      expect(source!.isSatoshi).toBe(true);
      expect(entry.timestampUtc).toBe(source!.timestampUtc);
      expect(entry.timestampBeijing).toBe(source!.timestampBeijing);
      expect(entry.bitcoinDay).toBe(source!.bitcoinDay);
      expect(entry.sourcePlatform).toBe(source!.sourcePlatform);
      expect(entry.threadTitle).toBe(source!.threadTitle);
      expect(entry.sourceUrl).toBe(source!.sourceUrl);
      expect(entry.disputedOutlier).toBe(source!.disputedOutlier);
      expect(entry.hasStaticOg).toBe(Boolean(source!.hasStaticOg));
      expect(sanitizeExternalHttpUrl(entry.sourceUrl)).not.toBeNull();

      // Verbatim snippet check (strip trailing ellipsis added by truncation)
      const snippetCore = entry.snippet.endsWith("…")
        ? entry.snippet.slice(0, -1)
        : entry.snippet;
      const ownBody = stripQuoteLines(source!.text);
      expect(ownBody.includes(snippetCore), `Snippet mismatch for ${entry.id}`).toBe(
        true
      );

      // Static OG deep-link integrity check
      if (entry.hasStaticOg) {
        const ogHtml = path.join(PUBLIC_DIR, "q", entry.id, "index.html");
        expect(fs.existsSync(ogHtml), `Missing /q/${entry.id}/index.html`).toBe(
          true
        );
      }

      // No raw HTML / XSS vectors in indexed fields
      expect(RAW_HTML_OR_XSS_RE.test(entry.threadTitle)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(entry.snippet)).toBe(false);
    }
  });

  it("reconciles monthly heatmap bucket counts exactly against entry records", () => {
    expect(atlas.timeline[0]?.month).toBe("2008-10");
    expect(atlas.timeline.some((t) => t.month === "2010-12" && !t.disputed)).toBe(
      true
    );
    expect(atlas.timeline.some((t) => t.month === "2014-03" && t.disputed)).toBe(
      true
    );

    const totalAcrossTimeline = atlas.timeline.reduce((s, b) => s + b.total, 0);
    expect(totalAcrossTimeline).toBe(582);

    for (const topicId of atlas.allTopics) {
      const heatmapSum = atlas.timeline.reduce(
        (s, b) => s + (b.counts[topicId] ?? 0),
        0
      );
      expect(heatmapSum).toBe(atlas.stats.topicCounts[topicId]);
    }
  });

  it("filters deterministically by topic, month, platform, outlier toggle, and query", () => {
    const verifiedOnly = filterAtlasEntries(atlas.entries, {
      topic: "all",
      month: null,
      platform: "all",
      query: "",
      includeOutlier: false,
      sort: "oldest",
    });
    expect(verifiedOnly).toHaveLength(581);
    expect(verifiedOnly.some((e) => e.id === "p2p-post14")).toBe(false);

    const july2010Consensus = filterAtlasEntries(atlas.entries, {
      topic: "consensus-pow",
      month: "2010-07",
      platform: "bitcointalk",
      query: "quantum",
      includeOutlier: false,
      sort: "featured",
    });
    expect(july2010Consensus.some((e) => e.id === "topic202-msg2133")).toBe(true);

    const outlier = atlas.entries.find((e) => e.id === "p2p-post14")!;
    expect(formatAtlasDayStamp(outlier)).toBe("2014 DISPUTED OUTLIER");
  });
});

describe("bitcoinMyths.ts verbatim primary quote & integrity contract", () => {
  const archive = JSON.parse(
    fs.readFileSync(ARCHIVE_PATH, "utf8")
  ) as ArchiveDataset;
  const archiveById = new Map(archive.items.map((item) => [item.id, item]));

  it("contains 8-12 unique myths spanning all 6 core topic clusters", () => {
    expect(BITCOIN_MYTHS.length).toBeGreaterThanOrEqual(8);
    expect(BITCOIN_MYTHS.length).toBeLessThanOrEqual(12);

    const ids = BITCOIN_MYTHS.map((m) => m.id);
    expect(new Set(ids).size).toBe(BITCOIN_MYTHS.length);

    const coveredTopics = new Set(BITCOIN_MYTHS.map((m) => m.topic));
    for (const topic of ATLAS_CORE_TOPICS) {
      expect(coveredTopics.has(topic), `Topic ${topic} missing from myths`).toBe(
        true
      );
    }
  });

  it("backs 100% of citations with verbatim quotes & exact UTC timestamps from verified Satoshi entries", () => {
    for (const myth of BITCOIN_MYTHS) {
      expect(myth.citations.length).toBeGreaterThanOrEqual(1);
      expect(RAW_HTML_OR_XSS_RE.test(myth.myth.zh)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(myth.myth.en)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(myth.reality.zh)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(myth.reality.en)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(myth.technicalEvidence.zh)).toBe(false);
      expect(RAW_HTML_OR_XSS_RE.test(myth.technicalEvidence.en)).toBe(false);

      for (const cite of myth.citations) {
        const entry = archiveById.get(cite.archiveId);
        expect(entry, `Missing archiveId ${cite.archiveId}`).toBeDefined();
        expect(entry!.isSatoshi).toBe(true);
        expect(entry!.disputedOutlier).toBe(false);
        expect(cite.timestampUtc).toBe(entry!.timestampUtc);
        expect(sanitizeExternalHttpUrl(entry!.sourceUrl)).not.toBeNull();

        const normalizedEntry = normalizeWs(entry!.text);
        const normalizedQuote = normalizeWs(cite.exactQuote);
        expect(
          normalizedEntry.includes(normalizedQuote),
          `Quote in ${myth.id} (${cite.archiveId}) is not verbatim in satoshi-archive.json:\n"${normalizedQuote}"`
        ).toBe(true);

        expect(RAW_HTML_OR_XSS_RE.test(cite.exactQuote)).toBe(false);
        expect(RAW_HTML_OR_XSS_RE.test(cite.contextNote.zh)).toBe(false);
        expect(RAW_HTML_OR_XSS_RE.test(cite.contextNote.en)).toBe(false);
      }
    }
  });
});

describe("URL sanitization & SSR render XSS safety", () => {
  it("blocks dangerous URL schemes and credentials", () => {
    expect(sanitizeExternalHttpUrl("https://bitcointalk.org/index.php?topic=202")).toBe(
      "https://bitcointalk.org/index.php?topic=202"
    );
    expect(sanitizeExternalHttpUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalHttpUrl("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeExternalHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeExternalHttpUrl("https://user:pass@example.com")).toBeNull();
    expect(sanitizeExternalHttpUrl("https://example.com\\evil")).toBeNull();
  });

  it("renders both components cleanly under SSR without raw script/event XSS markup", () => {
    for (const lang of ["zh", "en"] as const) {
      const atlasHtml = renderToStaticMarkup(
        React.createElement(SatoshiTopicAtlas, { lang })
      );
      expect(atlasHtml).toContain('id="atlas"');
      expect(atlasHtml).not.toMatch(/<script\b/i);

      const mythsHtml = renderToStaticMarkup(
        React.createElement(MythBusterScorecard, { lang })
      );
      expect(mythsHtml).toContain('id="myths"');
      expect(mythsHtml).not.toMatch(/<script\b/i);
      expect(mythsHtml).not.toMatch(/\bonerror=/i);
    }
  });
});
