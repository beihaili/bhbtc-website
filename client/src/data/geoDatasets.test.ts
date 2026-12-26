import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ArchiveDataset } from "./satoshiArchive";
import type { AtlasDataset } from "./topicAtlas";
import { sanitizeExternalHttpUrl } from "./topicAtlas";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const DATA_DIR = path.join(REPO_ROOT, "client/public/data");
const GENERATOR_SCRIPT = path.join(REPO_ROOT, "scripts/build-geo-datasets.mjs");

function sha256(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

describe("primary-source GEO citation datasets", () => {
  it("passes scripts/build-geo-datasets.mjs --check byte-for-byte and fails non-zero on drift", () => {
    const output = execFileSync(process.execPath, [GENERATOR_SCRIPT, "--check"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    expect(output).toContain("OK (4 whitepaper stages, 582 archive entries");

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "geo-datasets-test-"));
    try {
      const tmpScripts = path.join(tmpDir, "scripts");
      const tmpData = path.join(tmpDir, "client/public/data");
      fs.mkdirSync(tmpScripts, { recursive: true });
      fs.mkdirSync(tmpData, { recursive: true });
      const tmpScript = path.join(tmpScripts, "build-geo-datasets.mjs");
      fs.copyFileSync(GENERATOR_SCRIPT, tmpScript);
      fs.copyFileSync(
        path.join(DATA_DIR, "satoshi-archive.json"),
        path.join(tmpData, "satoshi-archive.json")
      );
      fs.copyFileSync(
        path.join(DATA_DIR, "satoshi-topic-atlas.json"),
        path.join(tmpData, "satoshi-topic-atlas.json")
      );

      const gen = spawnSync(process.execPath, [tmpScript], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(gen.status).toBe(0);

      const ok = spawnSync(process.execPath, [tmpScript, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(ok.status).toBe(0);

      const wpCsv = path.join(tmpData, "whitepapers.csv");
      fs.writeFileSync(
        wpCsv,
        `${fs.readFileSync(wpCsv, "utf8")}extra,drift\n`,
        "utf8"
      );
      const drift = spawnSync(process.execPath, [tmpScript, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(drift.status).not.toBe(0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("publishes 4 verified whitepaper stages in JSON/CSV with zero re-hosted PDFs", () => {
    const wp = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "whitepapers.json"), "utf8")
    );
    const wpCsvRows = parseCsv(
      fs.readFileSync(path.join(DATA_DIR, "whitepapers.csv"), "utf8")
    );

    expect(wp.stage_count).toBe(4);
    expect(wp.stages).toHaveLength(4);
    expect(wp.index_license).toBe("CC BY 4.0");
    expect(wp.stages.map((s: { stage_id: string }) => s.stage_id)).toEqual([
      "oct-2008-announcement",
      "nov-2008-early",
      "mar-2009-export",
      "bitcoin-org-canonical",
    ]);

    const header = wpCsvRows[0]!;
    expect(wpCsvRows.slice(1)).toHaveLength(4);

    for (let i = 0; i < wp.stages.length; i += 1) {
      const stage = wp.stages[i];
      const csvRow = wpCsvRows[i + 1]!;
      expect(stage.timestamp_utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
      expect(sanitizeExternalHttpUrl(stage.source_url)).not.toBeNull();
      expect(sanitizeExternalHttpUrl(stage.corroborating_url)).not.toBeNull();
      if (stage.sha256 !== null) {
        expect(stage.sha256).toMatch(/^[a-f0-9]{64}$/);
      }
      if (stage.md5 !== null) {
        expect(stage.md5).toMatch(/^[a-f0-9]{32}$/);
      }
      expect(stage.redistribution_status).toContain("indexed-link-only");
      expect(csvRow[header.indexOf("stage_id")]).toBe(stage.stage_id);
      expect(csvRow[header.indexOf("timestamp_utc")]).toBe(stage.timestamp_utc);
      expect(csvRow[header.indexOf("sha256")]).toBe(stage.sha256 ?? "");
      expect(csvRow[header.indexOf("source_url")]).toBe(stage.source_url);
    }

    const canonical = wp.stages[3];
    expect(canonical.size_bytes).toBe(184292);
    expect(canonical.sha256).toBe(
      "b1674191a88ec5cdd733e4240a81803105dc412d6c6708d53ab94fc248f4f553"
    );
    expect(canonical.md5).toBe("d56d71ecadf2137be09d8b1d35c6c042");

    // Ensure witness copies capture StealthMonger 8-page PDF without conflating stages
    const stealth = wp.witness_copies.find(
      (w: { copy_id: string }) => w.copy_id === "oct-2008-stealthmonger-8p"
    );
    expect(stealth.page_count).toBe(8);
    expect(stealth.size_bytes).toBe(183697);
    expect(stealth.sha256).toBe(
      "427c63b364c6db914cf23072a09ffd53ee078397b7c6ab2d604e12865a982faa"
    );

    // Zero PDFs re-hosted inside client/public/data
    const dataFiles = fs.readdirSync(DATA_DIR);
    expect(dataFiles.some((f) => f.toLowerCase().endsWith(".pdf"))).toBe(false);
  });

  it("reconciles satoshi-archive-index JSON/CSV 1:1 with archive hashes and numeric CSV fields", () => {
    const archiveRaw = fs.readFileSync(
      path.join(DATA_DIR, "satoshi-archive.json"),
      "utf8"
    );
    const atlasRaw = fs.readFileSync(
      path.join(DATA_DIR, "satoshi-topic-atlas.json"),
      "utf8"
    );
    const archive = JSON.parse(archiveRaw) as ArchiveDataset;
    const atlas = JSON.parse(atlasRaw) as AtlasDataset;
    const index = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "satoshi-archive-index.json"), "utf8")
    );
    const csvRows = parseCsv(
      fs.readFileSync(path.join(DATA_DIR, "satoshi-archive-index.csv"), "utf8")
    );

    expect(index.source_datasets.archive_sha256).toBe(sha256(archiveRaw));
    expect(index.source_datasets.atlas_sha256).toBe(sha256(atlasRaw));
    expect(index.counts.total_entries).toBe(582);
    expect(index.counts.verified_2008_2010).toBe(581);
    expect(index.counts.disputed_outlier_2014).toBe(1);
    expect(index.entries).toHaveLength(582);
    expect(csvRows.slice(1)).toHaveLength(582);

    const archiveById = new Map(archive.items.map((item) => [item.id, item]));
    const atlasById = new Map(atlas.entries.map((item) => [item.id, item]));
    const header = csvRows[0]!;
    const idxId = header.indexOf("id");
    const idxDay = header.indexOf("bitcoin_day");
    const idxSha = header.indexOf("content_sha256");
    const idxUrl = header.indexOf("source_url");
    const idxTopics = header.indexOf("topics");

    for (let i = 0; i < index.entries.length; i += 1) {
      const entry = index.entries[i];
      const csvRow = csvRows[i + 1]!;
      const src = archiveById.get(entry.id)!;
      const atlasEntry = atlasById.get(entry.id)!;

      expect(src).toBeDefined();
      expect(atlasEntry).toBeDefined();
      expect(entry.timestamp_utc).toBe(src.timestampUtc);
      expect(entry.title).toBe(src.threadTitle);
      expect(entry.source_url).toBe(src.sourceUrl);
      expect(sanitizeExternalHttpUrl(entry.source_url)).not.toBeNull();
      expect(entry.content_sha256).toBe(
        sha256(Buffer.from(src.text.replaceAll("\r\n", "\n"), "utf8"))
      );
      expect(csvRow[idxId]).toBe(entry.id);
      expect(csvRow[idxDay]).toBe(String(entry.bitcoin_day));
      expect(csvRow[idxSha]).toBe(entry.content_sha256);
      expect(csvRow[idxUrl]).toBe(entry.source_url);
      expect(csvRow[idxTopics]).toBe(entry.topics.join(";"));
    }

    // Confirm negative numeric bitcoin_day is NOT mangled with a leading quote
    expect(csvRows[1]![idxDay]).toBe("-64");
  });
});
