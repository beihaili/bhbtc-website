#!/usr/bin/env node
/**
 * Deterministic generator & verifier for primary-source GEO citation datasets:
 *   - client/public/data/whitepapers.json
 *   - client/public/data/whitepapers.csv
 *   - client/public/data/satoshi-archive-index.json
 *   - client/public/data/satoshi-archive-index.csv
 *   - client/public/data/datapackage.json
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
const DATAPACKAGE_JSON_PATH = path.join(DATA_DIR, "datapackage.json");

const CHECK_MODE = process.argv.includes("--check");
const VERIFIED_AT_UTC = "2026-12-26T00:00:00Z";
const INDEX_LICENSE = "CC BY 4.0";
const INDEX_LICENSE_SPDX = "CC-BY-4.0";
const SITE_DATA_BASE_URL = "https://bhbtc.xyz/data";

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

const WHITEPAPER_SCHEMA_FIELDS = [
  { name: "stage_id", type: "string" },
  { name: "stage_order", type: "integer" },
  { name: "label", type: "string" },
  { name: "title_at_stage", type: "string" },
  { name: "timestamp_utc", type: "datetime" },
  { name: "timestamp_basis", type: "string" },
  { name: "page_count", type: "integer" },
  { name: "size_bytes", type: "integer" },
  { name: "sha256", type: "string" },
  { name: "md5", type: "string" },
  { name: "contact_email_in_record", type: "string" },
  { name: "section_6_fee_note", type: "string" },
  { name: "source_url", type: "string" },
  { name: "corroborating_url", type: "string" },
  { name: "redistribution_status", type: "string" },
  { name: "license_note", type: "string" },
];
const WHITEPAPER_COLUMNS = WHITEPAPER_SCHEMA_FIELDS.map((f) => f.name);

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

const ARCHIVE_INDEX_SCHEMA_FIELDS = [
  { name: "id", type: "string" },
  { name: "timestamp_utc", type: "datetime" },
  { name: "bitcoin_day", type: "integer" },
  { name: "source_platform", type: "string" },
  { name: "title", type: "string" },
  { name: "primary_topic", type: "string" },
  { name: "topics", type: "string" },
  { name: "disputed_outlier", type: "boolean" },
  { name: "source_url", type: "string" },
  { name: "content_sha256", type: "string" },
  { name: "license", type: "string" },
  { name: "redistribution_status", type: "string" },
];
const ARCHIVE_INDEX_COLUMNS = ARCHIVE_INDEX_SCHEMA_FIELDS.map((f) => f.name);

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

function buildDataPackage({
  whitepapers,
  whitepapersJson,
  whitepapersCsv,
  archiveIndex,
  archiveIndexJson,
  archiveIndexCsv,
}) {
  const sourceSni = {
    title: "Satoshi Nakamoto Institute (SNI) Complete Writings",
    path: "https://satoshi.nakamotoinstitute.org/",
  };
  const sourceBitcoinOrg = {
    title: "bitcoin.org Canonical Bitcoin Whitepaper",
    path: "https://bitcoin.org/bitcoin.pdf",
  };
  const sourceBitcoinYears = {
    title: "Bitcoin Years Open Data",
    path: "https://bitcoinyears.com/open-data/",
  };
  const sourceBitcoinTakeover = {
    title: "Bitcoin Takeover Satoshi Archive",
    path: "https://bitcoin-takeover.com/satoshi-archive/",
  };

  const allSources = [
    sourceSni,
    sourceBitcoinOrg,
    sourceBitcoinYears,
    sourceBitcoinTakeover,
  ];
  for (const src of allSources) {
    assertSafeHttpUrl(src.path, `datapackage.source:${src.title}`);
  }

  const ccBy40License = {
    name: INDEX_LICENSE_SPDX,
    title: "Creative Commons Attribution 4.0 International",
    path: assertSafeHttpUrl(
      "https://creativecommons.org/licenses/by/4.0/",
      "datapackage.license"
    ),
  };

  const makeResource = ({
    name,
    fileName,
    title,
    description,
    format,
    mediatype,
    content,
    rowCount,
    sources,
    schemaFields,
  }) => {
    const buf = Buffer.from(content, "utf8");
    const url = assertSafeHttpUrl(
      `${SITE_DATA_BASE_URL}/${fileName}`,
      `datapackage.resource:${fileName}`
    );
    const resource = {
      profile: format === "csv" ? "tabular-data-resource" : "data-resource",
      name,
      path: fileName,
      url,
      title,
      description,
      format,
      mediatype,
      encoding: "utf-8",
      bytes: buf.byteLength,
      hash: `sha256:${sha256Hex(buf)}`,
      row_count: rowCount,
      license: INDEX_LICENSE_SPDX,
      licenses: [ccBy40License],
      sources,
    };
    if (format === "csv" && schemaFields) {
      resource.dialect = {
        delimiter: ",",
        lineTerminator: "\n",
        quoteChar: '"',
        doubleQuote: true,
        header: true,
      };
      resource.schema = {
        fields: schemaFields.map((f) => ({ name: f.name, type: f.type })),
      };
    }
    return resource;
  };

  const resources = [
    makeResource({
      name: "whitepapers-json",
      fileName: "whitepapers.json",
      title: "Bitcoin Whitepaper Version History Index (JSON)",
      description:
        "Four documented Bitcoin whitepaper stages plus two witness copies with verified UTC timestamps, byte sizes, SHA-256/MD5 digests, and link-only provenance URLs.",
      format: "json",
      mediatype: "application/json",
      content: whitepapersJson,
      rowCount: whitepapers.stages.length,
      sources: [sourceBitcoinOrg, sourceBitcoinYears, sourceSni],
    }),
    makeResource({
      name: "whitepapers-csv",
      fileName: "whitepapers.csv",
      title: "Bitcoin Whitepaper Version History Index (CSV)",
      description:
        "RFC 4180 tabular export of the four documented Bitcoin whitepaper stages (link-only metadata, zero re-hosted PDFs).",
      format: "csv",
      mediatype: "text/csv",
      content: whitepapersCsv,
      rowCount: whitepapers.stages.length,
      sources: [sourceBitcoinOrg, sourceBitcoinYears, sourceSni],
      schemaFields: WHITEPAPER_SCHEMA_FIELDS,
    }),
    makeResource({
      name: "satoshi-archive-index-json",
      fileName: "satoshi-archive-index.json",
      title: "Satoshi Nakamoto Primary Archive Metadata Index (JSON)",
      description:
        "582 canonical Satoshi Nakamoto archive metadata records (581 verified 2008-2010 writings + 1 disputed 2014 outlier) with UTC timestamps, topic tags, primary source URLs, and deterministic content SHA-256 hashes.",
      format: "json",
      mediatype: "application/json",
      content: archiveIndexJson,
      rowCount: archiveIndex.entries.length,
      sources: [sourceSni, sourceBitcoinYears, sourceBitcoinTakeover],
    }),
    makeResource({
      name: "satoshi-archive-index-csv",
      fileName: "satoshi-archive-index.csv",
      title: "Satoshi Nakamoto Primary Archive Metadata Index (CSV)",
      description:
        "RFC 4180 tabular export of all 582 Satoshi Nakamoto archive metadata records with UTC timestamps, bitcoin_day offsets, source URLs, and content SHA-256 hashes.",
      format: "csv",
      mediatype: "text/csv",
      content: archiveIndexCsv,
      rowCount: archiveIndex.entries.length,
      sources: [sourceSni, sourceBitcoinYears, sourceBitcoinTakeover],
      schemaFields: ARCHIVE_INDEX_SCHEMA_FIELDS,
    }),
  ];

  return {
    $schema: "https://datapackage.org/profiles/2.0/datapackage.json",
    profile: "data-package",
    name: "bhbtc-satoshi-primary-source-index",
    id: assertSafeHttpUrl(
      `${SITE_DATA_BASE_URL}/datapackage.json`,
      "datapackage.id"
    ),
    title: "bhbtc.xyz Bitcoin Whitepaper & Satoshi Nakamoto Primary-Source Index",
    description:
      "Deterministic, link-only Frictionless Data Package indexing Bitcoin whitepaper versions (4 documented stages + 2 witness copies) and 2008-2010 Satoshi Nakamoto primary writings (581 verified + 1 disputed 2014 outlier = 582 entries) with canonical UTC timestamps, SHA-256 hashes, and primary-source provenance URLs. Index metadata is licensed CC-BY-4.0; no third-party scans or PDFs are re-hosted, and primary writings remain under their original authors and archives.",
    version: "1.0.0",
    created: VERIFIED_AT_UTC,
    homepage: assertSafeHttpUrl("https://bhbtc.xyz/", "datapackage.homepage"),
    generated_by: "scripts/build-geo-datasets.mjs",
    license: INDEX_LICENSE_SPDX,
    licenses: [ccBy40License],
    redistribution_policy:
      "Metadata index only (CC-BY-4.0). Third-party PDFs, scans, and primary texts remain at their original archives and are NOT re-hosted here. This dataset makes no identity claim about Satoshi Nakamoto.",
    keywords: [
      "bitcoin",
      "satoshi-nakamoto",
      "bitcoin-whitepaper",
      "primary-sources",
      "bitcointalk",
      "open-data",
      "frictionless",
    ],
    contributors: [
      {
        title: "Beihai (@bhbtc1337)",
        path: "https://bhbtc.xyz/",
        roles: ["maintainer", "curator"],
      },
    ],
    sources: allSources,
    resources,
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

  const dataPackage = buildDataPackage({
    whitepapers,
    whitepapersJson,
    whitepapersCsv,
    archiveIndex,
    archiveIndexJson,
    archiveIndexCsv,
  });
  const dataPackageJson = `${JSON.stringify(dataPackage, null, 2)}\n`;

  writeOrCheck(WHITEPAPERS_JSON_PATH, whitepapersJson);
  writeOrCheck(WHITEPAPERS_CSV_PATH, whitepapersCsv);
  writeOrCheck(ARCHIVE_INDEX_JSON_PATH, archiveIndexJson);
  writeOrCheck(ARCHIVE_INDEX_CSV_PATH, archiveIndexCsv);
  writeOrCheck(DATAPACKAGE_JSON_PATH, dataPackageJson);

  const summary = `4 whitepaper stages, ${archiveIndex.counts.total_entries} archive entries (${archiveIndex.counts.verified_2008_2010} verified + ${archiveIndex.counts.disputed_outlier_2014} outlier), ${dataPackage.resources.length} datapackage resources`;
  if (CHECK_MODE) {
    console.log(`[build-geo-datasets] OK (${summary}, deterministic match).`);
  } else {
    console.log(
      `[build-geo-datasets] Wrote 5 datasets (${summary}): whitepapers.{json,csv} (${Buffer.byteLength(whitepapersJson)}B/${Buffer.byteLength(whitepapersCsv)}B), satoshi-archive-index.{json,csv} (${Buffer.byteLength(archiveIndexJson)}B/${Buffer.byteLength(archiveIndexCsv)}B), datapackage.json (${Buffer.byteLength(dataPackageJson)}B).`
    );
  }
}

main();
