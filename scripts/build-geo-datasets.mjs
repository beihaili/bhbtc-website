#!/usr/bin/env node
/**
 * Deterministic generator & verifier for primary-source GEO citation datasets:
 *   - client/public/data/whitepapers.json
 *   - client/public/data/whitepapers.csv
 *   - client/public/data/satoshi-archive-index.json
 *   - client/public/data/satoshi-archive-index.csv
 *
 * Reads client/public/data/satoshi-archive.json and
 * client/public/data/satoshi-topic-atlas.json and emits byte-exact JSON/CSV
 * metadata indexes with ZERO re-hosted third-party scans or copyrighted PDFs.
 *
 * Usage:
 *   node scripts/build-geo-datasets.mjs
 *   node scripts/build-geo-datasets.mjs --check
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(REPO_ROOT, "client/public/data");
const ARCHIVE_PATH = path.join(DATA_DIR, "satoshi-archive.json");
const ATLAS_PATH = path.join(DATA_DIR, "satoshi-topic-atlas.json");

const WHITEPAPERS_JSON_PATH = path.join(DATA_DIR, "whitepapers.json");
const WHITEPAPERS_CSV_PATH = path.join(DATA_DIR, "whitepapers.csv");
const ARCHIVE_INDEX_JSON_PATH = path.join(DATA_DIR, "satoshi-archive-index.json");
const ARCHIVE_INDEX_CSV_PATH = path.join(DATA_DIR, "satoshi-archive-index.csv");

const CHECK_MODE = process.argv.includes("--check");
const VERIFIED_AT_UTC = "2026-12-26T00:00:00Z";
const INDEX_LICENSE = "CC BY 4.0";

const DISALLOWED_URL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\\]/;
const CSV_FORMULA_PREFIX_RE =
  /^[\u0000-\u0020\u0085\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f\u3000\ufeff]*[=+\-@|\uff1d\uff0b\uff0d\uff20\uff5c]/;

function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function compareCodeUnits(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertSafeHttpUrl(rawUrl, label) {
  if (typeof rawUrl !== "string" || DISALLOWED_URL_CHARS_RE.test(rawUrl)) {
    throw new Error(`Unsafe URL for ${label}`);
  }
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username ||
    parsed.password ||
    parsed.port === "0" ||
    !parsed.hostname
  ) {
    throw new Error(`Invalid HTTP(S) URL for ${label}: ${rawUrl}`);
  }
  return parsed.toString();
}

function csvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`Non-finite number in CSV cell: ${value}`);
    }
    return String(value);
  }
  const str = String(value);
  const safe = CSV_FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

function toCsv(columns, rows) {
  const lines = [columns.join(",")];
  for (const row of rows) {
    lines.push(columns.map((col) => csvCell(row[col])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

const WHITEPAPER_COLUMNS = [
  "stage_id",
  "stage_order",
  "label",
  "title_at_stage",
  "timestamp_utc",
  "timestamp_basis",
  "page_count",
  "size_bytes",
  "sha256",
  "md5",
  "contact_email_in_record",
  "section_6_fee_note",
  "source_url",
  "corroborating_url",
  "redistribution_status",
  "license_note",
];

function buildWhitepapersDataset() {
  const stages = [
    {
      stage_id: "oct-2008-announcement",
      stage_order: 1,
      label: "Oct 2008 Announcement",
      title_at_stage: "Bitcoin: A Peer-to-Peer Electronic Cash System",
      timestamp_utc: "2008-10-31T18:10:00Z",
      timestamp_basis: "Cryptography mailing list email Date header (email-1)",
      page_count: null,
      size_bytes: null,
      sha256: null,
      md5: null,
      contact_email_in_record: "satoshi@vistomail.com",
      section_6_fee_note:
        "Email announcement links http://www.bitcoin.org/bitcoin.pdf without attaching a fixed PDF binary; surviving early PDF hash is recorded under witness_copies (StealthMonger).",
      source_url:
        "https://www.metzdowd.com/pipermail/cryptography/2008-October/014810.html",
      corroborating_url: "https://bhbtc.xyz/q/email-1",
      redistribution_status: "indexed-link-only",
      license_note:
        "Index metadata CC BY 4.0; linked mailing-list post remains at metzdowd.com and is not re-hosted here.",
    },
    {
      stage_id: "nov-2008-early",
      stage_order: 2,
      label: "Nov 2008 Early Revision (Bohm NB1)",
      title_at_stage: "Bitcoin: A Peer-to-Peer Electronic Cash System",
      timestamp_utc: "2008-11-11T16:00:34Z",
      timestamp_basis: "PDF CreationDate D:20081111080034-08'00' (COPA Exhibit NB1)",
      page_count: 9,
      size_bytes: 184366,
      sha256:
        "e6cc7c952c688b234f9872c3e2f50060ae6556fd27925cba503c6460048e50a9",
      md5: null,
      contact_email_in_record: "satoshi@vistomail.com",
      section_6_fee_note:
        "Adds the Section 6 transaction fee transition paragraph absent from the 8-page StealthMonger copy (Oct 3, 2008 metadata / Nov 2, 2008 download).",
      source_url:
        "https://github.com/NicholasBohm/Emails/blob/main/bitcoin-nb1.pdf",
      corroborating_url:
        "https://bitcoindefense.org/assets/documents/Witness-Statement-of-Nicholas-Bohm.pdf",
      redistribution_status: "indexed-link-only-no-rehost",
      license_note:
        "Index metadata CC BY 4.0; third-party court exhibit / archival PDF is NOT re-hosted here.",
    },
    {
      stage_id: "mar-2009-export",
      stage_order: 3,
      label: "Mar 2009 SourceForge Export",
      title_at_stage: "Bitcoin: A Peer-to-Peer Electronic Cash System",
      timestamp_utc: "2009-03-24T17:50:18Z",
      timestamp_basis:
        "Wayback SourceForge RSS pubDate Tue, 24 Mar 2009 17:50:18 +0000 (sf-file-id 1602398)",
      page_count: 9,
      size_bytes: 184292,
      sha256:
        "b1674191a88ec5cdd733e4240a81803105dc412d6c6708d53ab94fc248f4f553",
      md5: "d56d71ecadf2137be09d8b1d35c6c042",
      contact_email_in_record: "satoshin@gmx.com",
      section_6_fee_note:
        "SourceForge RSS filesize (184292) and MD5 (d56d71ecadf2137be09d8b1d35c6c042) match bitcoin.org/bitcoin.pdf byte-for-byte.",
      source_url:
        "https://web.archive.org/web/20091128203045if_/http://sourceforge.net:80/api/file/index/project-id/244765/rss",
      corroborating_url: "https://satoshitimes.com/whitepapers/",
      redistribution_status: "indexed-link-only-no-rehost",
      license_note:
        "Index metadata CC BY 4.0; archived SourceForge RSS record is linked only and not re-hosted here.",
    },
    {
      stage_id: "bitcoin-org-canonical",
      stage_order: 4,
      label: "bitcoin.org Canonical PDF",
      title_at_stage: "Bitcoin: A Peer-to-Peer Electronic Cash System",
      timestamp_utc: "2009-03-24T17:33:15Z",
      timestamp_basis: "PDF CreationDate D:20090324113315-06'00' (live bitcoin.org PDF)",
      page_count: 9,
      size_bytes: 184292,
      sha256:
        "b1674191a88ec5cdd733e4240a81803105dc412d6c6708d53ab94fc248f4f553",
      md5: "d56d71ecadf2137be09d8b1d35c6c042",
      contact_email_in_record: "satoshin@gmx.com",
      section_6_fee_note:
        "Revises Section 6 fee paragraph to conditional wording and adjusts abstract and Section 8 SPV wording (~53 word edits vs Bohm NB1).",
      source_url: "https://bitcoin.org/bitcoin.pdf",
      corroborating_url: "https://thebitcoinwhitepapers.com/",
      redistribution_status: "indexed-link-only-no-rehost",
      license_note:
        "Index metadata CC BY 4.0; canonical PDF is fetched/linked directly at bitcoin.org and is NOT re-hosted here.",
    },
  ];

  const witnessCopies = [
    {
      copy_id: "aug-2008-private-draft",
      label: "Aug 2008 Private Draft (PDF lost; email abstract survives)",
      title_at_stage: "Electronic Cash Without a Trusted Third Party",
      timestamp_utc: "2008-08-20T00:00:00Z",
      timestamp_note: "Correspondence window 2008-08-20 to 2008-08-22 (Adam Back / Wei Dai)",
      page_count: null,
      size_bytes: null,
      sha256: null,
      source_url:
        "https://s3.documentcloud.org/documents/24439625/adam-back-exhibit-ab1-1.pdf",
      corroborating_url: "https://gwern.net/doc/bitcoin/2008-nakamoto#emails",
      redistribution_status: "indexed-link-only-no-rehost",
    },
    {
      copy_id: "oct-2008-stealthmonger-8p",
      label: "Oct 3, 2008 PDF / Nov 2, 2008 Local Download (StealthMonger 8-page copy)",
      title_at_stage: "Bitcoin: A Peer-to-Peer Electronic Cash System",
      timestamp_utc: "2008-10-03T20:49:58Z",
      timestamp_note:
        "PDF CreationDate D:20081003134958-07'00'; preserved with local file date 2008-11-02 by StealthMonger (disclosed Jan 2015)",
      page_count: 8,
      size_bytes: 183697,
      sha256:
        "427c63b364c6db914cf23072a09ffd53ee078397b7c6ab2d604e12865a982faa",
      source_url:
        "https://gwern.net/doc/bitcoin/2008-10-03-nakamoto-bitcoindraft.pdf",
      corroborating_url:
        "https://www.metzdowd.com/pipermail/cryptography/2015-January/024438.html",
      redistribution_status: "indexed-link-only-no-rehost",
    },
  ];

  for (const s of stages) {
    assertSafeHttpUrl(s.source_url, `${s.stage_id}.source_url`);
    assertSafeHttpUrl(s.corroborating_url, `${s.stage_id}.corroborating_url`);
  }
  for (const w of witnessCopies) {
    assertSafeHttpUrl(w.source_url, `${w.copy_id}.source_url`);
    assertSafeHttpUrl(w.corroborating_url, `${w.copy_id}.corroborating_url`);
  }

  return {
    schema_version: "1.0.0",
    generated_by: "scripts/build-geo-datasets.mjs",
    verified_at_utc: VERIFIED_AT_UTC,
    index_license: INDEX_LICENSE,
    redistribution_policy:
      "Metadata index only. Third-party PDFs, scans, and court exhibits are NOT re-hosted in this repository; each row links directly to the existing public source.",
    methodology_note:
      "Hashes, byte lengths, page counts, and PDF CreationDate values for the three surviving PDFs (StealthMonger 8p, Bohm NB1 9p, bitcoin.org canonical 9p) were computed directly from the linked public files on 2026-12-26. This dataset makes no identity claim about Satoshi Nakamoto.",
    stage_count: stages.length,
    stages,
    witness_copies: witnessCopies,
  };
}

const ARCHIVE_INDEX_COLUMNS = [
  "id",
  "timestamp_utc",
  "bitcoin_day",
  "source_platform",
  "title",
  "primary_topic",
  "topics",
  "disputed_outlier",
  "source_url",
  "content_sha256",
  "license",
  "redistribution_status",
];

function buildArchiveIndexDataset(archiveRaw, atlasRaw) {
  const archive = JSON.parse(archiveRaw);
  const atlas = JSON.parse(atlasRaw);
  if (!archive || !Array.isArray(archive.items)) {
    throw new Error("Invalid satoshi-archive.json schema");
  }
  if (!atlas || !Array.isArray(atlas.entries)) {
    throw new Error("Invalid satoshi-topic-atlas.json schema");
  }

  const archiveSatoshiById = new Map();
  for (const item of archive.items) {
    if (item && item.isSatoshi === true) {
      archiveSatoshiById.set(item.id, item);
    }
  }

  if (archiveSatoshiById.size !== atlas.entries.length) {
    throw new Error(
      `Archive/atlas count mismatch: archive=${archiveSatoshiById.size}, atlas=${atlas.entries.length}`
    );
  }

  const orderedAtlas = atlas.entries
    .slice()
    .sort((a, b) =>
      a.timestampUtc < b.timestampUtc
        ? -1
        : a.timestampUtc > b.timestampUtc
          ? 1
          : compareCodeUnits(a.id, b.id)
    );

  const sourceBreakdown = { bitcointalk: 0, p2pfoundation: 0, email: 0 };
  let verifiedCount = 0;
  let disputedCount = 0;

  const entries = orderedAtlas.map((atlasEntry) => {
    const src = archiveSatoshiById.get(atlasEntry.id);
    if (!src) {
      throw new Error(`Missing satoshi-archive item for atlas entry ${atlasEntry.id}`);
    }
    const sourceUrl = assertSafeHttpUrl(src.sourceUrl, atlasEntry.id);
    const normalizedText = String(src.text).replaceAll("\r\n", "\n");
    const contentSha256 = sha256Hex(Buffer.from(normalizedText, "utf8"));
    const disputed = Boolean(src.disputedOutlier);
    if (disputed) disputedCount += 1;
    else verifiedCount += 1;
    if (
      src.sourcePlatform === "bitcointalk" ||
      src.sourcePlatform === "p2pfoundation" ||
      src.sourcePlatform === "email"
    ) {
      sourceBreakdown[src.sourcePlatform] += 1;
    }

    return {
      id: src.id,
      timestamp_utc: src.timestampUtc,
      bitcoin_day: src.bitcoinDay,
      source_platform: src.sourcePlatform,
      title: src.threadTitle,
      primary_topic: atlasEntry.primaryTopic,
      topics: atlasEntry.topics.slice(),
      disputed_outlier: disputed,
      source_url: sourceUrl,
      content_sha256: contentSha256,
      license:
        "CC BY 4.0 (index metadata); linked primary source retains original public provenance",
      redistribution_status: disputed
        ? "disputed-outlier-indexed-link-only"
        : "indexed-link-only",
    };
  });

  const csvRows = entries.map((e) => ({
    ...e,
    topics: e.topics.join(";"),
  }));

  return {
    jsonObj: {
      schema_version: "1.0.0",
      generated_by: "scripts/build-geo-datasets.mjs",
      verified_at_utc: VERIFIED_AT_UTC,
      source_datasets: {
        archive: "satoshi-archive.json",
        archive_sha256: sha256Hex(archiveRaw),
        atlas: "satoshi-topic-atlas.json",
        atlas_sha256: sha256Hex(atlasRaw),
      },
      hash_method: "sha256(utf8(item.text.replace(/\\r\\n/g, '\\n')))",
      index_license: INDEX_LICENSE,
      redistribution_policy:
        "Metadata index only (canonical UTC timestamps, titles, topic tags, primary source URLs, deterministic SHA-256 content hashes, and license/provenance labels). No copyrighted third-party scans are re-hosted. This dataset makes no identity claim about Satoshi Nakamoto.",
      counts: {
        total_entries: entries.length,
        verified_2008_2010: verifiedCount,
        disputed_outlier_2014: disputedCount,
        source_breakdown: sourceBreakdown,
      },
      entries,
    },
    csvRows,
  };
}

function writeOrCheck(filePath, content) {
  if (CHECK_MODE) {
    let existing;
    try {
      existing = fs.readFileSync(filePath, "utf8");
    } catch (err) {
      if (err && err.code === "ENOENT") {
        console.error(`[build-geo-datasets] Missing ${filePath}`);
        process.exit(1);
      }
      throw err;
    }
    if (existing !== content) {
      console.error(
        `[build-geo-datasets] Output drift detected in ${filePath}. Re-run node scripts/build-geo-datasets.mjs`
      );
      process.exit(1);
    }
    return;
  }
  fs.writeFileSync(filePath, content, "utf8");
}

function main() {
  const archiveRaw = fs.readFileSync(ARCHIVE_PATH, "utf8");
  const atlasRaw = fs.readFileSync(ATLAS_PATH, "utf8");

  const whitepapers = buildWhitepapersDataset();
  const whitepapersJson = `${JSON.stringify(whitepapers, null, 2)}\n`;
  const whitepapersCsv = toCsv(WHITEPAPER_COLUMNS, whitepapers.stages);

  const { jsonObj: archiveIndex, csvRows } = buildArchiveIndexDataset(
    archiveRaw,
    atlasRaw
  );
  const archiveIndexJson = `${JSON.stringify(archiveIndex, null, 2)}\n`;
  const archiveIndexCsv = toCsv(ARCHIVE_INDEX_COLUMNS, csvRows);

  writeOrCheck(WHITEPAPERS_JSON_PATH, whitepapersJson);
  writeOrCheck(WHITEPAPERS_CSV_PATH, whitepapersCsv);
  writeOrCheck(ARCHIVE_INDEX_JSON_PATH, archiveIndexJson);
  writeOrCheck(ARCHIVE_INDEX_CSV_PATH, archiveIndexCsv);

  const summary = `4 whitepaper stages, ${archiveIndex.counts.total_entries} archive entries (${archiveIndex.counts.verified_2008_2010} verified + ${archiveIndex.counts.disputed_outlier_2014} outlier)`;
  if (CHECK_MODE) {
    console.log(`[build-geo-datasets] OK (${summary}, deterministic match).`);
  } else {
    console.log(
      `[build-geo-datasets] Wrote 4 datasets (${summary}): whitepapers.{json,csv} (${Buffer.byteLength(whitepapersJson)}B/${Buffer.byteLength(whitepapersCsv)}B), satoshi-archive-index.{json,csv} (${Buffer.byteLength(archiveIndexJson)}B/${Buffer.byteLength(archiveIndexCsv)}B).`
    );
  }
}

main();
