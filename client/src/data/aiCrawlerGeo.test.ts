import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../server/index";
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

      // Check 7: soft-200 HTML inside JSON/CSV
      const badDataDir = path.join(tmpRoot, "bad-data");
      makeValidFixtureDist(badDataDir);
      fs.writeFileSync(
        path.join(badDataDir, "data", "whitepapers.csv"),
        "<!doctype html><html><body>404 rewrite</body></html>"
      );
      const r7 = checkDatasets(badDataDir);
      expect(r7.ok).toBe(false);
      expect(r7.failures.join("\n")).toContain("soft-200 HTML");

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
      expect(r8.failures.join("\n")).toContain("not an HTML page with canonical");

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
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
