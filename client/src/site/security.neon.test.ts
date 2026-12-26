import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../server/index";
import { resolveLegacyPath, sanitizePostSlug } from "./routes";

function rawGet(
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

describe("bhbtc-website Neon XHigh third-model adversarial regressions", () => {
  it("blocks /q/:id symlink escape, protocol-relative //, double-encoded traversal, dotfiles, uppercase case-drift, and enforces HSTS & no X-Powered-By", async () => {
    const tmpStatic = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-neon-srv-"));
    const secretFile = path.join(
      os.tmpdir(),
      `bhbtc-neon-secret-${Date.now()}.html`
    );
    fs.writeFileSync(secretFile, "OUTSIDE_SECRET_DO_NOT_SERVE");

    try {
      fs.mkdirSync(path.join(tmpStatic, "ai"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "email-1"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "sym-escape"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(tmpStatic, "index.html"),
        "<!doctype html><html><body>SPA</body></html>"
      );
      fs.writeFileSync(path.join(tmpStatic, ".gitkeep"), "");
      fs.writeFileSync(
        path.join(tmpStatic, "q", "email-1", "index.html"),
        "<!doctype html><html><body>QUOTE_OK</body></html>"
      );
      fs.symlinkSync(
        secretFile,
        path.join(tmpStatic, "q", "sym-escape", "index.html")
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
        // P0: Symlink escape under /q/:id must return 404 and never leak outside file
        const symRes = await rawGet(port, "/q/sym-escape");
        expect(symRes.status).toBe(404);
        expect(symRes.body).not.toContain("OUTSIDE_SECRET_DO_NOT_SERVE");

        // P1: Protocol-relative //, double-encoded traversal/backslash/NUL, dotfiles, and case-drift static guards
        for (const badPath of [
          "//evil.com",
          "//evil.com/",
          "//ai/missing.json",
          "//data/missing.json",
          "//q/email-1",
          "/%252e%252e/package.json",
          "/%25252e%25252e/package.json",
          "/foo%255cbar",
          "/foo%2500bar",
          "/.gitkeep",
          "/.env",
          "/ai/.hidden",
          "/Q/email-1",
          "/AI/missing.json",
          "/DATA/missing.json",
        ]) {
          const res = await rawGet(port, badPath);
          expect(res.status, `expected 404 for ${badPath}`).toBe(404);
          expect(res.headers["x-powered-by"]).toBeUndefined();
        }

        // P1: Valid quote & HSTS on proxied HTTPS + vercel.json HSTS parity
        const validQuote = await rawGet(port, "/q/email-1", {
          "x-forwarded-proto": "https",
        });
        expect(validQuote.status).toBe(200);
        expect(validQuote.body).toContain("QUOTE_OK");
        expect(validQuote.headers["x-powered-by"]).toBeUndefined();
        expect(validQuote.headers["strict-transport-security"]).toBe(
          "max-age=31536000; includeSubDomains"
        );

        const plainHttp = await rawGet(port, "/");
        expect(plainHttp.status).toBe(200);
        expect(plainHttp.headers["strict-transport-security"]).toBeUndefined();

        const vercelConfig = JSON.parse(
          fs.readFileSync(
            path.resolve(import.meta.dirname, "../../../vercel.json"),
            "utf8"
          )
        );
        const rootHeaders = vercelConfig.headers.find(
          (h: { source: string }) => h.source === "/(.*)"
        )?.headers;
        expect(rootHeaders).toEqual(
          expect.arrayContaining([
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ])
        );
      } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmpStatic, { recursive: true, force: true });
      fs.rmSync(secretFile, { force: true });
    }
  });

  it("enforces defense-in-depth URL protocol validation in SafeMarkdownLink and sanitizeMarkdownHref", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../../..");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-neon-md-"));
    try {
      const entryPath = path.join(tmpDir, "check.tsx");
      const outPath = path.join(tmpDir, "check.cjs");
      const safeMdPath = path.join(
        repoRoot,
        "client",
        "src",
        "components",
        "SafeMarkdown.tsx"
      );
      fs.writeFileSync(
        entryPath,
        String.raw`
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SafeMarkdownLink, sanitizeMarkdownHref } from ${JSON.stringify(safeMdPath)};

const badHrefs = [
  "javascript:alert(1)",
  "JAVASCRIPT:alert(1)",
  "vbscript:msgbox(1)",
  "data:text/html,<script>alert(1)</script>",
  "file:///etc/passwd",
  "blob:https://bhbtc.xyz/uuid",
  "//evil.com/phish",
  "/\\evil.com/phish",
  "https://example.com/\r\nX-Injected: 1",
  "\u0001javascript:alert(1)",
  "",
];

for (const badHref of badHrefs) {
  if (sanitizeMarkdownHref(badHref) !== undefined) {
    throw new Error("Expected blocked href: " + badHref);
  }
  const rendered = renderToStaticMarkup(
    React.createElement(SafeMarkdownLink, { href: badHref }, "label")
  );
  if (rendered.includes("<a ") || !rendered.includes("label")) {
    throw new Error("SafeMarkdownLink rendered unsafe anchor for: " + badHref + " => " + rendered);
  }
}

if (sanitizeMarkdownHref("https://bitcoin.org/en/") !== "https://bitcoin.org/en/") {
  throw new Error("Valid https href rejected");
}
if (sanitizeMarkdownHref("mailto:test@example.com") !== "mailto:test@example.com") {
  throw new Error("Valid mailto href rejected");
}
if (sanitizeMarkdownHref("#section-1") !== "#section-1") {
  throw new Error("Valid hash href rejected");
}
if (sanitizeMarkdownHref("/writing") !== "/writing") {
  throw new Error("Valid relative href rejected");
}

const internalHtml = renderToStaticMarkup(
  React.createElement(SafeMarkdownLink, { href: "#section-1" }, "Jump")
);
if (!internalHtml.includes('href="#section-1"') || internalHtml.includes('target="_blank"')) {
  throw new Error("Internal hash anchor should not open new tab: " + internalHtml);
}

const externalHtml = renderToStaticMarkup(
  React.createElement(SafeMarkdownLink, { href: "https://bitcoin.org" }, "Bitcoin")
);
if (!externalHtml.includes('target="_blank"') || !externalHtml.includes('rel="noopener noreferrer"')) {
  throw new Error("External anchor missing noopener noreferrer: " + externalHtml);
}

console.log("NEON_SAFE_LINK_OK");
`
      );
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
      expect(out).toContain("NEON_SAFE_LINK_OK");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("blocks protocol-relative and traversal payloads in resolveLegacyPath and sanitizePostSlug", () => {
    for (const bad of [
      "//evil.com",
      "/blog//evil.com",
      "/blog/../admin",
      "/blog/foo/bar",
      "/blog/foo\\bar",
    ]) {
      expect(resolveLegacyPath(bad), `should reject ${bad}`).toBeNull();
    }
    expect(sanitizePostSlug("valid-post_1")).toBe("valid-post_1");
    expect(sanitizePostSlug("../escape")).toBeNull();
    expect(sanitizePostSlug("//evil.com")).toBeNull();
  });
});
