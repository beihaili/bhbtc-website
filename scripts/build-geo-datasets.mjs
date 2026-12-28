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
const WHITEPAPERS_HTML_PATH = path.join(DATA_DIR, "whitepapers.html");
const ARCHIVE_INDEX_JSON_PATH = path.join(DATA_DIR, "satoshi-archive-index.json");
const ARCHIVE_INDEX_CSV_PATH = path.join(DATA_DIR, "satoshi-archive-index.csv");
const ARCHIVE_INDEX_HTML_PATH = path.join(DATA_DIR, "satoshi-archive-index.html");
const ARCHIVE_HTML_PATH = path.join(DATA_DIR, "satoshi-archive.html");
const ATLAS_HTML_PATH = path.join(DATA_DIR, "satoshi-topic-atlas.html");
const FORENSICS_PATH = path.join(DATA_DIR, "satoshi-forensics.json");
const FORENSICS_HTML_PATH = path.join(DATA_DIR, "satoshi-forensics.html");
const WARROOM_PATH = path.join(DATA_DIR, "overflow-warroom.json");
const WARROOM_HTML_PATH = path.join(DATA_DIR, "overflow-warroom.html");
const DATAPACKAGE_JSON_PATH = path.join(DATA_DIR, "datapackage.json");
const DATAPACKAGE_HTML_PATH = path.join(DATA_DIR, "datapackage.html");

const CHECK_MODE = process.argv.includes("--check");
const VERIFIED_AT_UTC = "2026-12-26T00:00:00Z";
const INDEX_LICENSE = "CC BY 4.0";
const INDEX_LICENSE_SPDX = "CC-BY-4.0";
const SITE_DATA_BASE_URL = "https://bhbtc.xyz/data";

const DISALLOWED_URL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\\]/;
export const CSV_FORMULA_PREFIX_RE =
  /^(?:[\t\r]|[\u0000-\u0020\u0085\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f\u3000\ufeff]*[=+\-@|\uff1d\uff0b\uff0d\uff20\uff5c])/;

