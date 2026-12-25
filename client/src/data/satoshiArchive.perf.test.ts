import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  type ArchiveDataset,
  type ArchiveEntry,
  type ArchiveFilterOptions,
  type ArchiveSentence,
  extractPrimaryAuthorExcerpt,
  filterArchiveItems,
  splitPostIntoSentences,
} from "./satoshiArchive";
import {
  cleanForumHtml,
  decodeHtmlEntities,
} from "../../../scripts/sync-archive.mjs";

const ARCHIVE_JSON_PATH = path.resolve(
  process.cwd(),
  "client/public/data/satoshi-archive.json"
);

function loadArchiveItems(): ArchiveEntry[] {
  const dataset = JSON.parse(
    fs.readFileSync(ARCHIVE_JSON_PATH, "utf8")
  ) as ArchiveDataset;
  return dataset.items;
}

const REF_ABBR_SET = new Set([
  "e.g.",
  "i.e.",
  "etc.",
  "vs.",
  "mr.",
  "mrs.",
  "ms.",
  "dr.",
  "prof.",
  "fig.",
  "no.",
  "approx.",
  "inc.",
  "ltd.",
  "jr.",
  "sr.",
  "st.",
]);

function refSplitParagraphSentences(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];

  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch !== "." && ch !== "?" && ch !== "!") continue;

    let end = i + 1;
    while (end < trimmed.length && /["')\]”]/.test(trimmed[end])) {
      end += 1;
    }

    if (end < trimmed.length && !/\s/.test(trimmed[end])) {
      continue;
    }

    if (ch === "." && (trimmed[i - 1] === "." || trimmed[i + 1] === ".")) {
      continue;
    }

    const beforePunct = trimmed.slice(start, i + 1);
    const lastTokenMatch = beforePunct.match(/(\S+)$/);
    const rawLastToken = lastTokenMatch ? lastTokenMatch[1] : "";
    const lastToken = rawLastToken.replace(/^["'(\[“]+/, "");
    const lowerToken = lastToken.toLowerCase();

    if (ch === ".") {
      if (REF_ABBR_SET.has(lowerToken)) continue;
      if (/^[A-Z]\.$/.test(lastToken)) continue;
      if (/^https?:\/\//i.test(lastToken)) continue;
    }

    let nextIdx = end;
    while (nextIdx < trimmed.length && /\s/.test(trimmed[nextIdx])) {
      nextIdx += 1;
    }

    const piece = trimmed.slice(start, end).trim();
    if (piece) {
      sentences.push(piece);
    }
    start = nextIdx;
    i = nextIdx - 1;
  }

  if (start < trimmed.length) {
    const rest = trimmed.slice(start).trim();
    if (rest) sentences.push(rest);
  }

  return sentences.length > 0 ? sentences : [trimmed];
}

function refSplitPostIntoSentences(text: string): ArchiveSentence[] {
  if (!text) return [];
  const normalized = text.replace(/\r\n?/g, "\n");
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const result: ArchiveSentence[] = [];
  let globalIndex = 0;

  paragraphs.forEach((rawParagraph, paragraphIndex) => {
    const lines = rawParagraph
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const allQuoted = lines.every((l) => l.startsWith(">"));

    if (allQuoted) {
      const stripped = lines
        .map((l) => l.replace(/^>+\s?/, "").trim())
        .filter(Boolean)
        .join(" ");
      if (!stripped) return;

      const isHeader =
        /^\[Quote from:.*\]$/i.test(stripped) || /^.+ wrote:$/i.test(stripped);

      if (isHeader) {
        result.push({
          index: globalIndex++,
          text: stripped.replace(/^\[|\]$/g, ""),
          isQuote: true,
          isQuoteHeader: true,
          paragraphIndex,
        });
        return;
      }

      for (const sent of refSplitParagraphSentences(stripped)) {
        result.push({
          index: globalIndex++,
          text: sent,
          isQuote: true,
          isQuoteHeader: false,
          paragraphIndex,
        });
      }
      return;
    }

    const nonQuoteLines = lines.filter((l) => !l.startsWith(">"));
    const joined = nonQuoteLines.join(" ").replace(/\s+/g, " ").trim();

    if (!joined) {
      const fallbackQuote = lines
        .map((l) => l.replace(/^>+\s*/, "").trim())
        .join(" ")
        .trim();
      if (fallbackQuote) {
        for (const sent of refSplitParagraphSentences(fallbackQuote)) {
          result.push({
            index: globalIndex++,
            text: sent,
            isQuote: true,
            isQuoteHeader: false,
            paragraphIndex,
          });
        }
      }
      return;
    }

    for (const sent of refSplitParagraphSentences(joined)) {
      result.push({
        index: globalIndex++,
        text: sent,
        isQuote: false,
        isQuoteHeader: false,
        paragraphIndex,
      });
    }
  });

  return result;
}

function refFilterArchiveItems(
  items: ArchiveEntry[],
  options: ArchiveFilterOptions
): ArchiveEntry[] {
  const normalizedQuery = options.query
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "")
    .trim()
    .slice(0, 200)
    .toLowerCase();
  const terms = normalizedQuery
    ? Array.from(new Set(normalizedQuery.split(/\s+/).filter(Boolean))).slice(0, 32)
    : [];

  return items
    .filter((item) => {
      if (options.filter === "satoshi" && !(item.isSatoshi && item.source === "bitcointalk")) {
        return false;
      }
      if (options.filter === "email" && item.source !== "email") {
        return false;
      }
      if (options.filter === "debates" && !item.isKeyDebate) {
        return false;
      }
      if (options.filter === "duels" && !item.duelPartnerId) {
        return false;
      }
      if (options.tag && (!Array.isArray(item.tags) || !item.tags.includes(options.tag))) {
        return false;
      }
      if (terms.length === 0) return true;
      const searchable = [
        item.id,
        item.author,
        item.sourcePlatform,
        item.threadTitle,
        item.timestampUtc,
        item.timestampBeijing,
        Array.isArray(item.tags) ? item.tags.join(" ") : "",
        item.text,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => searchable.includes(term));
    })
    .sort((a, b) => {
      if (normalizedQuery) {
        const aExact = (a.id ?? "").toLowerCase() === normalizedQuery ? 1 : 0;
        const bExact = (b.id ?? "").toLowerCase() === normalizedQuery ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        const aTitle = (a.threadTitle ?? "").toLowerCase().includes(normalizedQuery) ? 1 : 0;
        const bTitle = (b.threadTitle ?? "").toLowerCase().includes(normalizedQuery) ? 1 : 0;
        if (aTitle !== bTitle) return bTitle - aTitle;
      }
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.isSatoshi !== b.isSatoshi) return a.isSatoshi ? -1 : 1;
      return (a.timestampUtc ?? "").localeCompare(b.timestampUtc ?? "");
    });
}

