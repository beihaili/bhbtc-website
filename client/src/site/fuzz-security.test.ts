import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../server/index";
import {
  type ArchiveEntry,
  buildArchiveDeepLink,
  buildArchiveHash,
  buildPostToXIntentUrl,
  buildQuoteShareUrl,
  extractPrimaryAuthorExcerpt,
  filterArchiveItems,
  getSourceShortLabel,
  loadSatoshiArchive,
  parseArchiveHash,
  resetArchiveCacheForTest,
  splitPostIntoSentences,
} from "../data/satoshiArchive";
import { resolveLegacyPath, sanitizePostSlug } from "./routes";

// Deterministic Mulberry32 PRNG (seed fixed so every fuzz run is 100% reproducible)
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)]!;
}

function encodeRounds(input: string, rounds: number): string {
  let out = input;
  for (let i = 0; i < rounds; i += 1) {
    out = out
      .split("")
      .map(ch => `%${ch.charCodeAt(0).toString(16).padStart(2, "0")}`)
      .join("");
  }
  return out;
}

function rawGetWithAgent(
  port: number,
  agent: http.Agent,
  rawPath: string
): Promise<{
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: rawPath, method: "GET", agent },
      res => {
        let body = "";
        res.on("data", chunk => {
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

describe("bhbtc-website 5,000-case deterministic security & parser fuzzer", () => {
  it("pounds Express /q/:id, encoding layers, control chars, case-drift, and symlink escapes (1,800 cases)", async () => {
    const tmpStatic = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-fuzz-srv-"));
    const outsideDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "bhbtc-fuzz-out-")
    );
    const secretHtml = path.join(outsideDir, "secret.html");
    const secretJson = path.join(outsideDir, "secret.json");
    const outsideSubDir = path.join(outsideDir, "escaped-dir");
    fs.mkdirSync(outsideSubDir, { recursive: true });
    fs.writeFileSync(secretHtml, "OUTSIDE_SECRET_HTML_DO_NOT_LEAK");
    fs.writeFileSync(secretJson, '{"secret":"OUTSIDE_SECRET_JSON"}');
    fs.writeFileSync(
      path.join(outsideSubDir, "index.html"),
      "OUTSIDE_DIR_INDEX_SECRET"
    );

    const agent = new http.Agent({ keepAlive: true, maxSockets: 32 });

    try {
      fs.mkdirSync(path.join(tmpStatic, "ai"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "data"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "email-1"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "sym-escape"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(tmpStatic, "index.html"),
        "<!doctype html><html><body>SPA_OK</body></html>"
      );
      fs.writeFileSync(path.join(tmpStatic, ".env"), "SECRET=1");
      fs.writeFileSync(
        path.join(tmpStatic, "ai", "profile.json"),
        '{"ok":true}'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "q", "email-1", "index.html"),
        "<!doctype html><html><body>QUOTE_EMAIL_1_OK</body></html>"
      );
      // Symlink traps: file symlink under /q/:id/index.html, directory symlink under /q/sym-dir, file symlink under /ai/
      fs.symlinkSync(
        secretHtml,
        path.join(tmpStatic, "q", "sym-escape", "index.html")
      );
      fs.symlinkSync(outsideSubDir, path.join(tmpStatic, "q", "sym-dir"));
      fs.symlinkSync(secretJson, path.join(tmpStatic, "ai", "leak.json"));
      fs.symlinkSync(
        path.join(outsideDir, "dangling.html"),
        path.join(tmpStatic, "q", "dangling-link")
      );

      const app = createApp(tmpStatic);
      const server = http.createServer(app);
      await new Promise<void>(resolve =>
        server.listen(0, "127.0.0.1", resolve)
      );
      const addr = server.address();
      if (!addr || typeof addr === "string") throw new Error("bad addr");
      const port = addr.port;

      try {
        const rng = makeRng(0x5eed1800);
        const cases: Array<{
          path: string;
          expectStatus: number | number[];
          forbidSubstr?: string;
          requireSubstr?: string;
          label: string;
        }> = [
          // Direct symlink escape reproducers (including direct /index.html bypass of /q/:id)
          {
            path: "/q/sym-escape",
            expectStatus: 404,
            forbidSubstr: "OUTSIDE_SECRET",
            label: "q-sym-id",
          },
          {
            path: "/q/sym-escape/index.html",
            expectStatus: 404,
            forbidSubstr: "OUTSIDE_SECRET",
            label: "q-sym-index-html",
          },
          {
            path: "/q/sym-dir",
            expectStatus: 404,
            forbidSubstr: "OUTSIDE_DIR_INDEX_SECRET",
            label: "q-sym-dir",
          },
          {
            path: "/q/sym-dir/index.html",
            expectStatus: 404,
            forbidSubstr: "OUTSIDE_DIR_INDEX_SECRET",
            label: "q-sym-dir-index",
          },
          {
            path: "/ai/leak.json",
            expectStatus: 404,
            forbidSubstr: "OUTSIDE_SECRET",
            label: "ai-sym-json",
          },
          {
            path: "/q/dangling-link",
            expectStatus: 404,
            label: "q-dangling",
          },
          // Case-drift bypass on static dirs
          {
            path: "/Q/email-1",
            expectStatus: 404,
            label: "upper-Q-id",
          },
          {
            path: "/Q/email-1/index.html",
            expectStatus: 404,
            forbidSubstr: "QUOTE_EMAIL_1_OK",
            label: "upper-Q-index",
          },
          {
            path: "/AI/profile.json",
            expectStatus: 404,
            forbidSubstr: '{"ok":true}',
            label: "upper-AI-json",
          },
          // 5- and 6-round over-encoding traversal
          {
            path: `/${encodeRounds("..", 5)}/package.json`,
            expectStatus: 404,
            label: "5-round-dotdot",
          },
          {
            path: `/${encodeRounds("..", 6)}/package.json`,
            expectStatus: 404,
            label: "6-round-dotdot",
          },
          // Control chars (%00, %0d%0a, %7f) & double slashes
          { path: "/q/email-1%0d%0aSet-Cookie:a=1", expectStatus: 404, label: "crlf-q" },
          { path: "/foo%0d%0abar", expectStatus: 404, label: "crlf-spa" },
          { path: "/foo%7fbar", expectStatus: 404, label: "del-spa" },
          { path: "/q/email-1//index.html", expectStatus: 404, label: "mid-double-slash" },
          { path: "/q//email-1", expectStatus: 404, label: "q-double-slash" },
          // Positive valid baselines
          {
            path: "/q/email-1",
            expectStatus: 200,
            requireSubstr: "QUOTE_EMAIL_1_OK",
            label: "valid-quote",
          },
          {
            path: "/ai/profile.json",
            expectStatus: 200,
            requireSubstr: '{"ok":true}',
            label: "valid-ai-json",
          },
          {
            path: "/ai/workbench",
            expectStatus: 200,
            requireSubstr: "SPA_OK",
            label: "valid-legacy-ai-workbench",
          },
          {
            path: "/writing",
            expectStatus: 200,
            requireSubstr: "SPA_OK",
            label: "valid-spa-route",
          },
        ];

        const prefixes = ["/q/", "/ai/", "/data/", "/og/", "/assets/", "/images/", "/"];
        const badTokens = [
          "..",
          ".",
          ".env",
          ".git",
          "..\\etc",
          "a\\b",
          "%00",
          "%0d%0a",
          "%09",
          "%1f",
          "%7f",
          "%c2%85",
          "%e2%80%8b",
          "%e2%80%ae",
          "%ef%bb%bf",
        ];
        const badEncodingTokens = [
          "%E0%A4%A",
          "%c0%af",
          "%ff%fe",
          "%25E0%25A4%25A",
          "%2",
          "%ZZ",
        ];
        const upperPrefixes = ["/Q/", "/AI/", "/DATA/", "/OG/", "/Assets/", "/Images/"];
        const validSpa = ["/writing", "/projects", "/about", "/contact", "/ai", "/ai/workbench", "/quotes"];

        while (cases.length < 1800) {
          const r = rng();
          if (r < 0.30) {
            // 1..6 round encoded traversal / dotfile / backslash / NUL
            const prefix = pick(rng, prefixes);
            const tok = pick(rng, ["..", ".env", "\\", "\0"]);
            const rounds = 1 + Math.floor(rng() * 6);
            const encoded = encodeRounds(tok, rounds);
            cases.push({
              path: `${prefix}${encoded}/target`,
              expectStatus: 404,
              forbidSubstr: "OUTSIDE_SECRET",
              label: `enc-r${rounds}`,
            });
          } else if (r < 0.50) {
            // Control chars, bidi, dotfiles, backslashes
            const prefix = pick(rng, prefixes);
            const tok = pick(rng, badTokens);
            cases.push({
              path: `${prefix}seg-${cases.length}/${tok}`,
              expectStatus: 404,
              forbidSubstr: "OUTSIDE_SECRET",
              label: "ctrl-or-dot",
            });
          } else if (r < 0.62) {
            // Invalid percent encodings -> 400
            const prefix = pick(rng, prefixes);
            const badEnc = pick(rng, badEncodingTokens);
            cases.push({
              path: `${prefix}x${badEnc}y`,
              expectStatus: 400,
              label: "bad-enc",
            });
          } else if (r < 0.72) {
            // Protocol-relative & mid-path multi-slash
            const suffix = pick(rng, ["evil.com", "q/email-1", "ai/profile.json", "writing"]);
            const p = rng() < 0.5 ? `//${suffix}` : `/q//${suffix}`;
            cases.push({
              path: p,
              expectStatus: 404,
              label: "double-slash",
            });
          } else if (r < 0.82) {
            // Case-drift on static namespaces
            const up = pick(rng, upperPrefixes);
            const tail = pick(rng, ["email-1", "email-1/index.html", "profile.json", "missing.json"]);
            cases.push({
              path: `${up}${tail}`,
              expectStatus: 404,
              forbidSubstr: "QUOTE_EMAIL_1_OK",
              label: "case-drift",
            });
          } else if (r < 0.90) {
            // Symlink variants
            const p = pick(rng, [
              "/q/sym-escape",
              "/q/sym-escape/index.html",
              "/q/sym-dir",
              "/q/sym-dir/index.html",
              "/ai/leak.json",
              "/q/dangling-link",
            ]);
            cases.push({
              path: p,
              expectStatus: 404,
              forbidSubstr: "OUTSIDE_",
              label: "symlink",
            });
          } else {
            // Valid SPA / quote / static endpoints
            const p = rng() < 0.35 ? "/q/email-1" : pick(rng, validSpa);
            cases.push({
              path: p,
              expectStatus: 200,
              requireSubstr: p === "/q/email-1" ? "QUOTE_EMAIL_1_OK" : "SPA_OK",
              label: "valid",
            });
          }
        }

        expect(cases).toHaveLength(1800);

        const batchSize = 30;
        for (let i = 0; i < cases.length; i += batchSize) {
          const slice = cases.slice(i, i + batchSize);
          const results = await Promise.all(
            slice.map(c => rawGetWithAgent(port, agent, c.path))
          );
          for (let j = 0; j < slice.length; j += 1) {
            const c = slice[j]!;
            const res = results[j]!;
            const allowed = Array.isArray(c.expectStatus)
              ? c.expectStatus
              : [c.expectStatus];
            expect(
              allowed,
              `[${c.label}] path=${c.path} got status=${res.status} body=${res.body.slice(0, 80)}`
            ).toContain(res.status);
            expect(res.headers["x-powered-by"]).toBeUndefined();
            expect(res.headers["x-content-type-options"]).toBe("nosniff");
            if (c.forbidSubstr) {
              expect(res.body, `[${c.label}] leaked secret on ${c.path}`).not.toContain(
                c.forbidSubstr
              );
            }
            if (c.requireSubstr) {
              expect(res.body, `[${c.label}] missing expected content on ${c.path}`).toContain(
                c.requireSubstr
              );
            }
          }
        }
      } finally {
        agent.destroy();
        await new Promise<void>(resolve => server.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmpStatic, { recursive: true, force: true });
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  }, 20_000);

  it("pounds SafeMarkdown, sanitizeMarkdownHref, and SafeMarkdownLink against XSS, protocol/entity/bidi obfuscation, and SVG/data URIs (1,600 cases)", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../../..");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-fuzz-md-"));
    try {
      const entryPath = path.join(tmpDir, "fuzz-md.tsx");
      const outPath = path.join(tmpDir, "fuzz-md.cjs");
      const safeMdPath = path.join(
        repoRoot,
        "client",
        "src",
        "components",
        "SafeMarkdown.tsx"
      );
      const innerScript = [
        'import React from "react";',
        'import { renderToStaticMarkup } from "react-dom/server";',
        `import SafeMarkdown, { SafeMarkdownLink, sanitizeMarkdownHref } from ${JSON.stringify(safeMdPath)};`,
        `
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

const rng = makeRng(0x5eed1600);
const badSchemes = [
  "javascript", "JaVaScRiPt", "vbscript", "data", "file", "blob",
  "ftp", "filesystem", "jar", "view-source", "livescript", "mocha",
];
const ctrlChars = ["\\u0000", "\\u0001", "\\u0009", "\\u000a", "\\u000d", "\\u001f", "\\u007f", "\\u0085", "\\u009f"];
const invisChars = ["\\u200b", "\\u200c", "\\u200d", "\\u200e", "\\u200f", "\\u202a", "\\u202e", "\\u2060", "\\u2066", "\\ufeff", "\\u2028", "\\u2029"];
const entities = ["&#106;", "&#x6a;", "&#0000106;", "&#x09;", "&#x0a;", "&#58;"];

let hrefCases = 0;
// 1,500 adversarial + valid sanitizeMarkdownHref & SafeMarkdownLink checks
for (let i = 0; i < 1500; i += 1) {
  hrefCases += 1;
  const r = rng();
  if (r < 0.25) {
    const scheme = pick(rng, badSchemes);
    const pad = rng() < 0.4 ? pick(rng, [" ", "\\t", "\\n", ...ctrlChars, ...invisChars]) : "";
    const href = pad + scheme + ":alert(" + i + ")";
    if (sanitizeMarkdownHref(href) !== undefined) {
      throw new Error("Allowed dangerous scheme href: " + JSON.stringify(href));
    }
  } else if (r < 0.40) {
    const variant = i % 5;
    const href =
      variant === 0 ? "//evil.example/path" :
      variant === 1 ? "/\\\\evil.example/path" :
      variant === 2 ? "/" + pick(rng, invisChars) + "/evil.example" :
      variant === 3 ? "/" + pick(rng, ctrlChars) + "/evil.example" :
      "#section" + pick(rng, [...ctrlChars, ...invisChars]) + i;
    if (sanitizeMarkdownHref(href) !== undefined) {
      throw new Error("Allowed obfuscated relative/hash href: " + JSON.stringify(href));
    }
  } else if (r < 0.55) {
    const variant = i % 4;
    const href =
      variant === 0 ? "https://user" + i + ":secret@evil.example/path" :
      variant === 1 ? "https://evil.example:0/path/" + i :
      variant === 2 ? "https://evil.example/" + pick(rng, invisChars) + "doc.pdf" :
      "https://evil.example/" + pick(rng, ctrlChars) + "x";
    if (sanitizeMarkdownHref(href) !== undefined) {
      throw new Error("Allowed unsafe https href: " + JSON.stringify(href));
    }
  } else if (r < 0.68) {
    const inj = pick(rng, ["%0d%0abcc:evil@x.com", "%0abcc:evil@x.com", "%00", "\\r\\nbcc:evil@x.com", ...invisChars]);
    const href = "mailto:user@example.com" + inj;
    if (sanitizeMarkdownHref(href) !== undefined) {
      throw new Error("Allowed mailto injection href: " + JSON.stringify(href));
    }
  } else if (r < 0.78) {
    const href = rng() < 0.5
      ? pick(rng, entities) + "avascript:alert(1)"
      : "\\uff4a\\uff41\\uff56\\uff41\\uff53\\uff43\\uff52\\uff49\\uff50\\uff54:alert(1)";
    if (sanitizeMarkdownHref(href) !== undefined) {
      throw new Error("Allowed entity/fullwidth href: " + JSON.stringify(href));
    }
  } else {
    const valid = pick(rng, [
      "https://bitcoin.org/en/post-" + i,
      "http://example.com/item?id=" + i,
      "mailto:reader" + i + "@example.com",
      "/writing/post-" + i,
      "#heading-" + i,
    ]);
    const sanitized = sanitizeMarkdownHref(valid);
    if (!sanitized) {
      throw new Error("Rejected valid href: " + JSON.stringify(valid));
    }
    if (i % 15 === 0) {
      const html = renderToStaticMarkup(
        React.createElement(SafeMarkdownLink, { href: valid, target: "_blank" }, "ok")
      );
      const isInternal = valid.startsWith("#") || valid.startsWith("/");
      if (isInternal) {
        if (html.includes('target="_blank"')) {
          throw new Error("Internal link leaked target=_blank: " + html);
        }
      } else {
        if (!html.includes('rel="noopener noreferrer"')) {
          throw new Error("External link missing noopener noreferrer: " + html);
        }
      }
    }
  }
}

const mdVectors: string[] = [
  "<script>alert(1)</script>",
  "<SCRIPT SRC=https://evil.example/x.js></SCRIPT>",
  "<svg><script>alert(1)</script></svg>",
  "<svg onload=alert(1)></svg>",
  "<svg><a xlink:href='javascript:alert(1)'><text>x</text></a></svg>",
  "<img src=x onerror=alert(1)>",
  "<iframe src='javascript:alert(1)'></iframe>",
  "<object data='javascript:alert(1)'></object>",
  "<embed src='javascript:alert(1)'>",
  "<math><mtext><img src=x onerror=alert(1)></mtext></math>",
  "<details open ontoggle=alert(1)>x</details>",
  "<style>body{background:url(javascript:alert(1))}</style>",
  "<form action='javascript:alert(1)'><button>go</button></form>",
  "<meta http-equiv='refresh' content='0;url=javascript:alert(1)'>",
  "[e1](&#106;avascript:alert(1))",
  "[e2](&#x6a;avascript:alert(1))",
  "[e3](java&#x09;script:alert(1))",
  "[e4](java&#x0a;script:alert(1))",
  "[e5](javascript&#58;alert(1))",
  "[e6](&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;:alert(1))",
  "[cred](https://user:pass@evil.example/phish)",
  "[port0](https://evil.example:0/phish)",
  "[bidi](https://evil.example/\\u202eexe.pdf)",
  "[mailto](mailto:a@b.com%0d%0abcc:evil@x.com)",
  "[proto](//evil.example/phish)",
  "[bs](/\\\\evil.example/phish)",
  "![svg](data:image/svg+xml,<svg onload=alert(1)>)",
  "![svg64](data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+)",
  "![png](data:image/png;base64,iVBORw0KGgo=)",
  "![html](data:text/html,<script>alert(1)</script>)",
  "![js](javascript:alert(1))",
  "![proto](//evil.example/t.png)",
  "$$\\n\\\\href{javascript:alert(1)}{click}\\n$$",
  "$$\\n\\\\url{javascript:alert(1)}\\n$$",
  "$$\\n\\\\includegraphics{javascript:alert(1)}\\n$$",
];

while (mdVectors.length < 100) {
  const idx = mdVectors.length;
  const r = rng();
  if (r < 0.35) {
    const scheme = pick(rng, badSchemes);
    mdVectors.push("[fuzz" + idx + "](" + scheme + ":alert(" + idx + "))");
  } else if (r < 0.65) {
    const tag = pick(rng, ["script", "svg", "iframe", "object", "embed", "style", "form", "meta"]);
    mdVectors.push("<" + tag + ' onload="alert(' + idx + ')">x</' + tag + ">");
  } else if (r < 0.85) {
    mdVectors.push("![img" + idx + "](data:image/svg+xml;base64,PHN2Zy8+)");
  } else {
    mdVectors.push("# Safe " + idx + "\\n\\n[Bitcoin](https://bitcoin.org/post/" + idx + ")");
  }
}

for (const md of mdVectors) {
  const html = renderToStaticMarkup(React.createElement(SafeMarkdown, null, md));
  const isSafeFixture = md.startsWith("# Safe ");
  if (isSafeFixture) {
    if (!html.includes('rel="noopener noreferrer"') || !html.includes("<h1")) {
      throw new Error("Safe markdown broke: " + html);
    }
    continue;
  }
  if (
    /<(?:script|iframe|svg|object|embed|style|form|meta)\\b/i.test(html) ||
    /<[a-z][^>]*\\bon[a-z]+\\s*=/i.test(html) ||
    /<a\\b[^>]*href=["']?\\s*(?:javascript|vbscript|data|file|blob|\\/\\/)/i.test(html) ||
    /<a\\b[^>]*href=["'][^"']*user:pass@/i.test(html) ||
    /<a\\b[^>]*href=["'][^"']*:0\\//i.test(html) ||
    /<a\\b[^>]*href=["'][^"']*%0d/i.test(html) ||
    /<a\\b[^>]*href=["'][^"']*(?:\\u202e|%E2%80%AE)/i.test(html) ||
    /<img\\b[^>]*src=["']?\\s*(?:data:|javascript:|vbscript:|\\/\\/)/i.test(html)
  ) {
    throw new Error("Unsafe HTML rendered for payload " + JSON.stringify(md) + " => " + html);
  }
}

console.log("FUZZ_MARKDOWN_OK:" + (hrefCases + mdVectors.length));
`,
      ].join("\n");
      fs.writeFileSync(entryPath, innerScript);
      const esbuildBin = path.join(repoRoot, "node_modules", ".bin", "esbuild");
      execFileSync(
        esbuildBin,
        [
          entryPath,
          "--bundle",
          "--platform=node",
          "--format=cjs",
          "--loader:.css=empty",
          "--jsx=automatic",
          `--alias:react=${path.join(repoRoot, "node_modules", "react")}`,
          `--alias:react-dom=${path.join(repoRoot, "node_modules", "react-dom")}`,
          `--outfile=${outPath}`,
        ],
        { cwd: repoRoot }
      );
      const out = execFileSync(process.execPath, [outPath], {
        encoding: "utf8",
      });
      expect(out).toContain("FUZZ_MARKDOWN_OK:1600");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 20_000);

  it("pounds routes, archive hash/deep-link builders, search filter, sentence splitter, and host labeling (1,600 cases)", async () => {
    const rng = makeRng(0x5eed1601);
    const sampleEntries: ArchiveEntry[] = [
      {
        id: "topic202-msg2133",
        source: "bitcointalk",
        sourcePlatform: "bitcointalk",
        author: "satoshi",
        isSatoshi: true,
        isKeyDebate: true,
        disputedOutlier: false,
        bitcoinDay: 553,
        topicId: 202,
        msgId: 2133,
        threadTitle: "SHA-256 and Quantum Resistance",
        timestampUtc: "2010-07-10T13:36:00Z",
        timestampBeijing: "2010-07-10 21:36 +08:00",
        sourceUrl: "https://bitcointalk.org/index.php?topic=202.msg2133#msg2133",
        text: "> Quote from: user\r\n\r\nIf SHA-256 became completely broken, I think we could come to some agreement about what the honest block chain was before the trouble started.",
        tags: ["quantum"],
        featured: true,
        hasStaticOg: true,
      },
      {
        id: "email-1",
        source: "email",
        sourcePlatform: "email",
        author: "Satoshi Nakamoto",
        isSatoshi: true,
        isKeyDebate: false,
        disputedOutlier: false,
        bitcoinDay: -64,
        topicId: null,
        msgId: null,
        threadTitle: "Bitcoin P2P e-cash paper",
        timestampUtc: "2008-10-31T18:10:00Z",
        timestampBeijing: "2008-11-01 02:10 +08:00",
        sourceUrl: "https://www.metzdowd.com/pipermail/cryptography/2008-October/014810.html",
        text: "I've been working on a new electronic cash system that's fully peer-to-peer, with no trusted third party.",
        tags: ["banks"],
        featured: true,
        hasStaticOg: true,
      },
    ];

    let totalCases = 0;

    // 1. Prototype keys & oversized slugs in sanitizePostSlug & resolveLegacyPath (300 cases)
    const badSlugs = [
      "__proto__",
      "constructor",
      "prototype",
      "../secret",
      "a/b",
      "a\\b",
      "//evil.com",
      "a\x00b",
      "a".repeat(250),
      "",
      "post?next=//evil.com",
      "post#frag",
    ];
    for (let i = 0; i < 300; i += 1) {
      totalCases += 1;
      if (i < badSlugs.length || rng() < 0.65) {
        const candidate = i < badSlugs.length ? badSlugs[i]! : pick(rng, badSlugs);
        expect(sanitizePostSlug(candidate), `must reject slug ${JSON.stringify(candidate)}`).toBeNull();
        if (candidate !== "") {
          expect(resolveLegacyPath(`/blog/${candidate}`)).toBeNull();
        }
      } else {
        const good = `post-${i}_ok`;
        expect(sanitizePostSlug(good)).toBe(good);
        expect(resolveLegacyPath(`/blog/${good}`)).toBe(`/writing/${good}`);
      }
    }

    // 2. parseArchiveHash prefix confusion, malicious id, control chars in q, invalid tag (400 cases)
    for (let i = 0; i < 400; i += 1) {
      totalCases += 1;
      const r = rng();
      if (r < 0.25) {
        // Prefix confusion must NOT set isArchiveHash=true
        const badHash = pick(rng, [
          "#archive-evil?id=email-1",
          "#archived?id=email-1",
          "#archive2?id=email-1",
          "#archivejavascript:alert(1)",
          "archive?id=email-1",
          "",
        ]);
        const parsed = parseArchiveHash(badHash);
        expect(parsed.isArchiveHash, `prefix confusion on ${badHash}`).toBe(false);
        expect(parsed.id).toBeNull();
      } else if (r < 0.55) {
        // Malicious id values must normalize to id=null
        const badId = pick(rng, [
          "../../etc/passwd",
          "javascript:alert(1)",
          "<script>alert(1)</script>",
          "__proto__",
          "constructor",
          "prototype",
          "email-1\r\nX-Evil:1",
          "email-1\x00",
          "a".repeat(120),
          "../q/email-1",
        ]);
        const parsed = parseArchiveHash(`#archive?id=${encodeURIComponent(badId)}&tag=not-a-tag`);
        expect(parsed.isArchiveHash).toBe(true);
        expect(parsed.id, `accepted unsafe archive id ${JSON.stringify(badId)}`).toBeNull();
        expect(parsed.tag).toBeNull();
      } else if (r < 0.78) {
        // Query with control chars & excessive length must be sanitized and bounded
        const rawQ = `bitcoin\x00\r\n\u200b ${"q".repeat(300)}`;
        const parsed = parseArchiveHash(`#archive?q=${encodeURIComponent(rawQ)}`);
        expect(parsed.isArchiveHash).toBe(true);
        expect(parsed.query).not.toBeNull();
        expect(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/.test(parsed.query!)).toBe(false);
        expect(parsed.query!.length).toBeLessThanOrEqual(200);
      } else {
        const parsed = parseArchiveHash("#archive?id=topic202-msg2133&tag=quantum&q=sha-256");
        expect(parsed).toEqual({
          isArchiveHash: true,
          id: "topic202-msg2133",
          query: "sha-256",
          tag: "quantum",
        });
      }
    }

    // 3. buildArchiveDeepLink / buildQuoteShareUrl / buildPostToXIntentUrl / buildArchiveHash origin & id safety (300 cases)
    const badOrigins = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "//evil.example",
      "https://user:pass@evil.example",
      "https://evil.example/\r\nX-Inject:1",
      "not-a-url",
      "",
    ];
    for (let i = 0; i < 300; i += 1) {
      totalCases += 1;
      const origin = pick(rng, badOrigins);
      const entry = sampleEntries[i % sampleEntries.length]!;
      const share = buildQuoteShareUrl(origin, entry);
      expect(share.startsWith("https://bhbtc.xyz/"), `unsafe share URL from ${origin}: ${share}`).toBe(true);
      expect(share.toLowerCase()).not.toContain("javascript:");
      expect(share.toLowerCase()).not.toContain("data:");

      const deep = buildArchiveDeepLink(`${origin}#old`, { id: entry.id });
      expect(deep.startsWith("https://bhbtc.xyz/"), `unsafe deep link from ${origin}: ${deep}`).toBe(true);

      const xUrl = buildPostToXIntentUrl({
        entry,
        highlightedText: "Test quote",
        origin,
      });
      expect(xUrl.startsWith("https://x.com/intent/tweet?text=")).toBe(true);
      expect(decodeURIComponent(xUrl)).toContain("https://bhbtc.xyz/");

      const badHash = buildArchiveHash({ id: "../evil", query: "ok\x00\r\n" });
      expect(badHash).not.toContain("evil");
      expect(badHash).not.toContain("%00");
    }

    // 4. splitPostIntoSentences CRLF + extractPrimaryAuthorExcerpt NaN/0/Inf + getSourceShortLabel URL spoofing (300 cases)
    for (let i = 0; i < 300; i += 1) {
      totalCases += 1;
      // CRLF paragraph splitting must separate quoted paragraph from author paragraph
      const crlfPost = `> Quote header ${i}\r\n\r\nAuthor sentence one. Author sentence two!`;
      const sentences = splitPostIntoSentences(crlfPost);
      expect(sentences.some(s => s.isQuote), "CRLF quote paragraph lost").toBe(true);
      expect(sentences.some(s => !s.isQuote && s.text.includes("Author sentence one.")), "CRLF author paragraph lost").toBe(true);

      // Malformed maxChars in extractPrimaryAuthorExcerpt
      const badMax = pick(rng, [Number.NaN, 0, -50, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]);
      const excerpt = extractPrimaryAuthorExcerpt(sampleEntries[0]!, badMax);
      expect(excerpt.length).toBeGreaterThan(5);
      expect(excerpt).not.toBe("…");

      // Substring URL spoofing in getSourceShortLabel
      const spoofUrl = pick(rng, [
        "https://evil.example/?r=metzdowd.com",
        "https://evil-metzdowd.com/mail",
        "https://evil.example/sourceforge.net/list",
        "https://evil.example/#diyhpl.us",
        "javascript:metzdowd.com",
      ]);
      const spoofLabel = getSourceShortLabel({
        ...sampleEntries[1]!,
        sourceUrl: spoofUrl,
      });
      expect(spoofLabel, `spoofed sourceUrl ${spoofUrl} matched trusted label`).toBe("Cypherpunks Mailing List");

      // Genuine metzdowd.com still recognized
      expect(getSourceShortLabel(sampleEntries[1]!)).toBe("metzdowd.com · Cryptography Mailing List");
    }

    // 5. filterArchiveItems adversarial queries + loadSatoshiArchive malformed schema (300 cases)
    for (let i = 0; i < 296; i += 1) {
      totalCases += 1;
      const q =
        i % 4 === 0
          ? "satoshi\x00\u200b\u202e"
          : i % 4 === 1
            ? "bitcoin ".repeat(400)
            : i % 4 === 2
              ? "__proto__ constructor prototype"
              : "sha-256 quantum";
      const res = filterArchiveItems(sampleEntries, {
        query: q,
        filter: "all",
        tag: null,
      });
      expect(Array.isArray(res)).toBe(true);
      if (i % 4 === 0) {
        expect(res.length).toBe(2);
      } else if (i % 4 === 3) {
        expect(res[0]?.id).toBe("topic202-msg2133");
      }
    }

    // 4 malformed JSON schema responses must reject and NOT poison cache
    for (const badBody of [null, {}, { items: "not-an-array" }, []]) {
      totalCases += 1;
      resetArchiveCacheForTest();
      await expect(
        loadSatoshiArchive((async () =>
          new Response(JSON.stringify(badBody), { status: 200 })) as typeof fetch)
      ).rejects.toThrow();
    }
    resetArchiveCacheForTest();

    expect(totalCases).toBe(1600);
  });
});
