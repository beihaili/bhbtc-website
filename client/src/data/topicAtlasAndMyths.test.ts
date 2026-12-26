import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ArchiveDataset, ArchiveSourcePlatform } from "./satoshiArchive";
import {
  ATLAS_CORE_TOPICS,
  type AtlasDataset,
  type AtlasEntry,
  type AtlasFilterOptions,
  type AtlasSortMode,
  type AtlasTopicId,
  computeAtlasSourceBreakdown,
  filterAtlasEntries,
  formatAtlasDayStamp,
  loadTopicAtlas,
  resetTopicAtlasCacheForTest,
  resolveMonthFilterForOutlierToggle,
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

    // Uppercase, mixed-case, and invisible-char sanitized queries must still match
    const upperMatches = filterAtlasEntries(atlas.entries, {
      topic: "consensus-pow",
      month: "2010-07",
      platform: "bitcointalk",
      query: "QUANTUM",
      includeOutlier: false,
      sort: "featured",
    });
    expect(upperMatches.map((e) => e.id)).toEqual(
      july2010Consensus.map((e) => e.id)
    );

    const invisMatches = filterAtlasEntries(atlas.entries, {
      topic: "all",
      month: null,
      platform: "all",
      query: "quantum\u200b",
      includeOutlier: false,
      sort: "oldest",
    });
    expect(invisMatches.some((e) => e.id === "topic202-msg2133")).toBe(true);

    const outlier = atlas.entries.find((e) => e.id === "p2p-post14")!;
    expect(formatAtlasDayStamp(outlier)).toBe("2014 DISPUTED OUTLIER");

    // Source breakdown must reconcile to 581 when disputed outlier is excluded (P2P=3, not 4)
    expect(computeAtlasSourceBreakdown(atlas.entries, true)).toEqual({
      bitcointalk: 539,
      p2pfoundation: 4,
      email: 39,
    });
    expect(computeAtlasSourceBreakdown(atlas.entries, false)).toEqual({
      bitcointalk: 539,
      p2pfoundation: 3,
      email: 39,
    });

    // Hiding outlier clears disputed-only month selection instead of leaving 0 results
    expect(
      resolveMonthFilterForOutlierToggle(atlas.timeline, "2014-03", false)
    ).toBeNull();
    expect(
      resolveMonthFilterForOutlierToggle(atlas.timeline, "2010-07", false)
    ).toBe("2010-07");
  });

  it("maintains byte-exact SHA-256 parity for satoshi-topic-atlas.json and cached filter/breakdown outputs", () => {
    const atlasBytes = fs.readFileSync(ATLAS_PATH);
    expect(atlasBytes.byteLength).toBe(481638);
    expect(crypto.createHash("sha256").update(atlasBytes).digest("hex")).toBe(
      "2912babb330e0bc1afb8b9840dcafd81f76756a38bce57ff61dab520236a1319"
    );

    const compareCodeUnits = (a: string, b: string) =>
      a < b ? -1 : a > b ? 1 : 0;
    const referenceFilter = (
      entries: readonly AtlasEntry[],
      options: AtlasFilterOptions
    ): AtlasEntry[] => {
      const cleaned = (typeof options.query === "string" ? options.query : "")
        .replace(
          /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,
          ""
        )
        .trim()
        .slice(0, 160)
        .toLowerCase();
      const terms = cleaned
        ? Array.from(new Set(cleaned.split(/\s+/).filter(Boolean))).slice(0, 16)
        : [];
      return entries
        .filter((e) => {
          if (!options.includeOutlier && e.disputedOutlier) return false;
          if (options.platform !== "all" && e.sourcePlatform !== options.platform)
            return false;
          if (options.month && e.month !== options.month) return false;
          if (options.topic !== "all" && !e.topics.includes(options.topic))
            return false;
          if (terms.length > 0) {
            const hay =
              `${e.id} ${e.threadTitle} ${e.snippet} ${e.matchedTerms.join(" ")} ${e.timestampUtc}`.toLowerCase();
            return terms.every((t) => hay.includes(t));
          }
          return true;
        })
        .sort((a, b) => {
          if (options.sort === "featured") {
            if (a.featured !== b.featured) return a.featured ? -1 : 1;
            return a.timestampUtc < b.timestampUtc
              ? -1
              : a.timestampUtc > b.timestampUtc
                ? 1
                : compareCodeUnits(a.id, b.id);
          }
          if (options.sort === "newest") {
            return a.timestampUtc > b.timestampUtc
              ? -1
              : a.timestampUtc < b.timestampUtc
                ? 1
                : compareCodeUnits(a.id, b.id);
          }
          return a.timestampUtc < b.timestampUtc
            ? -1
            : a.timestampUtc > b.timestampUtc
              ? 1
              : compareCodeUnits(a.id, b.id);
        });
    };

    const topics: (AtlasTopicId | "all")[] = ["all", ...ATLAS_CORE_TOPICS, "general"];
    const platforms: (ArchiveSourcePlatform | "all")[] = [
      "all",
      "bitcointalk",
      "p2pfoundation",
      "email",
    ];
    const months: (string | null)[] = [
      null,
      "2008-11",
      "2010-07",
      "2010-12",
      "2014-03",
    ];
    const sorts: AtlasSortMode[] = ["featured", "oldest", "newest"];
    const queries = [
      "",
      "quantum",
      "proof of work",
      "21 million inflation",
      "  QUANTUM\u200b  sha-256 ",
      "nonexistenttermxyz",
    ];

    const optHash = crypto.createHash("sha256");
    const refHash = crypto.createHash("sha256");
    let caseIdx = 0;
    for (const sort of sorts) {
      for (const topic of topics) {
        const opts: AtlasFilterOptions = {
          topic,
          month: months[caseIdx % months.length],
          platform: platforms[caseIdx % platforms.length],
          query: queries[caseIdx % queries.length],
          includeOutlier: caseIdx % 2 === 0,
          sort,
        };
        const got = filterAtlasEntries(atlas.entries, opts);
        const ref = referenceFilter(atlas.entries, opts);
        expect(got.map((e) => e.id)).toEqual(ref.map((e) => e.id));
        optHash.update(`${caseIdx}:${got.map((e) => e.id).join(",")}\n`);
        refHash.update(`${caseIdx}:${ref.map((e) => e.id).join(",")}\n`);
        caseIdx++;
      }
    }
    expect(optHash.digest("hex")).toBe(refHash.digest("hex"));

    // Returned containers must be isolated fresh copies (mutations cannot poison WeakMap cache)
    const firstSlice = filterAtlasEntries(atlas.entries, {
      topic: "all",
      month: null,
      platform: "all",
      query: "",
      includeOutlier: false,
      sort: "oldest",
    });
    firstSlice.reverse();
    firstSlice.pop();
    const secondSlice = filterAtlasEntries(atlas.entries, {
      topic: "all",
      month: null,
      platform: "all",
      query: "",
      includeOutlier: false,
      sort: "oldest",
    });
    expect(secondSlice).toHaveLength(581);
    expect(secondSlice[0]?.id).toBe(atlas.entries[0]?.id);

    const bd = computeAtlasSourceBreakdown(atlas.entries, false);
    bd.bitcointalk = -1;
    expect(computeAtlasSourceBreakdown(atlas.entries, false).bitcointalk).toBe(539);

    // Prototype keys in topic filter or entry topics must never crash or match consensus-pow
    expect(
      filterAtlasEntries(atlas.entries, {
        topic: "toString" as AtlasTopicId,
        month: null,
        platform: "all",
        query: "",
        includeOutlier: true,
        sort: "oldest",
      })
    ).toEqual([]);
    const protoEntry: AtlasEntry = {
      ...atlas.entries[0]!,
      id: "proto-entry",
      topics: ["toString" as AtlasTopicId],
    };
    expect(
      filterAtlasEntries([protoEntry], {
        topic: "consensus-pow",
        month: null,
        platform: "all",
        query: "",
        includeOutlier: true,
        sort: "oldest",
      })
    ).toEqual([]);

    // WeakMap cache must invalidate on middle-element replacement and in-place entry mutation
    const midArr = atlas.entries.slice(0, 5).map((e) => ({
      ...e,
      topics: [...e.topics],
      matchedTerms: [...e.matchedTerms],
    }));
    filterAtlasEntries(midArr, {
      topic: "all",
      month: null,
      platform: "all",
      query: "initial",
      includeOutlier: true,
      sort: "oldest",
    });
    computeAtlasSourceBreakdown(midArr, false);
    midArr[2] = {
      ...midArr[2]!,
      sourcePlatform: "email",
      threadTitle: "xyzzy_unique_mutated_mid",
      disputedOutlier: true,
      timestampUtc: "2008-01-01T00:00:00Z",
    };
    expect(
      filterAtlasEntries(midArr, {
        topic: "all",
        month: null,
        platform: "all",
        query: "xyzzy_unique_mutated_mid",
        includeOutlier: true,
        sort: "oldest",
      }).map((e) => e.id)
    ).toEqual([midArr[2]!.id]);
    expect(
      filterAtlasEntries(midArr, {
        topic: "all",
        month: null,
        platform: "all",
        query: "",
        includeOutlier: true,
        sort: "oldest",
      })[0]?.id
    ).toBe(midArr[2]!.id);
    expect(computeAtlasSourceBreakdown(midArr, false).email).toBe(
      midArr.filter((e) => !e.disputedOutlier && e.sourcePlatform === "email")
        .length
    );

    midArr[0]!.threadTitle = "xyzzy_inplace_prop";
    midArr[0]!.topics.push("privacy");
    expect(
      filterAtlasEntries(midArr, {
        topic: "all",
        month: null,
        platform: "all",
        query: "xyzzy_inplace_prop",
        includeOutlier: true,
        sort: "oldest",
      }).map((e) => e.id)
    ).toEqual([midArr[0]!.id]);
    expect(
      filterAtlasEntries(midArr, {
        topic: "privacy",
        month: null,
        platform: "all",
        query: "",
        includeOutlier: true,
        sort: "oldest",
      }).some((e) => e.id === midArr[0]!.id)
    ).toBe(true);

    // Unsorted entries with equal timestamps must preserve deterministic id ASC tie-breaking
    const base = atlas.entries[0]!;
    const tieEntries: AtlasEntry[] = [
      { ...base, id: "z-same-ts", timestampUtc: "2010-07-01T00:00:00Z", featured: false },
      { ...base, id: "a-same-ts", timestampUtc: "2010-07-01T00:00:00Z", featured: false },
      { ...base, id: "m-earlier", timestampUtc: "2009-01-03T18:15:05Z", featured: true },
    ];
    for (const sort of sorts) {
      const opts: AtlasFilterOptions = {
        topic: "all",
        month: null,
        platform: "all",
        query: "",
        includeOutlier: true,
        sort,
      };
      expect(filterAtlasEntries(tieEntries, opts).map((e) => e.id)).toEqual(
        referenceFilter(tieEntries, opts).map((e) => e.id)
      );
    }
  });

  it("exits non-zero on --check drift and rejects poisoned archive sourceUrl in isolated sandbox", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-cli-test-"));
    try {
      const tmpScriptsDir = path.join(tmpDir, "scripts");
      const tmpDataDir = path.join(tmpDir, "client/public/data");
      fs.mkdirSync(tmpScriptsDir, { recursive: true });
      fs.mkdirSync(tmpDataDir, { recursive: true });
      const tmpIndexer = path.join(tmpScriptsDir, "build-topic-atlas.mjs");
      fs.copyFileSync(INDEXER_SCRIPT, tmpIndexer);

      const sampleArchive = {
        version: 1,
        items: archive.items.slice(0, 5),
      };
      fs.writeFileSync(
        path.join(tmpDataDir, "satoshi-archive.json"),
        JSON.stringify(sampleArchive),
        "utf8"
      );

      // Build valid output first, then verify --check passes
      const buildRes = spawnSync(process.execPath, [tmpIndexer], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(buildRes.status).toBe(0);

      const okCheck = spawnSync(process.execPath, [tmpIndexer, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(okCheck.status).toBe(0);

      // Introduce drift and assert --check fails non-zero
      const outFile = path.join(tmpDataDir, "satoshi-topic-atlas.json");
      fs.writeFileSync(
        outFile,
        fs.readFileSync(outFile, "utf8").replace('"version": 1', '"version": 2'),
        "utf8"
      );
      const driftCheck = spawnSync(process.execPath, [tmpIndexer, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(driftCheck.status).not.toBe(0);

      // Poison sourceUrl with control char / unicode whitespace / port :0 and assert rejection
      for (const badUrl of [
        "https://bitcointalk.org/index.php?topic=1\n",
        "\u00a0https://bitcointalk.org/index.php?topic=1",
        "https://bitcointalk.org:0/index.php?topic=1",
        "https://bitcointalk.org\\evil",
      ]) {
        const poisoned = {
          version: 1,
          items: [
            {
              ...archive.items.find((i) => i.isSatoshi)!,
              sourceUrl: badUrl,
            },
          ],
        };
        fs.writeFileSync(
          path.join(tmpDataDir, "satoshi-archive.json"),
          JSON.stringify(poisoned),
          "utf8"
        );
        const failRes = spawnSync(process.execPath, [tmpIndexer], {
          cwd: tmpDir,
          encoding: "utf8",
        });
        expect(
          failRes.status,
          `Indexer must reject unsafe sourceUrl ${JSON.stringify(badUrl)}`
        ).not.toBe(0);
      }
      // Reject duplicate IDs, non-boolean disputedOutlier, and non-2008..2010 verified dates
      const firstSatoshi = archive.items.find((i) => i.isSatoshi && !i.disputedOutlier)!;
      const badPayloads = [
        {
          name: "duplicate id",
          items: [firstSatoshi, { ...firstSatoshi }],
        },
        {
          name: "non-boolean disputedOutlier",
          items: [{ ...firstSatoshi, disputedOutlier: "false" }],
        },
        {
          name: "2014 date marked non-disputed",
          items: [
            {
              ...firstSatoshi,
              timestampUtc: "2014-03-07T01:17:00Z",
              disputedOutlier: false,
            },
          ],
        },
        {
          name: "null id / malformed item",
          items: [{ ...firstSatoshi, id: null }],
        },
      ];
      for (const bad of badPayloads) {
        fs.writeFileSync(
          path.join(tmpDataDir, "satoshi-archive.json"),
          JSON.stringify({ version: 1, items: bad.items }),
          "utf8"
        );
        const failRes = spawnSync(process.execPath, [tmpIndexer], {
          cwd: tmpDir,
          encoding: "utf8",
        });
        expect(
          failRes.status,
          `Indexer must reject malformed payload: ${bad.name}`
        ).not.toBe(0);
      }

      // Raw quotes in sourceUrl must never pass unescaped into generated output
      fs.writeFileSync(
        path.join(tmpDataDir, "satoshi-archive.json"),
        JSON.stringify({
          version: 1,
          items: [
            {
              ...firstSatoshi,
              sourceUrl: 'https://ok.example/" onmouseover="alert(1)',
            },
          ],
        }),
        "utf8"
      );
      const quoteRes = spawnSync(process.execPath, [tmpIndexer], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      if (quoteRes.status === 0) {
        const emitted = fs.readFileSync(outFile, "utf8");
        expect(emitted).not.toContain('onmouseover="');
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("verifies TOPIC_RULES ASCII /gi equivalence, <=96 rule bound, and bit-exact oracle match (Astra P1-2/P1-3/P2-2)", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-oracle-test-"));
    try {
      const modPath = path.join(tmpDir, "indexer.mjs");
      const src = fs
        .readFileSync(INDEXER_SCRIPT, "utf8")
        .replace(
          /\nmain\(\);\s*$/,
          "\nexport { classifyEntry, stripQuoteLines, TOPIC_RULES, CORE_TOPICS, SCORE_THRESHOLD, ARCHIVE_TAG_TOPIC_MAP };\n"
        );
      fs.writeFileSync(modPath, src, "utf8");
      const mod = await import(modPath);

      let totalRules = 0;
      for (const [, rules] of mod.TOPIC_RULES) {
        for (const [label, regex] of rules) {
          totalRules += 1;
          expect(regex.flags, `Rule ${label} must use /gi`).toBe("gi");
          expect(
            /[^\x00-\x7f]/.test(regex.source),
            `Rule ${label} must stay ASCII-only for pre-lowercased equivalence`
          ).toBe(false);
        }
      }
      expect(totalRules).toBeLessThanOrEqual(96);

      const oracleClassify = (
        entry: { threadTitle?: string; tags?: string[] },
        ownBody: string
      ) => {
        const text = `${entry.threadTitle || ""}\n${ownBody}`;
        const scores = new Map<string, number>();
        const termWeights = new Map<string, number>();
        for (const topic of mod.CORE_TOPICS) {
          let score = 0;
          for (const [label, regex, weight] of mod.TOPIC_RULES.get(topic)) {
            const re = new RegExp(regex.source, regex.flags);
            let hits = 0;
            let m;
            while ((m = re.exec(text)) !== null) {
              hits += 1;
              if (hits === 3) break;
              if (m[0].length === 0) re.lastIndex += 1;
            }
            if (hits > 0) {
              score += hits * weight;
              termWeights.set(
                label,
                Math.max(termWeights.get(label) || 0, weight)
              );
            }
          }
          if (score > 0) scores.set(topic, score);
        }
        for (const tag of entry.tags || []) {
          const mapped = mod.ARCHIVE_TAG_TOPIC_MAP.get(tag);
          if (mapped) {
            const topic = mod.CORE_TOPICS[mapped[0]];
            scores.set(topic, (scores.get(topic) || 0) + 3.5);
            termWeights.set(
              mapped[1],
              Math.max(termWeights.get(mapped[1]) || 0, 3.5)
            );
          }
        }
        const topics: string[] = [];
        let primaryTopic = "general";
        let primaryScore = 0;
        for (const topic of mod.CORE_TOPICS) {
          const score = scores.get(topic) || 0;
          if (score >= mod.SCORE_THRESHOLD) {
            topics.push(topic);
            if (score > primaryScore) {
              primaryScore = score;
              primaryTopic = topic;
            }
          }
        }
        if (topics.length === 0) topics.push("general");
        const matchedTerms = Array.from(termWeights.entries())
          .sort((a, b) =>
            b[1] !== a[1] ? b[1] - a[1] : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
          )
          .slice(0, 4)
          .map(([term]) => term);
        return { topics, primaryTopic, matchedTerms };
      };

      const advCases = [
        { threadTitle: "Configure Script", tags: [] },
        { threadTitle: "bitcoin SCRIPT", tags: ["__proto__"] },
        { threadTitle: "1\u00a0MB block\nchain", tags: ["spv"] },
        { threadTitle: "SPV\u212a \u017fcript", tags: [] },
        { threadTitle: "QUANTUM SHA-256", tags: ["quantum"] },
        { threadTitle: "reorgconnectblock", tags: [] },
      ];
      for (const tc of advCases) {
        expect(mod.classifyEntry(tc, tc.threadTitle)).toEqual(
          oracleClassify(tc, tc.threadTitle)
        );
      }

      for (const item of archive.items) {
        if (!item.isSatoshi) continue;
        const ownBody = mod.stripQuoteLines(item.text);
        expect(
          mod.classifyEntry(item, ownBody),
          `Oracle mismatch on ${item.id}`
        ).toEqual(oracleClassify(item, ownBody));
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("rejects malformed atlas payloads lacking stats or invalid entries in loadTopicAtlas", async () => {
    resetTopicAtlasCacheForTest();
    const badPayloads = [
      { version: 1, entries: [], timeline: [] },
      {
        version: 1,
        stats: atlas.stats,
        entries: [null],
        timeline: [],
      },
    ];
    for (const payload of badPayloads) {
      resetTopicAtlasCacheForTest();
      const malformedFetcher = async () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      await expect(
        loadTopicAtlas(malformedFetcher as typeof fetch)
      ).rejects.toThrow(/Invalid satoshi-topic-atlas\.json schema/i);
    }
    resetTopicAtlasCacheForTest();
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

  it("backs 100% of citations with verbatim non-quoted Satoshi text & exact UTC timestamps", () => {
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

        const ownBody = stripQuoteLines(entry!.text);
        const normalizedQuote = normalizeWs(cite.exactQuote);
        expect(
          ownBody.includes(normalizedQuote),
          `Quote in ${myth.id} (${cite.archiveId}) is not in Satoshi's own non-quoted text:\n"${normalizedQuote}"`
        ).toBe(true);

        expect(RAW_HTML_OR_XSS_RE.test(cite.exactQuote)).toBe(false);
        expect(RAW_HTML_OR_XSS_RE.test(cite.contextNote.zh)).toBe(false);
        expect(RAW_HTML_OR_XSS_RE.test(cite.contextNote.en)).toBe(false);
      }
    }
  });
});

describe("URL sanitization, a11y, ZH/EN parity & SSR render XSS safety", () => {
  it("blocks dangerous URL schemes, control chars, unicode whitespace, bidi, encoded controls, and :0 ports", () => {
    expect(sanitizeExternalHttpUrl("https://bitcointalk.org/index.php?topic=202")).toBe(
      "https://bitcointalk.org/index.php?topic=202"
    );
    const badUrls = [
      "javascript:alert(1)",
      "javascript://example.com/alert(1)",
      "JaVaScRiPt:alert(1)",
      "vbscript:msgbox(1)",
      "ftp://example.com/satoshi.txt",
      "data:text/html,<script>alert(1)</script>",
      "DATA:text/html,<script>alert(1)</script>",
      "https://user:pass@example.com",
      "https://example.com\\evil",
      "\nhttps://bitcointalk.org/index.php?topic=202",
      "\thttps://bitcointalk.org/index.php?topic=202",
      "https://bitcointalk.org/index.php?topic=202\r",
      "\u00a0https://bitcointalk.org/index.php?topic=202",
      "\u3000https://bitcointalk.org/index.php?topic=202",
      "https://bitcointalk.org/\u00a0evil",
      "https://bitcointalk.org/\u202eevil",
      "\ufeffhttps://bitcointalk.org/index.php?topic=202",
      "https://bitcointalk.org/\u200bevil",
      "https://bitcointalk.org/\u0085evil",
      "https://bitcointalk.org/%0d%0aSet-Cookie:a=b",
      "https://bitcointalk.org/%00",
      "https://bitcointalk.org/%E2%80%AE",
      "https://bitcointalk.org:0/index.php?topic=202",
    ];
    for (const bad of badUrls) {
      expect(
        sanitizeExternalHttpUrl(bad),
        `Must reject unsafe URL ${JSON.stringify(bad)}`
      ).toBeNull();
    }
  });

  it("renders both components cleanly under SSR with a11y landmarks, ZH/EN parity, and zero XSS", () => {
    const zhAtlasHtml = renderToStaticMarkup(
      React.createElement(SatoshiTopicAtlas, { lang: "zh" })
    );
    expect(zhAtlasHtml).toContain('id="atlas"');
    expect(zhAtlasHtml).toContain('aria-pressed="true"');
    expect(zhAtlasHtml).not.toMatch(/<script\b/i);

    const enAtlasHtml = renderToStaticMarkup(
      React.createElement(SatoshiTopicAtlas, { lang: "en" })
    );
    expect(enAtlasHtml).toContain('id="atlas"');
    expect(enAtlasHtml).not.toMatch(/[\u4e00-\u9fff]/);

    const zhMythsHtml = renderToStaticMarkup(
      React.createElement(MythBusterScorecard, { lang: "zh" })
    );
    expect(zhMythsHtml).toContain('id="myths"');
    expect(zhMythsHtml).toContain('role="progressbar"');
    expect(zhMythsHtml).toContain('aria-expanded="true"');
    expect(zhMythsHtml).toContain('aria-pressed="true"');
    expect(zhMythsHtml).not.toContain("Satoshi ·");
    expect(zhMythsHtml).not.toMatch(/<script\b/i);
    expect(zhMythsHtml).not.toMatch(/\bonerror=/i);

    const enMythsHtml = renderToStaticMarkup(
      React.createElement(MythBusterScorecard, { lang: "en" })
    );
    expect(enMythsHtml).toContain('id="myths"');
    expect(enMythsHtml).not.toMatch(/[\u4e00-\u9fff]/);
  });
});
