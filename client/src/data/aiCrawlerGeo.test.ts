import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createApp, hasTraversalOrInvalidEncoding } from "../../../server/index";
import {
  checkCanonicals,
  checkDatasets,
  checkFirstByteHtmlFacts,
  checkLlmsTxt,
  checkNoindex,
  checkRobotsTxt,
  checkSitemapAndLinks,
  evaluateRobotsAccess,
  parseRobotsTxt,
  verifyDistGeo,
} from "../../../scripts/verify-ai-crawler-geo.mjs";
import {
  assertSafePostSlug,
  assertSafePrerenderUrl,
  resolvePrerenderOutFile,
} from "../../../scripts/prerender-routes.mjs";
import { blogPosts } from "./blogPosts";

const CURRENT_DIR =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CURRENT_DIR, "../../..");
const DIST_PUBLIC = path.join(REPO_ROOT, "dist", "public");
const VERIFIER_SCRIPT = path.join(
  REPO_ROOT,
  "scripts",
  "verify-ai-crawler-geo.mjs"
);

function makeValidFixtureDist(rootDir: string) {
  fs.mkdirSync(path.join(rootDir, "data"), { recursive: true });
  fs.mkdirSync(path.join(rootDir, "ai"), { recursive: true });
  fs.mkdirSync(path.join(rootDir, "writing"), { recursive: true });

  fs.writeFileSync(
    path.join(rootDir, "robots.txt"),
    [
      "User-agent: OAI-SearchBot",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: Claude-SearchBot",
      "Allow: /",
      "",
      "User-agent: Googlebot",
      "Allow: /",
      "",
      "User-agent: GPTBot",
      "Allow: /",
      "",
      "User-agent: ClaudeBot",
      "Allow: /",
      "",
      "User-agent: *",
      "Allow: /",
      "",
      "Sitemap: https://bhbtc.xyz/sitemap.xml",
      "",
    ].join("\n"),
    "utf8"
  );

  const ninetyWords = Array.from(
    { length: 90 },
    (_, i) => `fact${i + 1}`
  ).join(" ");

  fs.writeFileSync(
    path.join(rootDir, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Home</title><link rel="canonical" href="https://bhbtc.xyz/" /></head><body><div id="root"><nav><a href="/">Home</a> <a href="/writing">Writing</a> <a href="/data/whitepapers.html">Whitepapers</a> <a href="/data/satoshi-archive-index.html">Archive Index</a> <a href="/llms.txt">llms.txt</a></nav><main><h1>Bitcoin Workstation</h1><p>${ninetyWords}</p></main></div></body></html>`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(rootDir, "writing", "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Writing</title><link rel="canonical" href="https://bhbtc.xyz/writing" /></head><body><div id="root"><main><h1>Research Writing</h1><p>${ninetyWords}</p><a href="/">Home</a></main></div></body></html>`,
    "utf8"
  );

  const wpJson = JSON.stringify({ stages: [{ stage_id: "s1" }] });
  const wpCsv = "stage_id,label\ns1,Stage One\n";
  const idxJson = JSON.stringify({ entries: [{ id: "e1" }] });
  const idxCsv = "id,title\ne1,First Entry\n";

  fs.writeFileSync(path.join(rootDir, "data", "whitepapers.json"), wpJson);
  fs.writeFileSync(path.join(rootDir, "data", "whitepapers.csv"), wpCsv);
  fs.writeFileSync(
    path.join(rootDir, "data", "satoshi-archive-index.json"),
    idxJson
  );
  fs.writeFileSync(
    path.join(rootDir, "data", "satoshi-archive-index.csv"),
    idxCsv
  );

  const wpHtml = `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/data/whitepapers.html" /></head><body><main><h1>Whitepapers</h1><p>${ninetyWords}</p><table><thead><tr><th>stage_id</th><th>label</th></tr></thead><tbody><tr><td>s1</td><td>Stage One</td></tr></tbody></table></main></body></html>`;
  const idxHtml = `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/data/satoshi-archive-index.html" /></head><body><main><h1>Archive Index</h1><p>${ninetyWords}</p><table><thead><tr><th>id</th><th>title</th></tr></thead><tbody><tr><td>e1</td><td>First Entry</td></tr></tbody></table></main></body></html>`;

  fs.writeFileSync(path.join(rootDir, "data", "whitepapers.html"), wpHtml);
  fs.writeFileSync(
    path.join(rootDir, "data", "satoshi-archive-index.html"),
    idxHtml
  );

  const crypto = require("node:crypto") as typeof import("node:crypto");
  const sha = (s: string) =>
    `sha256:${crypto.createHash("sha256").update(s).digest("hex")}`;

  const dpJson = JSON.stringify({
    profile: "data-package",
    resources: [
      {
        name: "whitepapers-json",
        path: "whitepapers.json",
        url: "https://bhbtc.xyz/data/whitepapers.json",
        format: "json",
        bytes: Buffer.byteLength(wpJson),
        hash: sha(wpJson),
        row_count: 1,
      },
      {
        name: "whitepapers-csv",
        path: "whitepapers.csv",
        url: "https://bhbtc.xyz/data/whitepapers.csv",
        format: "csv",
        bytes: Buffer.byteLength(wpCsv),
        hash: sha(wpCsv),
        row_count: 1,
      },
      {
        name: "satoshi-archive-index-json",
        path: "satoshi-archive-index.json",
        url: "https://bhbtc.xyz/data/satoshi-archive-index.json",
        format: "json",
        bytes: Buffer.byteLength(idxJson),
        hash: sha(idxJson),
        row_count: 1,
      },
      {
        name: "satoshi-archive-index-csv",
        path: "satoshi-archive-index.csv",
        url: "https://bhbtc.xyz/data/satoshi-archive-index.csv",
        format: "csv",
        bytes: Buffer.byteLength(idxCsv),
        hash: sha(idxCsv),
        row_count: 1,
      },
    ],
  });
  fs.writeFileSync(path.join(rootDir, "data", "datapackage.json"), dpJson);
  fs.writeFileSync(
    path.join(rootDir, "data", "datapackage.html"),
    `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/data/datapackage.html" /></head><body><main><h1>Data Package</h1><p>${ninetyWords}</p><table><thead><tr><th>name</th></tr></thead><tbody><tr><td>whitepapers</td></tr></tbody></table></main></body></html>`
  );

  fs.writeFileSync(
    path.join(rootDir, "llms.txt"),
    [
      "# bhbtc.xyz Test Index",
      "",
      "- Home: https://bhbtc.xyz/",
      "- Writing: https://bhbtc.xyz/writing",
      "- Data Package: https://bhbtc.xyz/data/datapackage.json",
      "- Whitepapers Table: https://bhbtc.xyz/data/whitepapers.html",
      "- Template Example: https://bhbtc.xyz/q/<id>",
      "",
    ].join("\n"),
    "utf8"
  );

  fs.writeFileSync(
    path.join(rootDir, "sitemap.xml"),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      "  <url><loc>https://bhbtc.xyz/</loc></url>",
      "  <url><loc>https://bhbtc.xyz/writing</loc></url>",
      "  <url><loc>https://bhbtc.xyz/data/whitepapers.html</loc></url>",
      "  <url><loc>https://bhbtc.xyz/data/satoshi-archive-index.html</loc></url>",
      "  <url><loc>https://bhbtc.xyz/llms.txt</loc></url>",
      "</urlset>",
      "",
    ].join("\n"),
    "utf8"
  );
}

