import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import {
  WorkstationProvider,
  useWorkstation,
} from "../contexts/WorkstationContext";
import { createApp } from "../../../server/index";

function rawGet(
  port: number,
  rawPath: string
): Promise<{
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: rawPath, method: "GET" },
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

describe("bhbtc-website security & SSR boundaries", () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalLocalStorageDesc = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage"
  );

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
    if (originalLocalStorageDesc) {
      Object.defineProperty(globalThis, "localStorage", originalLocalStorageDesc);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });

  it("renders ThemeProvider and WorkstationProvider safely under SSR and blocked localStorage", () => {
    delete (globalThis as { window?: unknown }).window;
    delete (globalThis as { localStorage?: unknown }).localStorage;

    expect(() =>
      renderToString(
        React.createElement(
          ThemeProvider,
          { defaultTheme: "dark", switchable: true },
          React.createElement("span", null, "ssr-theme")
        )
      )
    ).not.toThrow();

    expect(() =>
      renderToString(
        React.createElement(
          WorkstationProvider,
          null,
          React.createElement("span", null, "ssr-ws")
        )
      )
    ).not.toThrow();

    // Simulate browser privacy mode where accessing window.localStorage throws SecurityError
    (globalThis as { window?: unknown }).window = globalThis;
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });

    expect(() =>
      renderToString(
        React.createElement(
          ThemeProvider,
          { defaultTheme: "dark", switchable: true },
          React.createElement("span", null, "blocked-theme")
        )
      )
    ).not.toThrow();

    expect(() =>
      renderToString(
        React.createElement(
          WorkstationProvider,
          null,
          React.createElement("span", null, "blocked-ws")
        )
      )
    ).not.toThrow();

    // Corrupted stored theme must fall back to defaultTheme instead of leaking invalid value
    function ThemeProbe() {
      const { theme } = useTheme();
      return React.createElement("span", null, `theme:${theme}`);
    }
    function LangProbe() {
      const { lang } = useWorkstation();
      return React.createElement("span", null, `lang:${lang}`);
    }

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) =>
          key === "theme" ? "corrupted-theme" : "fr",
        setItem: () => {},
      },
    });
    const corruptedThemeOut = renderToString(
      React.createElement(
        ThemeProvider,
        { defaultTheme: "dark", switchable: true },
        React.createElement(ThemeProbe)
      )
    );
    expect(corruptedThemeOut).toBe("<span>theme:dark</span>");

    const corruptedLangOut = renderToString(
      React.createElement(
        WorkstationProvider,
        null,
        React.createElement(LangProbe)
      )
    );
    expect(corruptedLangOut).toBe("<span>lang:zh</span>");

    // Valid stored values apply only when switchable=true
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => (key === "theme" ? "light" : "en"),
        setItem: () => {},
      },
    });
    expect(
      renderToString(
        React.createElement(
          ThemeProvider,
          { defaultTheme: "dark", switchable: true },
          React.createElement(ThemeProbe)
        )
      )
    ).toBe("<span>theme:light</span>");
    expect(
      renderToString(
        React.createElement(
          ThemeProvider,
          { defaultTheme: "dark", switchable: false },
          React.createElement(ThemeProbe)
        )
      )
    ).toBe("<span>theme:dark</span>");
    expect(
      renderToString(
        React.createElement(
          WorkstationProvider,
          null,
          React.createElement(LangProbe)
        )
      )
    ).toBe("<span>lang:en</span>");

    // Blocked storage must return fallback values from real hooks
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
    expect(
      renderToString(
        React.createElement(
          ThemeProvider,
          { defaultTheme: "dark", switchable: true },
          React.createElement(ThemeProbe)
        )
      )
    ).toBe("<span>theme:dark</span>");
    expect(
      renderToString(
        React.createElement(
          WorkstationProvider,
          null,
          React.createElement(LangProbe)
        )
      )
    ).toBe("<span>lang:zh</span>");
  });

  it("blocks raw HTML XSS payloads and enforces noopener noreferrer in SafeMarkdown", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../../..");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-md-xss-"));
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
import SafeMarkdown from ${JSON.stringify(safeMdPath)};

const payloads = [
  "<script>alert(1)</script>",
  '<img src="https://example.com/a.png" onerror="alert(1)">',
  "<img src=x onerror=alert(1)>",
  '<svg onload="alert(1)"></svg>',
  '<iframe src="https://evil.com"></iframe>',
  "[xss](javascript:alert(1))",
  "[vb](vbscript:msgbox(1))",
  "[js](java\tscript:alert(1))",
  '<a href="javascript:alert(1)">click</a>',
  "![svg](data:image/svg+xml,<svg onload=alert(1)>)",
  "![svg64](data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+)",
  "![png](data:image/png;base64,iVBORw0KGgo=)"
];

