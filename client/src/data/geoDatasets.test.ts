import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../server/index";
import {
  CSV_FORMULA_PREFIX_RE,
  assertSafeHttpUrl,
  csvCell,
  toCsv,
} from "../../../scripts/build-geo-datasets.mjs";
import type { ArchiveDataset } from "./satoshiArchive";
import type { AtlasDataset } from "./topicAtlas";
import { sanitizeExternalHttpUrl } from "./topicAtlas";

const CURRENT_DIR =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CURRENT_DIR, "../../..");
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
  let atFieldStart = true;
  let justClosedQuote = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (justClosedQuote) {
      if (ch === ",") {
        row.push(field);
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else if (ch === "\r") {
        if (text[i + 1] !== "\n") {
          throw new Error(
            `Strict CSV error: stray CR after closing quote at index ${i}`
          );
        }
        i += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        justClosedQuote = false;
        atFieldStart = true;
      } else {
        throw new Error(
          `Strict CSV error: unexpected character ${JSON.stringify(ch)} after closing quote at index ${i}`
        );
      }
      continue;
    }

    if (ch === '"') {
      if (!atFieldStart) {
        throw new Error(
          `Strict CSV error: unexpected mid-field quote at index ${i}`
        );
      }
      inQuotes = true;
      atFieldStart = false;
    } else if (ch === ",") {
      row.push(field);
      field = "";
      atFieldStart = true;
    } else if (ch === "\r") {
      if (text[i + 1] !== "\n") {
        throw new Error(
          `Strict CSV error: bare CR in unquoted field at index ${i}`
        );
      }
      i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      atFieldStart = true;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      atFieldStart = true;
    } else {
      field += ch;
      atFieldStart = false;
    }
  }

  if (inQuotes) {
    throw new Error("Strict CSV error: unclosed quoted field at EOF");
  }
  if (!atFieldStart || justClosedQuote || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function rawHttpGet(
  port: number,
  rawPath: string,
  headers: Record<string, string> = {}
): Promise<{
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: rawPath, method: "GET", headers },
      (res) => {
        let body = "";
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body,
          });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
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
      const wpCsvOrig = fs.readFileSync(wpCsv, "utf8");
      fs.writeFileSync(wpCsv, `${wpCsvOrig}extra,drift\n`, "utf8");
      const drift = spawnSync(process.execPath, [tmpScript, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(drift.status).not.toBe(0);

      // Restore whitepapers.csv and confirm datapackage.json drift is also rejected
      fs.writeFileSync(wpCsv, wpCsvOrig, "utf8");
      const dpPath = path.join(tmpData, "datapackage.json");
      fs.writeFileSync(
        dpPath,
        fs.readFileSync(dpPath, "utf8").replace("CC-BY-4.0", "DRIFTED"),
        "utf8"
      );
      const dpDrift = spawnSync(process.execPath, [tmpScript, "--check"], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(dpDrift.status).not.toBe(0);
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

  it("uses a Node <20.11 fileURLToPath fallback when import.meta.dirname is unavailable", () => {
    const fallbackDir =
      (undefined as string | undefined) ??
      path.dirname(fileURLToPath(import.meta.url));
    expect(path.resolve(fallbackDir, "../../..")).toBe(REPO_ROOT);

    const selfSrc = fs.readFileSync(fileURLToPath(import.meta.url), "utf8");
    expect(selfSrc).toContain(
      "import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url))"
    );
    expect(selfSrc).not.toMatch(/path\.resolve\(\s*import\.meta\.dirname\b/);
  });

  it("rejects unclosed quoted fields, stray mid-field quotes, and post-quote garbage in strict RFC 4180 parseCsv", () => {
    expect(() => parseCsv('a,"unclosed')).toThrow(/unclosed quoted field/i);
    expect(() => parseCsv('a,"unclosed\nline2')).toThrow(
      /unclosed quoted field/i
    );
    expect(() => parseCsv('a,"foo""bar')).toThrow(/unclosed quoted field/i);
    expect(() => parseCsv('a,foo"bar,c\n')).toThrow(/mid-field quote/i);
    expect(() => parseCsv('foo"bar')).toThrow(/mid-field quote/i);
    expect(() => parseCsv('a,"foo"bar,c\n')).toThrow(/after closing quote/i);
    expect(() => parseCsv('"foo" "bar"\n')).toThrow(/after closing quote/i);
    expect(() => parseCsv("a,b\rc\n")).toThrow(/bare CR/i);
    expect(() => parseCsv('"a"\rc\n')).toThrow(/stray CR/i);
  });

  it("parses valid RFC 4180 CSV edge cases cleanly (escaped quotes, embedded newlines, CRLF, empty quoted cells)", () => {
    expect(parseCsv('a,"hello ""world""","line1\nline2",b\n')).toEqual([
      ["a", 'hello "world"', "line1\nline2", "b"],
    ]);
    expect(parseCsv('k1,"v1,comma"\r\nk2,""\r\n')).toEqual([
      ["k1", "v1,comma"],
      ["k2", ""],
    ]);
    expect(parseCsv('""')).toEqual([[""]]);
    expect(parseCsv("")).toEqual([]);
  });

  it("publishes Frictionless datapackage.json with exact bytes, sha256 hashes, row counts, CC-BY-4.0 license, and verified primary sources", () => {
    const dpPath = path.join(DATA_DIR, "datapackage.json");
    const dp = JSON.parse(fs.readFileSync(dpPath, "utf8"));

    expect(dp.profile).toBe("data-package");
    expect(dp.$schema).toBe(
      "https://datapackage.org/profiles/2.0/datapackage.json"
    );
    expect(dp.license).toBe("CC-BY-4.0");
    expect(dp.licenses).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "CC-BY-4.0",
          path: "https://creativecommons.org/licenses/by/4.0/",
        }),
      ])
    );

    const sourcePaths = dp.sources.map((s: { path: string }) => s.path);
    expect(sourcePaths).toEqual(
      expect.arrayContaining([
        "https://satoshi.nakamotoinstitute.org/",
        "https://bitcoin.org/bitcoin.pdf",
        "https://bitcoinyears.com/open-data/",
        "https://bitcoin-takeover.com/satoshi-archive/",
      ])
    );
    for (const s of dp.sources as { path: string }[]) {
      expect(sanitizeExternalHttpUrl(s.path)).not.toBeNull();
    }

    const expectedMeta: Record<
      string,
      { mediatype: string; row_count: number; format: string }
    > = {
      "whitepapers.json": {
        mediatype: "application/json",
        row_count: 4,
        format: "json",
      },
      "whitepapers.csv": {
        mediatype: "text/csv",
        row_count: 4,
        format: "csv",
      },
      "satoshi-archive-index.json": {
        mediatype: "application/json",
        row_count: 582,
        format: "json",
      },
      "satoshi-archive-index.csv": {
        mediatype: "text/csv",
        row_count: 582,
        format: "csv",
      },
    };

    expect(dp.resources).toHaveLength(4);
    expect(dp.resources.map((r: { path: string }) => r.path)).toEqual(
      Object.keys(expectedMeta)
    );

    for (const res of dp.resources as Array<{
      path: string;
      url: string;
      format: string;
      mediatype: string;
      bytes: number;
      hash: string;
      row_count: number;
      license: string;
      sources: Array<{ path: string }>;
      schema?: { fields: Array<{ name: string; type: string }> };
    }>) {
      const expected = expectedMeta[res.path]!;
      const fileBuf = fs.readFileSync(path.join(DATA_DIR, res.path));

      expect(res.format).toBe(expected.format);
      expect(res.mediatype).toBe(expected.mediatype);
      expect(res.license).toBe("CC-BY-4.0");
      expect(res.bytes).toBe(fileBuf.byteLength);
      expect(res.hash).toBe(`sha256:${sha256(fileBuf)}`);
      expect(res.row_count).toBe(expected.row_count);
      expect(res.url).toBe(`https://bhbtc.xyz/data/${res.path}`);
      expect(sanitizeExternalHttpUrl(res.url)).not.toBeNull();
      expect(res.sources.length).toBeGreaterThanOrEqual(2);

      if (res.format === "csv") {
        const parsed = parseCsv(fileBuf.toString("utf8"));
        expect(parsed.slice(1)).toHaveLength(res.row_count);
        expect(res.schema?.fields.map((f) => f.name)).toEqual(parsed[0]);
      } else {
        const parsedJson = JSON.parse(fileBuf.toString("utf8"));
        const actualCount = Array.isArray(parsedJson.stages)
          ? parsedJson.stages.length
          : parsedJson.entries.length;
        expect(actualCount).toBe(res.row_count);
      }
    }
  });

  it("serves every /data/*.json and /data/*.csv file with HTTP 200, Access-Control-Allow-Origin: *, and exact Content-Type matching vercel.json", async () => {
    const publicDir = path.join(REPO_ROOT, "client/public");
    const dataFiles = fs
      .readdirSync(DATA_DIR)
      .filter((f) => f.endsWith(".json") || f.endsWith(".csv"))
      .sort();

    expect(dataFiles).toEqual(
      expect.arrayContaining([
        "datapackage.json",
        "whitepapers.json",
        "whitepapers.csv",
        "satoshi-archive-index.json",
        "satoshi-archive-index.csv",
        "satoshi-archive.json",
        "satoshi-topic-atlas.json",
        "satoshi-forensics.json",
        "overflow-warroom.json",
      ])
    );

    const app = createApp(publicDir);
    const server = http.createServer(app);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve)
    );
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("bad addr");

    try {
      for (const file of dataFiles) {
        const res = await rawHttpGet(addr.port, `/data/${file}`, {
          Origin: "https://example.com",
        });
        const expectedCt = file.endsWith(".csv")
          ? "text/csv; charset=utf-8"
          : "application/json; charset=utf-8";
        expect(res.status, `/data/${file} status`).toBe(200);
        expect(
          res.headers["access-control-allow-origin"],
          `/data/${file} CORS`
        ).toBe("*");
        expect(
          String(res.headers["content-type"] || "").toLowerCase(),
          `/data/${file} Content-Type`
        ).toBe(expectedCt);
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "vercel.json"), "utf8")
    );
    const findRule = (source: string) =>
      vercelConfig.headers.find(
        (h: { source: string }) => h.source === source
      )?.headers;
    expect(findRule("/data/(.*\\.json)")).toEqual(
      expect.arrayContaining([
        { key: "Content-Type", value: "application/json; charset=utf-8" },
        { key: "Access-Control-Allow-Origin", value: "*" },
      ])
    );
    expect(findRule("/data/(.*\\.csv)")).toEqual(
      expect.arrayContaining([
        { key: "Content-Type", value: "text/csv; charset=utf-8" },
        { key: "Access-Control-Allow-Origin", value: "*" },
      ])
    );
  });

  it("neutralizes CWE-1236 CSV formula injection across ASCII, fullwidth, whitespace, tab/CR, and BOM prefixes without mangling numeric values", () => {
    const formulaPayloads = [
      "=CMD|' /C calc'!A0",
      "+1+1",
      "-2+3",
      "@SUM(A1:A2)",
      "|id",
      "  =1+1",
      "\uFEFF=HYPERLINK(\"https://evil.example\")",
      "\u00A0+cmd",
      "\u3000@sum(1,2)",
      "\t=1+1",
      "\tplain-tab-start",
      "\rplain-cr-start",
      "\uff1d1+1",
      "\uff0b1+1",
      "\uff0d1+1",
      "\uff20SUM(1)",
      "\uff5cid",
    ];

    for (const payload of formulaPayloads) {
      expect(
        CSV_FORMULA_PREFIX_RE.test(payload),
        `CSV_FORMULA_PREFIX_RE must match ${JSON.stringify(payload)}`
      ).toBe(true);
      const encoded = csvCell(payload);
      const parsed = parseCsv(`col\n${encoded}\n`);
      expect(
        parsed[1]![0],
        `csvCell must neutralize ${JSON.stringify(payload)} with leading apostrophe`
      ).toBe(`'${payload}`);
    }

    // Numeric cells (including negative bitcoin_day) stay unquoted numeric strings; non-finite throws
    expect(csvCell(-64)).toBe("-64");
    expect(csvCell(0)).toBe("0");
    expect(csvCell(184292)).toBe("184292");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(() => csvCell(Number.NaN)).toThrow(/Non-finite/);
    expect(() => csvCell(Number.POSITIVE_INFINITY)).toThrow(/Non-finite/);

    // Plain strings without formula prefixes remain untouched; RFC 4180 quoting works cleanly
    expect(csvCell("Bitcoin: A Peer-to-Peer Electronic Cash System")).toBe(
      "Bitcoin: A Peer-to-Peer Electronic Cash System"
    );
    expect(toCsv(["a", "b"], [{ a: "=1+1,2", b: 'say "hi"' }])).toBe(
      'a,b\n"\'=1+1,2","say ""hi"""\n'
    );

    // URL validator rejects unsafe schemes, credentials, port 0, backslashes, and control chars
    for (const badUrl of [
      "javascript:alert(1)",
      "file:///etc/passwd",
      "https://user:pass@example.com/",
      "https://example.com:0/path",
      "https://example.com/\\evil",
      "https://example.com/\u202eevil",
    ]) {
      expect(() => assertSafeHttpUrl(badUrl, "test")).toThrow();
    }
    expect(assertSafeHttpUrl("https://bitcoin.org/bitcoin.pdf", "ok")).toBe(
      "https://bitcoin.org/bitcoin.pdf"
    );

    // End-to-end generator subprocess CWE-1236 verification in isolated temp copy
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "geo-cwe1236-"));
    try {
      const tmpScripts = path.join(tmpDir, "scripts");
      const tmpData = path.join(tmpDir, "client/public/data");
      fs.mkdirSync(tmpScripts, { recursive: true });
      fs.mkdirSync(tmpData, { recursive: true });
      const tmpScript = path.join(tmpScripts, "build-geo-datasets.mjs");
      fs.copyFileSync(GENERATOR_SCRIPT, tmpScript);

      const archiveObj = JSON.parse(
        fs.readFileSync(path.join(DATA_DIR, "satoshi-archive.json"), "utf8")
      );
      const firstSatoshi = archiveObj.items.find(
        (it: { isSatoshi?: boolean }) => it.isSatoshi
      );
      const formulaTitle = '=HYPERLINK("https://evil.example","pwn")';
      firstSatoshi.threadTitle = formulaTitle;
      fs.writeFileSync(
        path.join(tmpData, "satoshi-archive.json"),
        JSON.stringify(archiveObj)
      );
      fs.copyFileSync(
        path.join(DATA_DIR, "satoshi-topic-atlas.json"),
        path.join(tmpData, "satoshi-topic-atlas.json")
      );

      const run = spawnSync(process.execPath, [tmpScript], {
        cwd: tmpDir,
        encoding: "utf8",
      });
      expect(run.status, run.stderr).toBe(0);

      const emittedRows = parseCsv(
        fs.readFileSync(
          path.join(tmpData, "satoshi-archive-index.csv"),
          "utf8"
        )
      );
      const header = emittedRows[0]!;
      const idIdx = header.indexOf("id");
      const titleIdx = header.indexOf("title");
      const targetRow = emittedRows
        .slice(1)
        .find((r) => r[idIdx] === firstSatoshi.id);
      expect(targetRow).toBeDefined();
      expect(targetRow![titleIdx]).toBe(`'${formulaTitle}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