function rawGet(
  port: number,
  rawPath: string
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: rawPath, method: "GET" },
      (res) => {
        let body = "";
        res.on("data", (c) => {
          body += c;
        });
        res.on("end", () =>
          resolve({ status: res.statusCode ?? 0, headers: res.headers, body })
        );
      }
    );
    req.on("error", reject);
    req.end();
  });
}

describe("Dec-2026 AI-crawler GEO pre-deploy verifier & fixture regressions", () => {
  it("passes all 7 offline GEO checks on a valid dist fixture and rejects every individual failure mode", () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-geo-audit-"));
    try {
      const validDir = path.join(tmpRoot, "valid");
      makeValidFixtureDist(validDir);
      const baseline = verifyDistGeo({ distDir: validDir });
      expect(baseline.failures).toEqual([]);
      expect(baseline.ok).toBe(true);

      // Check 1: RFC 9309 longest-match precedence + accidental Disallow: / + missing GPTBot/ClaudeBot
      const parsedRfc = parseRobotsTxt(
        [
          "User-agent: OAI-SearchBot",
          "Disallow: /private/",
          "Allow: /private/public-fact",
          "User-agent: *",
          "Disallow: /",
        ].join("\n")
      );
      expect(
        evaluateRobotsAccess(parsedRfc, "OAI-SearchBot", "/private/secret")
          .allowed
      ).toBe(false);
      expect(
        evaluateRobotsAccess(parsedRfc, "OAI-SearchBot", "/private/public-fact")
          .allowed
      ).toBe(true);
      expect(
        evaluateRobotsAccess(parsedRfc, "PerplexityBot", "/").allowed
      ).toBe(false);

      // RFC 9309 blank line ends preceding User-agent group (no bleed from Foo into Bar)
      const blankSepParsed = parseRobotsTxt(
        [
          "User-agent: OAI-SearchBot",
          "",
          "User-agent: PerplexityBot",
          "Disallow: /",
        ].join("\n")
      );
      expect(
        evaluateRobotsAccess(blankSepParsed, "OAI-SearchBot", "/").allowed
      ).toBe(true);
      expect(
        evaluateRobotsAccess(blankSepParsed, "PerplexityBot", "/").allowed
      ).toBe(false);

      // RFC 9309 comment-only line inside group must NOT drop subsequent Disallow,
      // empty Allow: must be ignored (not treated as Allow: /), and UTF-8 BOM must be stripped
      const commentInGroupParsed = parseRobotsTxt(
        [
          "\uFEFFUser-agent: GPTBot",
          "# Explicitly block training crawler",
          "Disallow: /",
          "Allow:",
        ].join("\n")
      );
      expect(
        evaluateRobotsAccess(commentInGroupParsed, "GPTBot", "/").allowed
      ).toBe(false);

      const badRobotsDir = path.join(tmpRoot, "bad-robots");
      makeValidFixtureDist(badRobotsDir);
      fs.writeFileSync(
        path.join(badRobotsDir, "robots.txt"),
        "User-agent: *\nDisallow: /\n"
      );
      const r1 = checkRobotsTxt(badRobotsDir);
      expect(r1.ok).toBe(false);
      expect(r1.failures.join("\n")).toContain("accidentally blocks");
      expect(r1.failures.join("\n")).toContain("GPTBot");

      // Check 3: empty SPA shell (<80 words) & missing sibling <table> HTML
      const badFactsDir = path.join(tmpRoot, "bad-facts");
      makeValidFixtureDist(badFactsDir);
      fs.writeFileSync(
        path.join(badFactsDir, "index.html"),
        '<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/" /></head><body><div id="root"></div><script>/* hydrated */</script></body></html>'
      );
      fs.rmSync(path.join(badFactsDir, "data", "whitepapers.html"));
      const r3 = checkFirstByteHtmlFacts(badFactsDir);
      expect(r3.ok).toBe(false);
      expect(r3.failures.join("\n")).toContain("empty/thin SPA mount #root");
      expect(r3.failures.join("\n")).toContain("data/whitepapers.html");

      // Check 3: JS-only table (no raw <table><thead><th> outside <script>)
      const jsTableDir = path.join(tmpRoot, "js-table");
      makeValidFixtureDist(jsTableDir);
      fs.writeFileSync(
        path.join(jsTableDir, "data", "whitepapers.html"),
        `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/data/whitepapers.html" /></head><body><main><p>${Array.from({ length: 85 }, (_, i) => `w${i}`).join(" ")}</p><div id="tbl"></div><script>document.getElementById("tbl").innerHTML="<table><thead><tr><th>a</th></tr></thead><tbody></tbody></table>"</script></main></body></html>`
      );
      const r3b = checkFirstByteHtmlFacts(jsTableDir);
      expect(r3b.ok).toBe(false);
      expect(r3b.failures.join("\n")).toContain("missing raw static table");

      // Check 4: canonical after 64KB, duplicate canonicals, *.github.io / *.pages.dev
      const badCanonDir = path.join(tmpRoot, "bad-canon");
      makeValidFixtureDist(badCanonDir);
      const padding = "x".repeat(66000);
      fs.writeFileSync(
        path.join(badCanonDir, "index.html"),
        `<!doctype html><html><head><!-- ${padding} --><link rel="canonical" href="https://bhbtc.xyz/" /></head><body><p>ok</p></body></html>`
      );
      fs.writeFileSync(
        path.join(badCanonDir, "writing", "index.html"),
        `<!doctype html><html><head><link rel="canonical" href="https://beihaili.github.io/writing" /></head><body><p>ok</p></body></html>`
      );
      const r4 = checkCanonicals(badCanonDir);
      expect(r4.ok).toBe(false);
      expect(r4.failures.join("\n")).toContain("first 65536 bytes");
      expect(r4.failures.join("\n")).toContain("never github.io/pages.dev");

      const dupCanonDir = path.join(tmpRoot, "dup-canon");
      makeValidFixtureDist(dupCanonDir);
      fs.writeFileSync(
        path.join(dupCanonDir, "writing", "index.html"),
        `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/" /></head><body><p>dup</p></body></html>`
      );
      const r4Dup = checkCanonicals(dupCanonDir);
      expect(r4Dup.ok).toBe(false);
      expect(r4Dup.failures.join("\n")).toContain("Duplicate canonical");

      // Check 4 extra: commented-out, script-embedded, or <body>-only canonicals must fail
      const spoofCanonDir = path.join(tmpRoot, "spoof-canon");
      makeValidFixtureDist(spoofCanonDir);
      fs.writeFileSync(
        path.join(spoofCanonDir, "index.html"),
        `<!doctype html><html><head><!-- <link rel="canonical" href="https://bhbtc.xyz/" /> --></head><body><p>commented</p></body></html>`
      );
      fs.writeFileSync(
        path.join(spoofCanonDir, "writing", "index.html"),
        `<!doctype html><html><head><title>Writing</title></head><body><link rel="canonical" href="https://bhbtc.xyz/writing" /><p>in body</p></body></html>`
      );
      const r4Spoof = checkCanonicals(spoofCanonDir);
      expect(r4Spoof.ok).toBe(false);
      expect(r4Spoof.failures.join("\n")).toContain("found 0");
      expect(r4Spoof.failures.join("\n")).toContain("<head>...</head>");

      // Check 5: accidental production noindex
      const noindexDir = path.join(tmpRoot, "bad-noindex");
      makeValidFixtureDist(noindexDir);
      fs.writeFileSync(
        path.join(noindexDir, "writing", "index.html"),
        `<!doctype html><html><head><meta name="robots" content="index, noindex" /><link rel="canonical" href="https://bhbtc.xyz/writing" /></head><body><p>nope</p></body></html>`
      );
      const r5 = checkNoindex(noindexDir);
      expect(r5.ok).toBe(false);
      expect(r5.failures.join("\n")).toContain("accidental production noindex");

      // Check 6: /llms.txt soft-200 HTML & broken local link & >100KB
      const badLlmsDir = path.join(tmpRoot, "bad-llms");
      makeValidFixtureDist(badLlmsDir);
      fs.writeFileSync(
        path.join(badLlmsDir, "llms.txt"),
        "<!doctype html><html><body>SPA shell</body></html>"
      );
      const r6a = checkLlmsTxt(badLlmsDir);
      expect(r6a.ok).toBe(false);
      expect(r6a.failures.join("\n")).toContain("HTML instead of Markdown");

      fs.writeFileSync(
        path.join(badLlmsDir, "llms.txt"),
        "# Valid Heading\n- Broken: https://bhbtc.xyz/does-not-exist\n"
      );
      const r6b = checkLlmsTxt(badLlmsDir);
      expect(r6b.ok).toBe(false);
      expect(r6b.failures.join("\n")).toContain("does not resolve");

      // Check 7: soft-200 HTML inside JSON/CSV + datapackage path traversal
      const badDataDir = path.join(tmpRoot, "bad-data");
      makeValidFixtureDist(badDataDir);
      fs.writeFileSync(
        path.join(badDataDir, "data", "whitepapers.csv"),
        "<!doctype html><html><body>404 rewrite</body></html>"
      );
      fs.writeFileSync(
        path.join(badDataDir, "data", "whitepapers.json"),
        "<!doctype html><html><body>404 rewrite</body></html>"
      );
      const r7 = checkDatasets(badDataDir);
      expect(r7.ok).toBe(false);
      expect(r7.failures.join("\n")).toContain("whitepapers.csv: contains HTML markup (soft-200 HTML");
      expect(r7.failures.join("\n")).toContain("whitepapers.json: contains HTML markup (soft-200 HTML");

      const badDpDir = path.join(tmpRoot, "bad-dp");
      makeValidFixtureDist(badDpDir);
      const dpObj = JSON.parse(
        fs.readFileSync(path.join(badDpDir, "data", "datapackage.json"), "utf8")
      );
      dpObj.resources[0].path = "../index.html";
      dpObj.resources[1].schema = {
        fields: [
          { name: "wrong_col", type: "string" },
          { name: "label", type: "string" },
        ],
      };
      fs.writeFileSync(
        path.join(badDpDir, "data", "datapackage.json"),
        JSON.stringify(dpObj)
      );
      const r7Dp = checkDatasets(badDpDir);
      expect(r7Dp.ok).toBe(false);
      expect(r7Dp.failures.join("\n")).toContain("resource missing on disk");
      expect(r7Dp.failures.join("\n")).toContain("CSV schema header mismatch");

      // Check 8: sitemap URL not linked in raw HTML / invalid XML / legacy route / missing target
      const badSitemapDir = path.join(tmpRoot, "bad-sitemap");
      makeValidFixtureDist(badSitemapDir);
      fs.mkdirSync(path.join(badSitemapDir, "orphan"), { recursive: true });
      fs.writeFileSync(
        path.join(badSitemapDir, "orphan", "index.html"),
        `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/orphan" /></head><body><p>orphan page</p></body></html>`
      );
      fs.writeFileSync(
        path.join(badSitemapDir, "sitemap.xml"),
        [
          '<?xml version="1.0"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          "  <url><loc>https://bhbtc.xyz/</loc></url>",
          "  <url><loc>https://bhbtc.xyz/orphan</loc></url>",
          "  <url><loc>https://bhbtc.xyz/data/whitepapers.csv</loc></url>",
          "  <url><loc>https://bhbtc.xyz/data/whitepapers.json</loc></url>",
          "  <url><loc>https://bhbtc.xyz/llms.txt?utm=1</loc></url>",
          "  <url><loc>https://bhbtc.xyz/missing-route</loc></url>",
          "  <url><loc>https://bhbtc.xyz/ai</loc></url>",
          "  <url><loc>https://bhbtc.xyz/writing</loc><changefreq>weekly</url>",
          "</urlset>",
        ].join("\n")
      );
      const r8 = checkSitemapAndLinks(badSitemapDir);
      expect(r8.ok).toBe(false);
      expect(r8.failures.join("\n")).toContain("does not resolve");
      expect(r8.failures.join("\n")).toContain("NOT linked via raw <a href=");
      expect(r8.failures.join("\n")).toContain("legacy non-canonical route");
      expect(r8.failures.join("\n")).toContain("unclosed or trailing XML");
      expect(r8.failures.join("\n")).toContain("whitepapers.csv");
      expect(r8.failures.join("\n")).toContain("whitepapers.json");
      expect(r8.failures.join("\n")).toContain("not an HTML page with canonical");
      expect(r8.failures.join("\n")).toContain("query string or fragment");

      // Check 6 extra: >100KB llms.txt fails
      const bigLlmsDir = path.join(tmpRoot, "big-llms");
      makeValidFixtureDist(bigLlmsDir);
      fs.writeFileSync(
        path.join(bigLlmsDir, "llms.txt"),
        `# Big\n${"a".repeat(102400)}\n`
      );
      expect(checkLlmsTxt(bigLlmsDir).ok).toBe(false);

      // Check 4 extra: trailing slash canonical mismatch & pages.dev host
      const slashCanonDir = path.join(tmpRoot, "slash-canon");
      makeValidFixtureDist(slashCanonDir);
      fs.writeFileSync(
        path.join(slashCanonDir, "writing", "index.html"),
        `<!doctype html><html><head><link rel="canonical" href="https://bhbtc.xyz/writing/" /></head><body><p>slash</p></body></html>`
      );
      expect(checkCanonicals(slashCanonDir).failures.join("\n")).toContain(
        "canonical URL path mismatch"
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("passes ALL 7 offline Dec-2026 GEO checks on the built bhbtc-website dist/public output", () => {
    expect(
      fs.existsSync(path.join(DIST_PUBLIC, "index.html")),
      "dist/public/index.html must exist (run npm run build)"
    ).toBe(true);

    const res = verifyDistGeo({ distDir: DIST_PUBLIC });
    expect(res.failures).toEqual([]);
    expect(res.ok).toBe(true);
    expect(res.checks).toHaveLength(7);
    for (const c of res.checks) {
      expect(c.ok, `${c.check} failed: ${c.failures.join("; ")}`).toBe(true);
    }

    // Also verify CLI exits 0 cleanly
    const cli = spawnSync(process.execPath, [VERIFIER_SCRIPT], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    expect(cli.status).toBe(0);
    expect(cli.stdout).toContain("ALL 7 OFFLINE GEO CHECKS PASSED");
  });

  it("serves pre-rendered route canonicals, raw HTML tables, and >=80 words over Express HTTP without JS", async () => {
    const app = createApp(DIST_PUBLIC);
    const server = http.createServer(app);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve)
    );
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("bad addr");

    try {
      const routesToCheck: Array<[string, string]> = [
        ["/", "https://bhbtc.xyz/"],
        ["/writing", "https://bhbtc.xyz/writing"],
        ["/projects", "https://bhbtc.xyz/projects"],
        ["/about", "https://bhbtc.xyz/about"],
        ["/contact", "https://bhbtc.xyz/contact"],
        [
          `/writing/${blogPosts[0]!.id}`,
          `https://bhbtc.xyz/writing/${blogPosts[0]!.id}`,
        ],
        [
          "/data/whitepapers.html",
          "https://bhbtc.xyz/data/whitepapers.html",
        ],
        [
          "/data/satoshi-archive-index.html",
          "https://bhbtc.xyz/data/satoshi-archive-index.html",
        ],
        ["/q/email-1", "https://bhbtc.xyz/q/email-1"],
        ["/q/p2p-post14", "https://bhbtc.xyz/q/p2p-post14"],
      ];

      for (const [routePath, expectedCanonical] of routesToCheck) {
        const res = await rawGet(addr.port, routePath);
        expect(res.status, `${routePath} HTTP status`).toBe(200);
        expect(String(res.headers["content-type"])).toContain("text/html");
        expect(res.body, `${routePath} canonical`).toContain(
          `<link rel="canonical" href="${expectedCanonical}" />`
        );
        expect(res.body).not.toContain('name="robots" content="noindex"');
        expect(res.body).not.toMatch(/<div\s+id=["']root["']\s*><\/div>/i);
      }

      const wpHtml = await rawGet(addr.port, "/data/whitepapers.html");
      expect(wpHtml.body).toContain("<table>");
      expect(wpHtml.body).toContain("<thead>");
      expect(wpHtml.body).toContain("<th>");
      expect(wpHtml.body).toContain("bitcoin-org-canonical");

      const idxHtml = await rawGet(
        addr.port,
        "/data/satoshi-archive-index.html"
      );
      expect(idxHtml.body).toContain("<table>");
      expect(idxHtml.body).toContain("<thead>");
      expect(idxHtml.body).toContain("<th>");
      expect(idxHtml.body).toContain("topic198-msg1647");

      // Astra W3-61 P1-3: Live Express HTTP returns real 404 (never soft-200 HTML) on missing /data/*.{json,csv}
      // and exact application/json or text/csv MIME on real datasets.
      for (const missingEndpoint of [
        "/data/definitely-missing.json",
        "/data/missing.csv",
        "/data%2fmissing.json",
        "/%64ata/missing.csv",
      ]) {
        const miss = await rawGet(addr.port, missingEndpoint);
        expect(miss.status, `expected real 404 for ${missingEndpoint}`).toBe(404);
        expect(String(miss.headers["content-type"] || "")).toContain("text/plain");
        expect(miss.body).not.toMatch(/<!doctype html/i);
      }

      const liveDp = await rawGet(addr.port, "/data/datapackage.json");
      expect(liveDp.status).toBe(200);
      expect(String(liveDp.headers["content-type"]).toLowerCase()).toBe(
        "application/json; charset=utf-8"
      );
      expect(JSON.parse(liveDp.body).profile).toBe("data-package");

      const liveWpCsv = await rawGet(addr.port, "/data/whitepapers.csv");
      expect(liveWpCsv.status).toBe(200);
      expect(String(liveWpCsv.headers["content-type"]).toLowerCase()).toBe(
        "text/csv; charset=utf-8"
      );
      expect(liveWpCsv.body.startsWith("stage_id,")).toBe(true);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("enforces Astra W3-61 P1-1 slug/path containment and P1-2 URL protocol validation in prerender-routes.mjs", () => {
    // P1-1: strict post slug allowlist & DIST_PUBLIC path.relative containment
    expect(assertSafePostSlug("boss-challenge-route-builder")).toBe(
      "boss-challenge-route-builder"
    );
    for (const badSlug of [
      "../../outside",
      "../escape",
      "post/nested",
      "post\\back",
      "-leading-dash",
      "UPPERCASE",
      "post.html",
      "",
    ]) {
      expect(() => assertSafePostSlug(badSlug), badSlug).toThrow();
    }

    const fakeDist = path.join(os.tmpdir(), "fake-dist-public");
    expect(resolvePrerenderOutFile(fakeDist, "/")).toBe(
      path.join(path.resolve(fakeDist), "index.html")
    );
    expect(resolvePrerenderOutFile(fakeDist, "/writing/post-1")).toBe(
      path.join(path.resolve(fakeDist), "writing", "post-1", "index.html")
    );
    for (const badRoute of [
      "/writing/../../outside",
      "/../outside",
      "/writing/./post-1",
      "/writing\\evil",
      "relative-no-slash",
    ]) {
      expect(() => resolvePrerenderOutFile(fakeDist, badRoute), badRoute).toThrow();
    }

    // P1-2: URL protocol validation before href injection
    expect(assertSafePrerenderUrl("https://github.com/beihaili/sats4tokens")).toBe(
      "https://github.com/beihaili/sats4tokens"
    );
    expect(assertSafePrerenderUrl("mailto:libohan0218@gmail.com")).toBe(
      "mailto:libohan0218@gmail.com"
    );
    expect(assertSafePrerenderUrl("/data/whitepapers.html")).toBe(
      "/data/whitepapers.html"
    );
    for (const badUrl of [
      "javascript:alert(document.domain)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://evil.example/file",
      "ws://evil.example/socket",
      "//evil.example/phish",
      "/\\evil.example/phish",
      "https://user:pass@evil.example/",
      "https://evil.example:0/path",
      "mailto:a@b.com%0d%0abcc:evil@x.com",
      "",
    ]) {
      expect(() => assertSafePrerenderUrl(badUrl, "test"), badUrl).toThrow();
    }
  });

  it("blocks encoded slashes, percent-encoded symlink escapes, case-drift, and soft-200 HTML on missing /data/*.{json,csv} in Express prerender routing", async () => {
    const tmpStatic = fs.mkdtempSync(
      path.join(os.tmpdir(), "bhbtc-prerender-sec-")
    );
    const outsideDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "bhbtc-prerender-out-")
    );
    try {
      fs.mkdirSync(path.join(tmpStatic, "ai"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "data"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "email-1"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "sym-escape"), {
        recursive: true,
      });
      fs.mkdirSync(path.join(tmpStatic, "writing", "post-1"), {
        recursive: true,
      });
      fs.mkdirSync(path.join(tmpStatic, "writing", "sym-route"), {
        recursive: true,
      });
      fs.mkdirSync(path.join(tmpStatic, "inside-trap"), { recursive: true });

      fs.writeFileSync(
        path.join(tmpStatic, "index.html"),
        "<!doctype html><html><body>ROOT_SPA_SHELL</body></html>"
      );
      fs.writeFileSync(path.join(tmpStatic, "llms.txt"), "# llms\n");
      fs.writeFileSync(
        path.join(tmpStatic, "robots.txt"),
        "User-agent: *\nAllow: /\n"
      );
      fs.writeFileSync(
        path.join(tmpStatic, "sitemap.xml"),
        '<?xml version="1.0"?><urlset></urlset>\n'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "ai", "profile.json"),
        '{"ok":true}'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "data", "whitepapers.json"),
        '{"stages":[]}'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "data", "whitepapers.csv"),
        "stage_id,label\ns1,Stage 1\n"
      );
      fs.writeFileSync(
        path.join(tmpStatic, "q", "email-1", "index.html"),
        "<!doctype html><html><body>QUOTE_OK</body></html>"
      );
      fs.writeFileSync(
        path.join(tmpStatic, "writing", "index.html"),
        "<!doctype html><html><body>PRERENDER_WRITING</body></html>"
      );
      fs.writeFileSync(
        path.join(tmpStatic, "writing", "post-1", "index.html"),
        "<!doctype html><html><body>PRERENDER_POST_1</body></html>"
      );

      const secretJson = path.join(outsideDir, "secret.json");
      const secretHtml = path.join(outsideDir, "secret.html");
      fs.writeFileSync(secretJson, '{"secret":"OUTSIDE_SECRET_JSON"}');
      fs.writeFileSync(secretHtml, "OUTSIDE_SECRET_HTML");

      fs.symlinkSync(secretJson, path.join(tmpStatic, "ai", "leak.json"));
      fs.symlinkSync(
        secretHtml,
        path.join(tmpStatic, "q", "sym-escape", "index.html")
      );
      fs.symlinkSync(
        secretHtml,
        path.join(tmpStatic, "writing", "sym-route", "index.html")
      );
      fs.symlinkSync(
        secretHtml,
        path.join(tmpStatic, "inside-trap", "index.html")
      );
      fs.symlinkSync(
        path.join(tmpStatic, "inside-trap"),
        path.join(tmpStatic, "writing", "sym-inside")
      );

      const app = createApp(tmpStatic);
      const server = http.createServer(app);
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve)
      );
      const addr = server.address();
      if (!addr || typeof addr === "string") throw new Error("bad addr");

      try {
        const blocked404Paths = [
          // Encoded slashes (%2f / %2F / %252f)
          "/data%2fmissing.json",
          "/data%2Fmissing.csv",
          "/data%252fmissing.json",
          "/q%2fsym-escape%2findex.html",
          "/ai%2fleak.json",
          "/writing%2fpost-1",
          "/Q%2femail-1/index.html",
          // Percent-encoded filename/prefix symlink escapes
          "/ai/%6ceak.json",
          "/%61i/leak.json",
          "/q/%73ym-escape/index.html",
          "/%77riting/sym-route",
          "/%77riting/sym-route/",
          "/writing/sym-route",
          "/writing/sym-route/",
          "/writing/sym-inside",
          "/writing/sym-inside/",
          // Missing /data/*.json & /data/*.csv (raw, percent-encoded, case-drift) + bare /data + unknown machine/asset extensions (Astra W3-64 A2) -> real 404, never soft-200 HTML
          "/data",
          "/DATA",
          "/data/missing.json",
          "/data/missing.csv",
          "/%64ata/missing.json",
          "/%64ata/missing.csv",
          "/DATA/missing.json",
          "/DATA/whitepapers.json",
          "/%44ATA/whitepapers.json",
          "/missing.json",
          "/missing.csv",
          "/app.js",
          "/bundle.css",
          "/bundle.js.map",
          "/feed.xml",
          "/notes.txt",
          "/logo.png",
          "/icon.svg",
          "/favicon.ico",
          "/LLMS.TXT",
          "/ROBOTS.TXT",
          "/SITEMAP.XML",
          // Traversal & dot-segments on prerendered routes (.. , %2e%2e , single-dot . / %2e)
          "/writing/..",
          "/writing/%2e%2e/llms.txt",
          "/writing/%252e%252e/llms.txt",
          "/writing/./post-1",
          "/writing/%2e/post-1",
        ];

        for (const p of blocked404Paths) {
          const res = await rawGet(addr.port, p);
          expect(res.status, `expected 404 for ${p}`).toBe(404);
          expect(res.body, `must not leak secret for ${p}`).not.toContain(
            "OUTSIDE_SECRET"
          );
          expect(res.body, `must not return soft-200 SPA for ${p}`).not.toContain(
            "ROOT_SPA_SHELL"
          );
        }

        // Valid prerendered & static routes still work cleanly
        const writingRes = await rawGet(addr.port, "/writing");
        expect(writingRes.status).toBe(200);
        expect(writingRes.body).toContain("PRERENDER_WRITING");

        const postRes = await rawGet(addr.port, "/writing/post-1");
        expect(postRes.status).toBe(200);
        expect(postRes.body).toContain("PRERENDER_POST_1");

        const aiRes = await rawGet(addr.port, "/ai");
        expect(aiRes.status).toBe(200);
        expect(aiRes.body).toContain("ROOT_SPA_SHELL");

        const wpJsonRes = await rawGet(addr.port, "/data/whitepapers.json");
        expect(wpJsonRes.status).toBe(200);
        expect(wpJsonRes.headers["access-control-allow-origin"]).toBe("*");

        const wpCsvRes = await rawGet(addr.port, "/data/whitepapers.csv");
        expect(wpCsvRes.status).toBe(200);
        expect(wpCsvRes.headers["access-control-allow-origin"]).toBe("*");
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }

      // Astra W3-64 A4: final root index.html fallback must verify realpath containment (never follow escaping symlink)
      const symSpaStatic = fs.mkdtempSync(
        path.join(os.tmpdir(), "bhbtc-sym-spa-")
      );
      try {
        fs.symlinkSync(secretHtml, path.join(symSpaStatic, "index.html"));
        const symApp = createApp(symSpaStatic);
        const symSrv = http.createServer(symApp);
        await new Promise<void>((resolve) =>
          symSrv.listen(0, "127.0.0.1", resolve)
        );
        const symAddr = symSrv.address();
        if (!symAddr || typeof symAddr === "string") throw new Error("bad addr");
        try {
          const escapedFallback = await rawGet(symAddr.port, "/does-not-exist");
          expect(escapedFallback.status).toBe(404);
          expect(escapedFallback.body).not.toContain("OUTSIDE_SECRET_HTML");
        } finally {
          await new Promise<void>((resolve) => symSrv.close(() => resolve()));
        }
      } finally {
        fs.rmSync(symSpaStatic, { recursive: true, force: true });
      }

      // Astra W3-64 A1: vercel.json SPA catch-all rewrite excludes bare /data, /DATA/*, and static/machine extensions
      const vercelCfg = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, "vercel.json"), "utf8")
      );
      const spaCatchAllRe = new RegExp(`^${vercelCfg.rewrites[0].source}$`);
      for (const excluded of [
        "/data",
        "/data/missing.json",
        "/DATA/missing.json",
        "/Data",
        "/missing.json",
        "/missing.csv",
        "/app.js",
        "/style.css",
        "/feed.xml",
        "/notes.txt",
        "/img.png",
        "/icon.svg",
        "/favicon.ico",
      ]) {
        expect(
          spaCatchAllRe.test(excluded),
          `vercel.json SPA catch-all must NOT rewrite ${excluded}`
        ).toBe(false);
      }
      for (const spaAllowed of ["/ai", "/lab", "/nonexistent-qa"]) {
        expect(
          spaCatchAllRe.test(spaAllowed),
          `vercel.json SPA catch-all should still rewrite ${spaAllowed}`
        ).toBe(true);
      }
    } finally {
      fs.rmSync(tmpStatic, { recursive: true, force: true });
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  it("closes all Astra W3-77 Part A PoCs: prerender symlink escape + /\\ redirect, datapackage symlink escape, and %5c/%2e encoding parity", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-w377-"));
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-w377-out-"));
    try {
      // -----------------------------------------------------------------------
      // PoC 1: scripts/prerender-routes.mjs — resolvePrerenderOutFile symlink containment
      //        & assertSafePrerenderUrl backslash (/\\evil.example/) rejection
      // -----------------------------------------------------------------------
      const prerenderDist = path.join(tmpRoot, "prerender-dist");
      fs.mkdirSync(path.join(prerenderDist, "writing", "post-ok"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(prerenderDist, "index.html"),
        "<!doctype html><html><body>ok</body></html>"
      );

      // Symlink escape PoC: dist/writing/evil -> /tmp/outside
      fs.symlinkSync(outsideDir, path.join(prerenderDist, "writing", "evil"));
      expect(() =>
        resolvePrerenderOutFile(prerenderDist, "/writing/evil")
      ).toThrow(/symlink/i);
      expect(() =>
        resolvePrerenderOutFile(prerenderDist, "/writing/evil/nested")
      ).toThrow(/symlink/i);

      // Dangling symlink component: dist/writing/dangling -> /tmp/outside/nonexistent
      fs.symlinkSync(
        path.join(outsideDir, "nonexistent"),
        path.join(prerenderDist, "writing", "dangling")
      );
      expect(() =>
        resolvePrerenderOutFile(prerenderDist, "/writing/dangling")
      ).toThrow(/symlink/i);

      // Final index.html symlink escape: dist/writing/post-sym/index.html -> /tmp/outside/pwn.html
      const outsideHtml = path.join(outsideDir, "pwn.html");
      fs.writeFileSync(outsideHtml, "OUTSIDE_PWN");
      fs.mkdirSync(path.join(prerenderDist, "writing", "post-sym"), {
        recursive: true,
      });
      fs.symlinkSync(
        outsideHtml,
        path.join(prerenderDist, "writing", "post-sym", "index.html")
      );
      expect(() =>
        resolvePrerenderOutFile(prerenderDist, "/writing/post-sym")
      ).toThrow(/symlink/i);

      // Root index.html symlink escape: dist/index.html -> /tmp/outside/pwn.html
      const rootSymDist = path.join(tmpRoot, "root-sym-dist");
      fs.mkdirSync(rootSymDist, { recursive: true });
      fs.symlinkSync(outsideHtml, path.join(rootSymDist, "index.html"));
      expect(() => resolvePrerenderOutFile(rootSymDist, "/")).toThrow(/symlink/i);

      // Symlinked distRoot itself must also be rejected
      const symDistRoot = path.join(tmpRoot, "sym-dist-root");
      fs.symlinkSync(outsideDir, symDistRoot);
      expect(() => resolvePrerenderOutFile(symDistRoot, "/writing")).toThrow(
        /symlink/i
      );

      // Double-leading-slash routePath must be rejected
      expect(() =>
        resolvePrerenderOutFile(prerenderDist, "//writing/post-ok")
      ).toThrow();

      // Legitimate real directories & non-existent children under real distRoot still pass
      expect(resolvePrerenderOutFile(prerenderDist, "/")).toBe(
        path.join(path.resolve(prerenderDist), "index.html")
      );
      expect(resolvePrerenderOutFile(prerenderDist, "/writing/post-ok")).toBe(
        path.join(path.resolve(prerenderDist), "writing", "post-ok", "index.html")
      );
      expect(resolvePrerenderOutFile(prerenderDist, "/writing/new-post")).toBe(
        path.join(path.resolve(prerenderDist), "writing", "new-post", "index.html")
      );

      // WHATWG /\ cross-site redirect & backslash guards in assertSafePrerenderUrl
      for (const badBackslashUrl of [
        "/\\evil.example/",
        "/\\evil.example/phish",
        "\\evil.example",
        "\\\\evil.example/",
        "/path\\with\\backslash",
        "https://bhbtc.xyz\\@evil.example/",
      ]) {
        expect(
          () => assertSafePrerenderUrl(badBackslashUrl, "w377-url"),
          `expected assertSafePrerenderUrl to reject ${badBackslashUrl}`
        ).toThrow();
      }

      // -----------------------------------------------------------------------
      // PoC 2: scripts/verify-ai-crawler-geo.mjs — datapackage.json symlink escape
      //        dist/data/link.csv -> /tmp/outside.csv
      // -----------------------------------------------------------------------
      const outsideCsvPath = path.join(outsideDir, "outside.csv");
      const outsideCsvContent = "id,secret\n1,OUTSIDE_DATASET_SECRET\n";
      fs.writeFileSync(outsideCsvPath, outsideCsvContent, "utf8");
      const outsideCsvHash = `sha256:${crypto
        .createHash("sha256")
        .update(outsideCsvContent)
        .digest("hex")}`;

      const symDataDist = path.join(tmpRoot, "sym-data-dist");
      makeValidFixtureDist(symDataDist);
      fs.symlinkSync(
        outsideCsvPath,
        path.join(symDataDist, "data", "link.csv")
      );
      const symDpPath = path.join(symDataDist, "data", "datapackage.json");
      const symDp = JSON.parse(fs.readFileSync(symDpPath, "utf8"));
      symDp.resources.push({
        name: "escaped-link-csv",
        path: "link.csv",
        url: "https://bhbtc.xyz/data/link.csv",
        format: "csv",
        bytes: Buffer.byteLength(outsideCsvContent),
        hash: outsideCsvHash,
        row_count: 1,
        schema: {
          fields: [
            { name: "id", type: "string" },
            { name: "secret", type: "string" },
          ],
        },
      });
      fs.writeFileSync(symDpPath, JSON.stringify(symDp), "utf8");

      const symDataRes = checkDatasets(symDataDist);
      expect(symDataRes.ok).toBe(false);
      expect(symDataRes.failures.join("\n")).toContain(
        "escapes data directory via symlink: data/link.csv"
      );

      // Subdirectory symlink escape: dist/data/ext -> /tmp/outside
      const symSubdirDist = path.join(tmpRoot, "sym-subdir-dist");
      makeValidFixtureDist(symSubdirDist);
      fs.symlinkSync(outsideDir, path.join(symSubdirDist, "data", "ext"));
      const subDpPath = path.join(symSubdirDist, "data", "datapackage.json");
      const subDp = JSON.parse(fs.readFileSync(subDpPath, "utf8"));
      subDp.resources.push({
        name: "escaped-subdir-csv",
        path: "ext/outside.csv",
        url: "https://bhbtc.xyz/data/ext/outside.csv",
        format: "csv",
        bytes: Buffer.byteLength(outsideCsvContent),
        hash: outsideCsvHash,
        row_count: 1,
      });
      fs.writeFileSync(subDpPath, JSON.stringify(subDp), "utf8");

      const symSubdirRes = checkDatasets(symSubdirDist);
      expect(symSubdirRes.ok).toBe(false);
      expect(symSubdirRes.failures.join("\n")).toContain(
        "escapes data directory via symlink: data/ext/outside.csv"
      );

      // Internal symlink inside data/ (alias.csv -> whitepapers.csv) must also be rejected
      const internalSymDist = path.join(tmpRoot, "internal-sym-dist");
      makeValidFixtureDist(internalSymDist);
      fs.symlinkSync(
        path.join(internalSymDist, "data", "whitepapers.csv"),
        path.join(internalSymDist, "data", "alias.csv")
      );
      const intDpPath = path.join(internalSymDist, "data", "datapackage.json");
      const intDp = JSON.parse(fs.readFileSync(intDpPath, "utf8"));
      const wpCsvBuf = fs.readFileSync(
        path.join(internalSymDist, "data", "whitepapers.csv")
      );
      intDp.resources.push({
        name: "internal-alias-csv",
        path: "alias.csv",
        url: "https://bhbtc.xyz/data/alias.csv",
        format: "csv",
        bytes: wpCsvBuf.byteLength,
        hash: `sha256:${crypto.createHash("sha256").update(wpCsvBuf).digest("hex")}`,
        row_count: 1,
      });
      fs.writeFileSync(intDpPath, JSON.stringify(intDp), "utf8");

      const intSymRes = checkDatasets(internalSymDist);
      expect(intSymRes.ok).toBe(false);
      expect(intSymRes.failures.join("\n")).toContain(
        "must not be a symlink: data/alias.csv"
      );

      // -----------------------------------------------------------------------
      // PoC 3: server/index.ts — %5c and %2e percent-encoding parity with %2f
      // -----------------------------------------------------------------------
      const parityBlockedPaths = [
        // Encoded slash (%2f)
        "/data%2fmissing.json",
        "/data%2Fmissing.csv",
        "/data%252fmissing.json",
        // Encoded backslash (%5c)
        "/data%5cmissing.json",
        "/data%5Cmissing.csv",
        "/foo%255cbar",
        "/q%5csym-escape%5cindex.html",
        "/%5cevil.example",
        // Encoded dot (%2e) — dot-segments, dotfiles, extension obfuscation, double-encoded
        "/writing/%2e/post-1",
        "/writing/%2E/post-1",
        "/writing/%2e%2e/llms.txt",
        "/writing/%2E%2E/llms.txt",
        "/writing/.%2e/llms.txt",
        "/writing/%2e./llms.txt",
        "/writing/%252e%252e/llms.txt",
        "/%2eenv",
        "/data/whitepapers%2ejson",
        "/missing%2ejson",
        "/llms%2etxt",
      ];

      for (const p of parityBlockedPaths) {
        expect(
          hasTraversalOrInvalidEncoding(p),
          `hasTraversalOrInvalidEncoding(${p}) must flag traversal`
        ).toEqual({ invalidEncoding: false, traversal: true });
      }
      expect(hasTraversalOrInvalidEncoding("/q/%E0%A4%A")).toEqual({
        invalidEncoding: true,
        traversal: false,
      });
      expect(hasTraversalOrInvalidEncoding("/data/whitepapers.json")).toEqual({
        invalidEncoding: false,
        traversal: false,
      });

      // Live Express HTTP verification for %5c / %2e / %2f parity
      const srvDir = path.join(tmpRoot, "srv-parity");
      makeValidFixtureDist(srvDir);
      const app = createApp(srvDir);
      const server = http.createServer(app);
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve)
      );
      const addr = server.address();
      if (!addr || typeof addr === "string") throw new Error("bad addr");
      try {
        for (const p of parityBlockedPaths) {
          const res = await rawGet(addr.port, p);
          expect(res.status, `Express HTTP expected 404 for ${p}`).toBe(404);
          expect(String(res.headers["content-type"] || "")).toContain(
            "text/plain"
          );
          expect(res.body).not.toMatch(/<!doctype html/i);
        }
        const malformed = await rawGet(addr.port, "/q/%E0%A4%A");
        expect(malformed.status).toBe(400);

        const validJson = await rawGet(addr.port, "/data/whitepapers.json");
        expect(validJson.status).toBe(200);
        const validHtml = await rawGet(addr.port, "/writing");
        expect(validHtml.status).toBe(200);
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });
});