for (const payload of payloads) {
  const html = renderToStaticMarkup(React.createElement(SafeMarkdown, null, payload));
  if (
    /<(?:script|iframe|svg|object|embed|img)\b/i.test(html) ||
    /<[a-z][^>]*\bon[a-z]+\s*=/i.test(html) ||
    /href=["']?\s*(?:javascript|vbscript):/i.test(html) ||
    /src=["']?\s*data:image\//i.test(html)
  ) {
    throw new Error("XSS not neutralized: " + html);
  }
}

// Explicitly assert allowDataImages: false produces blocked placeholders rather than allowing or silently dropping data: URIs
const pngBlocked = renderToStaticMarkup(
  React.createElement(SafeMarkdown, null, "![png](data:image/png;base64,iVBORw0KGgo=)")
);
if (!pngBlocked.includes("[Image blocked: png]")) {
  throw new Error("data:image/png was not explicitly blocked by rehype-harden: " + pngBlocked);
}
const svgBlocked = renderToStaticMarkup(
  React.createElement(SafeMarkdown, null, "![svg64](data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+)")
);
if (!svgBlocked.includes("[Image blocked: svg64]")) {
  throw new Error("data:image/svg+xml was not explicitly blocked by rehype-harden: " + svgBlocked);
}

const mdHtml = renderToStaticMarkup(
  React.createElement(SafeMarkdown, null, "# Heading\n\n[Bitcoin](https://bitcoin.org)")
);
if (!mdHtml.includes("<h1") || !mdHtml.includes('href="https://bitcoin.org/"') || !mdHtml.includes('rel="noopener noreferrer"') || mdHtml.includes("[object Object]")) {
  throw new Error("Valid markdown rendering broke: " + mdHtml);
}
console.log("SAFE_MARKDOWN_OK");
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
      const output = execFileSync(process.execPath, [outPath], {
        encoding: "utf8",
      });
      expect(output).toContain("SAFE_MARKDOWN_OK");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("enforces traversal blocks, /ai/workbench SPA passthrough, 404 guards, and CSP parity in Express", async () => {
    const tmpStatic = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-srv-test-"));
    try {
      fs.mkdirSync(path.join(tmpStatic, "ai"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "data"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "q", "email-1"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "assets"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "images"), { recursive: true });
      fs.mkdirSync(path.join(tmpStatic, "og"), { recursive: true });

      fs.writeFileSync(
        path.join(tmpStatic, "index.html"),
        "<!doctype html><html><body>SPA</body></html>"
      );
      fs.writeFileSync(path.join(tmpStatic, "llms.txt"), "# llms");
      fs.writeFileSync(
        path.join(tmpStatic, "ai", "profile.json"),
        '{"ok":true}'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "data", "satoshi-archive.json"),
        '{"items":[]}'
      );
      fs.writeFileSync(
        path.join(tmpStatic, "q", "email-1", "index.html"),
        "<!doctype html><html><body><script>location.replace('/#archive?id=email-1')</script></body></html>"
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
        // Traversal & malformed encoding blocked (including encoded backslash, null byte, double encoding)
        for (const badPath of [
          "/q/%2e%2e/llms.txt",
          "/q/%2e%2e/",
          "/q/%2e%2e",
          "/q/%252e%252e/llms.txt",
          "/q/..%2f..%2fpackage.json",
          "/data/%2e%2e/llms.txt",
          "/images/%2e%2e/llms.txt",
          "/foo%5cbar",
          "/foo%00bar",
          "/q/nonexistent",
          "/data/",
          "/data",
          "/assets/",
          "/images/",
          "/og/",
          "/ai/missing.json",
        ]) {
          const res = await rawGet(port, badPath);
          expect(res.status, `expected 404 for ${badPath}`).toBe(404);
        }

        // Non-/q/ SPA prefix routes (e.g. /quotes) must keep strict DEFAULT_CSP without unsafe-inline
        const quotesRoute = await rawGet(port, "/quotes");
        expect(quotesRoute.status).toBe(200);
        const quotesCsp = String(
          quotesRoute.headers["content-security-policy"] || ""
        );
        expect(quotesCsp).toContain("script-src 'self';");
        expect(quotesCsp).not.toContain("script-src 'self' 'unsafe-inline'");
        expect(quotesCsp).toContain("frame-src https://giscus.app");

        const badEncoding = await rawGet(port, "/q/%E0%A4%A");
        expect(badEncoding.status).toBe(400);

        // Legacy /ai and /ai/workbench SPA passthrough with strict SPA CSP
        for (const spaPath of [
          "/ai",
          "/ai/",
          "/ai/workbench",
          "/ai/workbench/",
        ]) {
          const res = await rawGet(port, spaPath);
          expect(res.status, `expected 200 SPA for ${spaPath}`).toBe(200);
          expect(res.body).toContain("SPA");
          const csp = String(res.headers["content-security-policy"] || "");
          expect(csp).toContain("script-src 'self';");
          expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
          expect(csp).toContain("frame-src https://giscus.app");
        }

        // Static /q/:id & JSON endpoints
        const quote = await rawGet(port, "/q/email-1");
        expect(quote.status).toBe(200);
        expect(String(quote.headers["content-type"])).toContain("text/html");
        expect(String(quote.headers["content-security-policy"])).toContain(
          "script-src 'self' 'unsafe-inline'"
        );

        const profileJson = await rawGet(port, "/ai/profile.json");
        expect(profileJson.status).toBe(200);
        expect(String(profileJson.headers["content-type"])).toContain(
          "application/json"
        );
      } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmpStatic, { recursive: true, force: true });
    }
  });
});