function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function compareCodeUnits(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function assertSafeHttpUrl(rawUrl, label) {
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

export function csvCell(value) {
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

export function toCsv(columns, rows) {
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

const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function renderHtmlTable(caption, headers, rowsHtml) {
  return `<section>
  <h2>${escapeHtml(caption)}</h2>
  <div style="overflow-x:auto;">
    <table>
      <thead>
        <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>
      </thead>
      <tbody>
${rowsHtml.join("\n")}
      </tbody>
    </table>
  </div>
</section>`;
}

function renderDatasetHtmlPage({
  fileName,
  title,
  description,
  eyebrow,
  lead,
  methodologyNote,
  artifactLinks,
  sectionsHtml,
}) {
  const canonicalUrl = `https://bhbtc.xyz/data/${fileName}`;
  const artifactsHtml = artifactLinks
    .map(
      (link) =>
        `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`
    )
    .join(" · ");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} | bhbtc.xyz</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="alternate" type="text/plain" title="LLMs Index" href="/llms.txt" />
  <link rel="alternate" type="application/json" title="Frictionless Data Package" href="/data/datapackage.json" />
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; padding: 24px 16px 48px; background: #0f141c; color: #e6edf3; font-family: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", sans-serif; line-height: 1.6; }
    main { max-width: 1120px; margin: 0 auto; }
    header { border-bottom: 1px solid #2b374a; padding-bottom: 16px; margin-bottom: 24px; }
    nav { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; margin-bottom: 14px; }
    a { color: #f9ba56; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .eyebrow { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #f7931a; letter-spacing: 0.04em; text-transform: uppercase; }
    h1 { margin: 8px 0 10px; font-size: 28px; line-height: 1.25; color: #f8fafc; }
    h2 { margin: 28px 0 12px; font-size: 19px; color: #f8fafc; }
    p { margin: 0 0 12px; color: #cbd5e1; max-width: 900px; }
    .meta-box { background: #161d29; border: 1px solid #2b374a; border-left: 4px solid #f7931a; border-radius: 8px; padding: 14px 18px; margin: 16px 0 24px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; background: #161d29; border: 1px solid #2b374a; font-size: 13px; }
    th, td { border: 1px solid #2b374a; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #111722; color: #f9ba56; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #f8fafc; word-break: break-all; }
    footer { margin-top: 36px; border-top: 1px solid #2b374a; padding-top: 16px; font-size: 13px; color: #94a3b8; }
  </style>
</head>
<body>
<main>
  <header>
    <nav aria-label="Site navigation">
      <a href="/">Home Workstation</a>
      <a href="/writing">Research Writing</a>
      <a href="/projects">Open-Source Projects</a>
      <a href="/about">About</a>
      <a href="/contact">Contact</a>
      <a href="/data/datapackage.html">Data Package</a>
      <a href="/data/whitepapers.html">Whitepapers Table</a>
      <a href="/data/satoshi-archive-index.html">Archive Index Table</a>
      <a href="/llms.txt">llms.txt</a>
    </nav>
    <div class="eyebrow">${escapeHtml(eyebrow)}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(lead)}</p>
    <div class="meta-box">
      <strong>Machine-Readable Downloads &amp; Sibling Endpoints:</strong> ${artifactsHtml}<br />
      <strong>Provenance &amp; License:</strong> ${escapeHtml(methodologyNote)}
    </div>
  </header>
  ${sectionsHtml.join("\n")}
  <footer>
    <p>Maintained by Beihai (@bhbtc1337 / GitHub beihaili) on <a href="/">https://bhbtc.xyz/</a>. Index metadata is published under CC BY 4.0; no third-party copyrighted PDFs or scans are re-hosted. Policy: No trade calls, no price shills, no paid ads.</p>
    <p><a href="/data/datapackage.json">datapackage.json</a> · <a href="/data/whitepapers.html">whitepapers.html</a> · <a href="/data/satoshi-archive-index.html">satoshi-archive-index.html</a> · <a href="/data/satoshi-archive.html">satoshi-archive.html</a> · <a href="/data/satoshi-forensics.html">satoshi-forensics.html</a> · <a href="/data/overflow-warroom.html">overflow-warroom.html</a> · <a href="/data/satoshi-topic-atlas.html">satoshi-topic-atlas.html</a></p>
  </footer>
</main>
</body>
</html>
`;
}

function buildWhitepapersHtml(whitepapers) {
  const stageRows = whitepapers.stages.map(
    (s) => `        <tr>
          <td><code>${escapeHtml(s.stage_id)}</code></td>
          <td>${escapeHtml(s.stage_order)}</td>
          <td>${escapeHtml(s.label)}</td>
          <td><code>${escapeHtml(s.timestamp_utc)}</code></td>
          <td>${escapeHtml(s.page_count ?? "N/A")}</td>
          <td>${escapeHtml(s.size_bytes ?? "N/A")}</td>
          <td><code>${escapeHtml(s.sha256 ?? "N/A")}</code></td>
          <td><code>${escapeHtml(s.md5 ?? "N/A")}</code></td>
          <td><a href="${escapeHtml(s.source_url)}" rel="noopener noreferrer">Source</a> · <a href="${escapeHtml(s.corroborating_url)}" rel="noopener noreferrer">Corroborating</a></td>
          <td>${escapeHtml(s.section_6_fee_note)}</td>
        </tr>`
  );

  const witnessRows = whitepapers.witness_copies.map(
    (w) => `        <tr>
          <td><code>${escapeHtml(w.copy_id)}</code></td>
          <td>${escapeHtml(w.label)}</td>
          <td>${escapeHtml(w.title_at_stage)}</td>
          <td><code>${escapeHtml(w.timestamp_utc)}</code></td>
          <td>${escapeHtml(w.page_count ?? "N/A")}</td>
          <td>${escapeHtml(w.size_bytes ?? "N/A")}</td>
          <td><code>${escapeHtml(w.sha256 ?? "N/A")}</code></td>
          <td><a href="${escapeHtml(w.source_url)}" rel="noopener noreferrer">Source</a> · <a href="${escapeHtml(w.corroborating_url)}" rel="noopener noreferrer">Corroborating</a></td>
        </tr>`
  );

  return renderDatasetHtmlPage({
    fileName: "whitepapers.html",
    title: "Bitcoin Whitepaper Version History Index (2008–2009)",
    description:
      "Static HTML sibling table for whitepapers.json and whitepapers.csv: four documented Bitcoin whitepaper stages and two witness copies with UTC timestamps, byte counts, and SHA-256/MD5 digests.",
    eyebrow: "PRIMARY-SOURCE DATASET · CC BY 4.0 · LINK-ONLY INDEX",
    lead: "Structured historical index covering the four documented Bitcoin whitepaper stages from the October 31, 2008 announcement to the canonical bitcoin.org 9-page PDF, plus two preserved witness copies. Every cryptographic digest and PDF CreationDate timestamp is cross-referenced directly to public primary sources without re-hosting third-party PDFs.",
    methodologyNote: whitepapers.methodology_note,
    artifactLinks: [
      { label: "whitepapers.json", href: "/data/whitepapers.json" },
      { label: "whitepapers.csv", href: "/data/whitepapers.csv" },
      { label: "datapackage.json", href: "/data/datapackage.json" },
      { label: "email-1 Quote Card", href: "/q/email-1" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Documented Whitepaper Stages (4 Stages)",
        [
          "stage_id",
          "order",
          "label",
          "timestamp_utc",
          "pages",
          "size_bytes",
          "sha256",
          "md5",
          "source_links",
          "section_6_fee_note",
        ],
        stageRows
      ),
      renderHtmlTable(
        "Preserved Witness Copies (2 Witness Records)",
        [
          "copy_id",
          "label",
          "title_at_stage",
          "timestamp_utc",
          "pages",
          "size_bytes",
          "sha256",
          "source_links",
        ],
        witnessRows
      ),
    ],
  });
}

function buildArchiveIndexHtml(archiveIndex) {
  const countsRows = [
    `        <tr><td>Total Indexed Entries</td><td>${escapeHtml(archiveIndex.counts.total_entries)}</td><td>581 verified 2008-2010 Satoshi writings + 1 disputed 2014 outlier (p2p-post14)</td></tr>`,
    `        <tr><td>Bitcointalk Forum Posts</td><td>${escapeHtml(archiveIndex.counts.source_breakdown.bitcointalk)}</td><td>Canonical forum posts by Satoshi Nakamoto (2009-11-22 to 2010-12-12)</td></tr>`,
    `        <tr><td>Cryptography Mailing List Emails</td><td>${escapeHtml(archiveIndex.counts.source_breakdown.email)}</td><td>Canonical emails from metzdowd.com / SourceForge archive (2008-10-31 to 2010-08-15)</td></tr>`,
    `        <tr><td>P2P Foundation Posts</td><td>${escapeHtml(archiveIndex.counts.source_breakdown.p2pfoundation)}</td><td>3 verified 2009-2010 posts + 1 disputed 2014-03-07 outlier</td></tr>`,
  ];

  const entryRows = archiveIndex.entries.map(
    (e) => `        <tr>
          <td><code>${escapeHtml(e.id)}</code></td>
          <td><code>${escapeHtml(e.timestamp_utc)}</code></td>
          <td>${escapeHtml(e.bitcoin_day)}</td>
          <td>${escapeHtml(e.source_platform)}</td>
          <td>${escapeHtml(e.title)}</td>
          <td><code>${escapeHtml(e.primary_topic)}</code></td>
          <td>${escapeHtml(e.disputed_outlier)}</td>
          <td><code>${escapeHtml(e.content_sha256)}</code></td>
          <td><a href="${escapeHtml(e.source_url)}" rel="noopener noreferrer">Primary Source</a></td>
        </tr>`
  );

  return renderDatasetHtmlPage({
    fileName: "satoshi-archive-index.html",
    title: "Satoshi Nakamoto Primary Archive Metadata Index (582 Entries)",
    description:
      "Static HTML sibling table for satoshi-archive-index.json and satoshi-archive-index.csv indexing all 582 canonical Satoshi Nakamoto archive entries with UTC timestamps, topic classifications, and deterministic SHA-256 digests.",
    eyebrow: "PRIMARY-SOURCE METADATA INDEX · CC BY 4.0 · 582 RECORDS",
    lead: "Complete static metadata index of 581 verified 2008–2010 Satoshi Nakamoto writings (539 Bitcointalk posts, 39 mailing-list emails, 3 P2P Foundation comments) plus 1 isolated 2014 disputed outlier (p2p-post14). Every row includes canonical UTC timestamps, Bitcoin Day offset relative to the Jan 3, 2009 Genesis Block, topic tags, primary source URL, and deterministic UTF-8 SHA-256 content digest.",
    methodologyNote: `${archiveIndex.redistribution_policy} Hash method: ${archiveIndex.hash_method}`,
    artifactLinks: [
      { label: "satoshi-archive-index.json", href: "/data/satoshi-archive-index.json" },
      { label: "satoshi-archive-index.csv", href: "/data/satoshi-archive-index.csv" },
      { label: "datapackage.json", href: "/data/datapackage.json" },
      { label: "satoshi-archive.html", href: "/data/satoshi-archive.html" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Dataset Composition & Provenance Summary",
        ["Metric", "Count", "Notes"],
        countsRows
      ),
      renderHtmlTable(
        "Complete Canonical Satoshi Archive Metadata Table (582 Entries)",
        [
          "id",
          "timestamp_utc",
          "bitcoin_day",
          "source_platform",
          "title",
          "primary_topic",
          "disputed_outlier",
          "content_sha256",
          "source_url",
        ],
        entryRows
      ),
    ],
  });
}

function buildSatoshiArchiveHtml(archive) {
  const statsRows = [
    `        <tr><td>Total Archive Items (incl. Key Debate Context)</td><td>${escapeHtml(archive.stats.total)}</td><td>Satoshi writings plus 277 peer replies in 8 classic Bitcointalk debate threads &amp; 33 peer mailing-list emails</td></tr>`,
    `        <tr><td>Verified Satoshi Writings (2008-2010)</td><td>${escapeHtml(archive.stats.verifiedSatoshi2008To2010)}</td><td>${escapeHtml(archive.stats.satoshiForum)} forum records (incl. 1 outlier) + ${escapeHtml(archive.stats.satoshiEmails)} emails</td></tr>`,
    `        <tr><td>Static Pre-Rendered Quote Cards</td><td>${escapeHtml(archive.stats.staticOgCount)}</td><td>Pre-rendered 1200x630 PNG OG cards and indexable HTML pages under /q/&lt;id&gt;</td></tr>`,
    `        <tr><td>Classic 2-Panel Thread Duels</td><td>${escapeHtml(archive.stats.duelPairs)}</td><td>Side-by-side primary debate pairs with exact UTC response time delta</td></tr>`,
  ];

  const staticOgItems = archive.items.filter((item) => item.hasStaticOg);
  const quoteRows = staticOgItems.map((item) => {
    const cleanExcerpt = String(item.text || "").replace(/\s+/g, " ").trim().slice(0, 180);
    return `        <tr>
          <td><a href="/q/${escapeHtml(item.id)}"><code>${escapeHtml(item.id)}</code></a></td>
          <td>${escapeHtml(item.author)}</td>
          <td><code>${escapeHtml(item.timestampUtc)}</code></td>
          <td>${escapeHtml(item.sourcePlatform)}</td>
          <td>${escapeHtml(item.threadTitle)}</td>
          <td>${escapeHtml(cleanExcerpt)}${String(item.text || "").length > 180 ? "…" : ""}</td>
          <td><a href="/q/${escapeHtml(item.id)}">Quote Card</a> · <a href="${escapeHtml(item.sourceUrl)}" rel="noopener noreferrer">Source</a></td>
        </tr>`;
  });

  return renderDatasetHtmlPage({
    fileName: "satoshi-archive.html",
    title: "Satoshi Nakamoto Primary Archive & Landmark Quotes",
    description:
      "Static HTML sibling table for satoshi-archive.json summarizing 892 archive items and linking all 38 landmark Satoshi Nakamoto and peer quote pages.",
    eyebrow: "PRIMARY ARCHIVE CORPUS · 2008–2010 · 892 ITEMS",
    lead: "Static summary and landmark quote directory for satoshi-archive.json, covering 581 verified 2008–2010 Satoshi Nakamoto messages, 1 disputed 2014 outlier, and 310 surrounding peer replies from the Cryptography Mailing List and Bitcointalk.",
    methodologyNote:
      "Primary corpus compiled strictly read-only from public Bitcointalk, P2P Foundation, and Cryptography Mailing List archives. Links below connect directly to pre-rendered /q/<id> archival quote pages.",
    artifactLinks: [
      { label: "satoshi-archive.json", href: "/data/satoshi-archive.json" },
      { label: "satoshi-archive-index.html", href: "/data/satoshi-archive-index.html" },
      { label: "satoshi-forensics.html", href: "/data/satoshi-forensics.html" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Corpus Statistics",
        ["Category", "Count", "Description"],
        statsRows
      ),
      renderHtmlTable(
        `Landmark Archival Quote Cards (${staticOgItems.length} Pages)`,
        ["id", "author", "timestamp_utc", "platform", "thread_title", "excerpt", "links"],
        quoteRows
      ),
    ],
  });
}

function buildTopicAtlasHtml(atlas) {
  const topicRows = atlas.allTopics.map(
    (topic) => `        <tr>
          <td><code>${escapeHtml(topic)}</code></td>
          <td>${escapeHtml(atlas.stats.primaryCounts[topic] ?? 0)}</td>
          <td>${escapeHtml(atlas.stats.topicCounts[topic] ?? 0)}</td>
          <td>${escapeHtml(atlas.stats.verifiedTopicCounts[topic] ?? 0)}</td>
        </tr>`
  );

  const timelineRows = atlas.timeline.map(
    (bucket) => `        <tr>
          <td><code>${escapeHtml(bucket.month)}</code></td>
          <td>${escapeHtml(bucket.total)}</td>
          <td>${bucket.disputed ? "Yes (2014 outlier)" : "No (2008-2010)"}</td>
          <td>${escapeHtml(bucket.counts["consensus-pow"] ?? 0)}</td>
          <td>${escapeHtml(bucket.counts["scaling-spv"] ?? 0)}</td>
          <td>${escapeHtml(bucket.counts.privacy ?? 0)}</td>
          <td>${escapeHtml(bucket.counts["monetary-policy"] ?? 0)}</td>
          <td>${escapeHtml(bucket.counts.scripting ?? 0)}</td>
          <td>${escapeHtml(bucket.counts.governance ?? 0)}</td>
        </tr>`
  );

  return renderDatasetHtmlPage({
    fileName: "satoshi-topic-atlas.html",
    title: "Satoshi Nakamoto Topic Atlas (2008–2010 Taxonomy & Monthly Heatmap)",
    description:
      "Static HTML sibling table for satoshi-topic-atlas.json detailing topic counts across 582 Satoshi Nakamoto entries and the monthly posting distribution.",
    eyebrow: "TOPIC ATLAS · 6 CORE TOPICS · MONTHLY HEATMAP",
    lead: "Deterministic topic classification across all 582 Satoshi Nakamoto archive entries using bounded keyword rules over consensus-pow, scaling-spv, privacy, monetary-policy, scripting, governance, and general discussions.",
    methodologyNote:
      "Generated deterministically from satoshi-archive.json. Counts reconcile 1:1 with the interactive Topic Atlas heatmap on the homepage.",
    artifactLinks: [
      { label: "satoshi-topic-atlas.json", href: "/data/satoshi-topic-atlas.json" },
      { label: "satoshi-archive-index.html", href: "/data/satoshi-archive-index.html" },
      { label: "Interactive Topic Atlas", href: "/#atlas" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Topic Distribution Across 582 Satoshi Entries",
        ["topic_id", "primary_count", "total_matches", "verified_2008_2010_matches"],
        topicRows
      ),
      renderHtmlTable(
        "Monthly Posting & Topic Heatmap (2008-10 to 2014-03)",
        [
          "month",
          "total",
          "disputed",
          "consensus-pow",
          "scaling-spv",
          "privacy",
          "monetary-policy",
          "scripting",
          "governance",
        ],
        timelineRows
      ),
    ],
  });
}

function buildForensicsHtml(forensics) {
  const stylometryRows = [
    `        <tr><td>Satoshi Bitcointalk Forum Posts</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiForum.doubleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiForum.singleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiForum.percent)}%</td></tr>`,
    `        <tr><td>Satoshi Mailing List Emails</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiEmail.doubleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiEmail.singleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.satoshiEmail.percent)}%</td></tr>`,
    `        <tr><td>Early Cypherpunk / Forum Peers</td><td>${escapeHtml(forensics.stylometry.doubleSpace.earlyPeers.doubleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.earlyPeers.singleCount)}</td><td>${escapeHtml(forensics.stylometry.doubleSpace.earlyPeers.percent)}%</td></tr>`,
  ];

  const hourlyRows = forensics.hourlyUtc.map((bucket) => {
    const inSilence =
      bucket.hour >= forensics.silenceWindowUtc.startHour &&
      bucket.hour <= forensics.silenceWindowUtc.endHour;
    return `        <tr>
          <td><code>${String(bucket.hour).padStart(2, "0")}:00–${String(bucket.hour).padStart(2, "0")}:59 UTC</code></td>
          <td>${escapeHtml(bucket.count)}</td>
          <td>${inSilence ? "5-Hour Silence Window" : "Active Window"}</td>
          <td><code>${escapeHtml((bucket.sampleIds || []).slice(0, 3).join(", "))}</code></td>
        </tr>`;
  });

  return renderDatasetHtmlPage({
    fileName: "satoshi-forensics.html",
    title: "Satoshi Nakamoto Timezone Forensics & Stylometry Dataset",
    description:
      "Static HTML sibling table for satoshi-forensics.json containing 24h UTC activity histogram, the 07:00-11:59 UTC silence window, Dec 5 2010 09:08 UTC WikiLeaks breach, and double-space stylometry.",
    eyebrow: "FORENSICS DATASET · 581 VERIFIED WRITINGS · NO IDENTITY CLAIM",
    lead: "Empirical timestamp and stylometry dataset computed across 581 verified 2008–2010 Satoshi Nakamoto writings (539 Bitcointalk posts, 39 emails, 3 P2P Foundation comments), with the disputed 2014-03-07 p2p-post14 isolated. Measures the 07:00–11:59 UTC silence window, the single 09:08:08 UTC WikiLeaks reply 7 days before departure, and 95.6% forum / 95.5% email double-space-after-period usage vs 30.5% among peers.",
    methodologyNote:
      "Descriptive statistical summary only. This dataset makes no identity claim about Satoshi Nakamoto.",
    artifactLinks: [
      { label: "satoshi-forensics.json", href: "/data/satoshi-forensics.json" },
      { label: "Interactive Forensics Lab", href: "/#forensics" },
      { label: "WikiLeaks Breach Quote Card", href: "/q/topic1735-msg26999" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Double-Space-After-Period Stylometry Comparison",
        ["Cohort", "Double-Space Count", "Single-Space Count", "Double-Space %"],
        stylometryRows
      ),
      renderHtmlTable(
        "24-Hour UTC Posting Histogram (581 Verified Writings)",
        ["UTC Hour Bucket", "Post Count", "Window Classification", "Sample Record IDs"],
        hourlyRows
      ),
    ],
  });
}

function buildWarroomHtml(warroom) {
  const inc = warroom.incident;
  const incidentRows = [
    `        <tr><td>CVE Identifier</td><td><code>${escapeHtml(inc.cve)}</code></td><td>${escapeHtml(inc.dateUtc)} (Bitcoin Day ${escapeHtml(inc.bitcoinDay)})</td></tr>`,
    `        <tr><td>Exploited Block Height</td><td>${escapeHtml(inc.badBlockHeight)}</td><td>Two outputs of ${escapeHtml(inc.outputBtcEach)} BTC each (${escapeHtml(inc.totalCreatedBtc)} BTC total)</td></tr>`,
    `        <tr><td>Patch Response Window</td><td>${escapeHtml(inc.patchDurationLabel)}</td><td>SVN revision ${escapeHtml(inc.svnRevision)} published after ${escapeHtml(inc.totalTopicPosts)} thread posts (${escapeHtml(inc.satoshiPostCount)} by Satoshi)</td></tr>`,
  ];

  const eventRows = warroom.events.map(
    (ev) => `        <tr>
          <td><code>T+${escapeHtml(ev.elapsedMinutes)}m</code></td>
          <td><code>${escapeHtml(ev.timestampUtc)}</code></td>
          <td>${escapeHtml(ev.author)}</td>
          <td><code>${escapeHtml(ev.phase)}</code></td>
          <td>${escapeHtml(ev.headlineEn)}</td>
          <td>${escapeHtml(ev.badChainHeight)} / ${escapeHtml(ev.patchedChainHeight)}</td>
          <td><a href="${escapeHtml(ev.sourceUrl)}" rel="noopener noreferrer">Source</a></td>
        </tr>`
  );

  return renderDatasetHtmlPage({
    fileName: "overflow-warroom.html",
    title: "Aug 15, 2010 Value Overflow Incident War Room (CVE-2010-5139)",
    description:
      "Static HTML sibling table for overflow-warroom.json reconstructing the 2h 36m response timeline to the 184.46B BTC block #74638 integer overflow bug.",
    eyebrow: "INCIDENT REPLAY · CVE-2010-5139 · BLOCK #74638",
    lead: "Minute-by-minute archival reconstruction of the August 15, 2010 Bitcoin value overflow incident (CVE-2010-5139) at block height 74,638, where an int64_t wrap created 184,467,440,737.09551616 BTC before Satoshi Nakamoto, Gavin Andresen, and Jeff Garzik shipped the CheckTransaction() patch and reorged onto the valid chain in 2 hours and 36 minutes.",
    methodologyNote:
      "Reconstructed directly from Bitcointalk topic=823 and mailing-list email-61.",
    artifactLinks: [
      { label: "overflow-warroom.json", href: "/data/overflow-warroom.json" },
      { label: "Interactive War Room", href: "/#warroom" },
      { label: "CheckTransaction Fix Quote", href: "/q/topic823-msg9530" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "CVE-2010-5139 Incident Parameters",
        ["Field", "Value", "Context"],
        incidentRows
      ),
      renderHtmlTable(
        "2h 36m Chronological Incident & Reorg Timeline",
        ["Elapsed", "timestamp_utc", "author", "phase", "milestone_summary", "bad / patched height", "source"],
        eventRows
      ),
    ],
  });
}

function buildDataPackageHtml(dataPackage) {
  const resRows = dataPackage.resources.map((res) => {
    const htmlSibling = `/data/${res.path.replace(/\.(json|csv)$/i, ".html")}`;
    return `        <tr>
          <td><code>${escapeHtml(res.name)}</code></td>
          <td><code>${escapeHtml(res.format)}</code></td>
          <td><code>${escapeHtml(res.mediatype)}</code></td>
          <td>${escapeHtml(res.bytes)}</td>
          <td>${escapeHtml(res.row_count)}</td>
          <td><code>${escapeHtml(res.hash)}</code></td>
          <td><a href="/data/${escapeHtml(res.path)}">${escapeHtml(res.path)}</a> · <a href="${escapeHtml(htmlSibling)}">HTML Table</a></td>
        </tr>`;
  });

  const supplementaryRows = [
    `        <tr><td><code>satoshi-archive</code></td><td><code>json</code></td><td>Full 892-item primary archive corpus</td><td><a href="/data/satoshi-archive.json">satoshi-archive.json</a> · <a href="/data/satoshi-archive.html">satoshi-archive.html</a></td></tr>`,
    `        <tr><td><code>satoshi-topic-atlas</code></td><td><code>json</code></td><td>582-entry topic taxonomy &amp; monthly heatmap</td><td><a href="/data/satoshi-topic-atlas.json">satoshi-topic-atlas.json</a> · <a href="/data/satoshi-topic-atlas.html">satoshi-topic-atlas.html</a></td></tr>`,
    `        <tr><td><code>satoshi-forensics</code></td><td><code>json</code></td><td>24h UTC posting &amp; double-space stylometry dataset</td><td><a href="/data/satoshi-forensics.json">satoshi-forensics.json</a> · <a href="/data/satoshi-forensics.html">satoshi-forensics.html</a></td></tr>`,
    `        <tr><td><code>overflow-warroom</code></td><td><code>json</code></td><td>CVE-2010-5139 Aug 15, 2010 timeline events</td><td><a href="/data/overflow-warroom.json">overflow-warroom.json</a> · <a href="/data/overflow-warroom.html">overflow-warroom.html</a></td></tr>`,
  ];

  return renderDatasetHtmlPage({
    fileName: "datapackage.html",
    title: dataPackage.title,
    description: dataPackage.description,
    eyebrow: "FRICTIONLESS DATA PACKAGE v2.0 · CC-BY-4.0 · VERIFIED DIGESTS",
    lead: dataPackage.description,
    methodologyNote: dataPackage.redistribution_policy,
    artifactLinks: [
      { label: "datapackage.json", href: "/data/datapackage.json" },
      { label: "whitepapers.html", href: "/data/whitepapers.html" },
      { label: "satoshi-archive-index.html", href: "/data/satoshi-archive-index.html" },
    ],
    sectionsHtml: [
      renderHtmlTable(
        "Packaged Frictionless Resources (SHA-256 & Row Counts)",
        ["name", "format", "mediatype", "bytes", "row_count", "sha256_hash", "links"],
        resRows
      ),
      renderHtmlTable(
        "Companion Public JSON Datasets & Static HTML Tables",
        ["dataset", "format", "description", "endpoints"],
        supplementaryRows
      ),
    ],
  });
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
  const archive = JSON.parse(archiveRaw);
  const atlas = JSON.parse(atlasRaw);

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

  const whitepapersHtml = buildWhitepapersHtml(whitepapers);
  const archiveIndexHtml = buildArchiveIndexHtml(archiveIndex);
  const archiveHtml = buildSatoshiArchiveHtml(archive);
  const atlasHtml = buildTopicAtlasHtml(atlas);
  const dataPackageHtml = buildDataPackageHtml(dataPackage);

  writeOrCheck(WHITEPAPERS_JSON_PATH, whitepapersJson);
  writeOrCheck(WHITEPAPERS_CSV_PATH, whitepapersCsv);
  writeOrCheck(WHITEPAPERS_HTML_PATH, whitepapersHtml);
  writeOrCheck(ARCHIVE_INDEX_JSON_PATH, archiveIndexJson);
  writeOrCheck(ARCHIVE_INDEX_CSV_PATH, archiveIndexCsv);
  writeOrCheck(ARCHIVE_INDEX_HTML_PATH, archiveIndexHtml);
  writeOrCheck(ARCHIVE_HTML_PATH, archiveHtml);
  writeOrCheck(ATLAS_HTML_PATH, atlasHtml);
  writeOrCheck(DATAPACKAGE_JSON_PATH, dataPackageJson);
  writeOrCheck(DATAPACKAGE_HTML_PATH, dataPackageHtml);

  let extraHtmlCount = 0;
  if (fs.existsSync(FORENSICS_PATH)) {
    const forensics = JSON.parse(fs.readFileSync(FORENSICS_PATH, "utf8"));
    writeOrCheck(FORENSICS_HTML_PATH, buildForensicsHtml(forensics));
    extraHtmlCount += 1;
  }
  if (fs.existsSync(WARROOM_PATH)) {
    const warroom = JSON.parse(fs.readFileSync(WARROOM_PATH, "utf8"));
    writeOrCheck(WARROOM_HTML_PATH, buildWarroomHtml(warroom));
    extraHtmlCount += 1;
  }

  const summary = `4 whitepaper stages, ${archiveIndex.counts.total_entries} archive entries (${archiveIndex.counts.verified_2008_2010} verified + ${archiveIndex.counts.disputed_outlier_2014} outlier), ${dataPackage.resources.length} datapackage resources, ${5 + extraHtmlCount} sibling HTML tables`;
  if (CHECK_MODE) {
    console.log(`[build-geo-datasets] OK (${summary}, deterministic match).`);
  } else {
    console.log(
      `[build-geo-datasets] Wrote 5 datasets + ${5 + extraHtmlCount} HTML tables (${summary}): whitepapers.{json,csv} (${Buffer.byteLength(whitepapersJson)}B/${Buffer.byteLength(whitepapersCsv)}B), satoshi-archive-index.{json,csv} (${Buffer.byteLength(archiveIndexJson)}B/${Buffer.byteLength(archiveIndexCsv)}B), datapackage.json (${Buffer.byteLength(dataPackageJson)}B).`
    );
  }
}

const isDirectExecution = (() => {
  if (!process.argv[1]) return false;
  try {
    return (
      fs.realpathSync(process.argv[1]) ===
      fs.realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return (
      path.resolve(process.argv[1]) ===
      path.resolve(fileURLToPath(import.meta.url))
    );
  }
})();

if (isDirectExecution) {
  main();
}