describe("satoshiArchive perf equivalence invariants", () => {
  const items = loadArchiveItems();

  it("filterArchiveItems bigram Bloom filter & WeakMap cache match uncached reference 100%", () => {
    const queries: ArchiveFilterOptions[] = [
      { query: "", filter: "all", tag: null },
      { query: "a", filter: "all", tag: null },
      { query: "2", filter: "satoshi", tag: null },
      { query: "bitcoin proof work", filter: "all", tag: null },
      { query: "sha-256 quantum", filter: "satoshi", tag: "quantum" },
      { query: "topic202-msg2133", filter: "all", tag: null },
      { query: "wikileaks", filter: "debates", tag: null },
      { query: "finney", filter: "email", tag: null },
      { query: "lost coins donation", filter: "duels", tag: "lost-coins" },
      { query: "比特币", filter: "all", tag: null },
      { query: "nonexistent-term-xyz-999", filter: "all", tag: null },
    ];

    for (const opts of queries) {
      const got = filterArchiveItems(items, opts).map((x) => x.id);
      const ref = refFilterArchiveItems(items, opts).map((x) => x.id);
      expect(got).toEqual(ref);
    }
  });

  it("filterArchiveItems invalidates WeakMap cache on text/tag/in-place mutations and handles non-ISO timestamps", () => {
    const cloneA: ArchiveEntry = {
      ...items[0],
      id: "mut-a",
      featured: false,
      isSatoshi: true,
      timestampUtc: "2010-07-10A",
      tags: ["scaling"],
      text: "alpha original sentence",
    };
    const cloneB: ArchiveEntry = {
      ...items[1],
      id: "mut-b",
      featured: false,
      isSatoshi: true,
      timestampUtc: "2010-07-10b",
      tags: ["quantum"],
      text: "beta original sentence",
    };
    const pair = [cloneB, cloneA];

    // Non-ISO timestamps must fall back to localeCompare identically to reference
    expect(
      filterArchiveItems(pair, { query: "original", filter: "all", tag: null }).map((x) => x.id)
    ).toEqual(
      refFilterArchiveItems(pair, { query: "original", filter: "all", tag: null }).map((x) => x.id)
    );

    // Mutate text in place -> must reflect immediately
    cloneA.text = "gamma mutated payload";
    expect(
      filterArchiveItems(pair, { query: "gamma", filter: "all", tag: null }).map((x) => x.id)
    ).toEqual(["mut-a"]);
    expect(
      filterArchiveItems(pair, { query: "alpha", filter: "all", tag: null }).map((x) => x.id)
    ).toEqual([]);

    // Mutate tags array element in place (same array ref, same length!) -> must invalidate
    cloneA.tags[0] = "spv";
    expect(
      filterArchiveItems(pair, { query: "spv", filter: "all", tag: null }).map((x) => x.id)
    ).toEqual(["mut-a"]);
    expect(
      filterArchiveItems(pair, { query: "scaling", filter: "all", tag: null }).map((x) => x.id)
    ).toEqual([]);
  });

  it("splitPostIntoSentences and extractPrimaryAuthorExcerpt match reference across all archive items and edge cases", () => {
    for (const item of items) {
      expect(splitPostIntoSentences(item.text)).toEqual(
        refSplitPostIntoSentences(item.text)
      );
    }

    const edgeCases = [
      "See e.g. Mr. Nakamoto at https://bitcoin.org/v0.1.0 for U.S. notes... Next sentence! Really?",
      "> [Quote from: Hal on Jan 10, 2009]\n> First quoted line.\n\nMy direct reply here.",
      "> Hal wrote:\n> Nested quote.\n\n\n\nShort tail",
      "> only quote line 1\n> only quote line 2",
      "Version 0.3.10 released. Check Eq. 2 and Fig. 1 (approx. 10 min).",
    ];
    for (const sample of edgeCases) {
      expect(splitPostIntoSentences(sample)).toEqual(refSplitPostIntoSentences(sample));
    }

    const sampleItem = items[0];
    expect(extractPrimaryAuthorExcerpt(sampleItem, 120).length).toBeLessThanOrEqual(121);
  });

  it("sync-archive decodeHtmlEntities and cleanForumHtml preserve single-pass decoding and block structure", () => {
    expect(decodeHtmlEntities("&amp;#60;script&amp;gt; &quot;hi&quot; &#x41; &#66;")).toBe(
      "&#60;script&gt; \"hi\" A B"
    );
    expect(decodeHtmlEntities("plain ascii without entities")).toBe(
      "plain ascii without entities"
    );

    const html = [
      '<div class="quoteheader">Quote from: Satoshi on July 10, 2010</div>',
      '<div class="quote">Quoted line 1<br />Quoted &amp; line 2</div>',
      '<div class="codeheader">Code:</div>',
      '<div class="code">if (a &lt; b) return 1;</div>',
      'Visit <a href="https://bitcoin.org">Bitcoin</a> <img alt="smiley" src="s.gif" />   <br/>Done.',
    ].join("\n");
    const cleaned = cleanForumHtml(html);
    expect(cleaned).toContain("> [Quote from: Satoshi on July 10, 2010]");
    expect(cleaned).toContain("> Quoted line 1");
    expect(cleaned).toContain("> Quoted & line 2");
    expect(cleaned).toContain("Code:");
    expect(cleaned).toContain("if (a < b) return 1;");
    expect(cleaned).toContain("Visit Bitcoin");
    expect(cleaned).toContain("Done.");
  });
});
