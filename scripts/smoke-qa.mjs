#!/usr/bin/env node
/**
 * Zero-dependency headless Chrome dual-viewport × dual-theme smoke QA for bhbtc.xyz.
 * Usage:
 *   pnpm build && node scripts/smoke-qa.mjs [--out=/path/to/screenshots] [--port=41731]
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ""), "true"];
  })
);
const PORT = Number(args.port || 41731);
const BASE_URL = args["base-url"] || `http://127.0.0.1:${PORT}`;
const EXTERNAL_SERVER = Boolean(args["base-url"]);
const OUT_DIR = args.out ? path.resolve(args.out) : null;
if (OUT_DIR) fs.mkdirSync(OUT_DIR, { recursive: true });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ].filter(Boolean);
  const pwRoots = [
    path.join(os.homedir(), "Library", "Caches", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright"),
  ];
  for (const root of pwRoots) {
    if (!fs.existsSync(root)) continue;
    for (const e of fs.readdirSync(root).sort().reverse()) {
      if (e.startsWith("chromium-")) {
        candidates.push(
          path.join(
            root,
            e,
            "chrome-mac-arm64",
            "Google Chrome for Testing.app",
            "Contents",
            "MacOS",
            "Google Chrome for Testing"
          ),
          path.join(root, e, "chrome-linux", "chrome")
        );
      }
    }
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error("No local Chrome/Chromium binary found. Set CHROME_PATH.");
}

async function waitForServer(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.status > 0) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Server at ${url} did not start in time`);
}

function rawHttpGet(baseUrl, rawPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(baseUrl);
    const req = http.request(
      {
        host: u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: rawPath,
        method: "GET",
        headers,
      },
      (res) => {
        res.resume();
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
          })
        );
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function launchBrowser() {
  const chromeBin = findChrome();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "bhbtc-smoke-"));
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error(`Chrome timeout: ${stderr}`)), 15000);
    proc.stderr.on("data", (c) => {
      stderr += c.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited ${code}: ${stderr}`));
    });
  });
  const httpBase = wsUrl.replace(/^ws:/, "http:").replace(/\/devtools\/browser\/.*$/, "");
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res, { once: true });
    ws.addEventListener("error", rej, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const fn of listeners) fn(msg.method, msg.params);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Log.enable");

  return {
    send,
    onEvent: (fn) => listeners.push(fn),
    async close() {
      try { ws.close(); } catch {}
      proc.kill("SIGTERM");
      await new Promise((r) => setTimeout(r, 150));
      try { proc.kill("SIGKILL"); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

const INSPECT_EXPR = `(() => {
  const parseRgb = (str) => {
    const m = str && str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  };
  const lum = ([r, g, b]) => {
    const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (fg, bg) => {
    if (!fg || !bg) return null;
    const l1 = lum(fg), l2 = lum(bg);
    return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  };
  const getBg = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = parseRgb(getComputedStyle(cur).backgroundColor);
      if (bg && bg[3] > 0.75) return bg;
      cur = cur.parentElement;
    }
    return [255, 255, 255, 1];
  };
  const h1 = document.querySelector("h1");
  const h1Text = h1 ? (h1.textContent || "").trim() : "";
  const h1Contrast = h1 ? contrast(parseRgb(getComputedStyle(h1).color), getBg(h1)) : null;
  const bodyText = (document.body.innerText || "").trim();
  const hasErrorBoundary = bodyText.includes("页面遇到了意外错误");
  const brokenImgs = Array.from(document.querySelectorAll("img"))
    .filter((i) => !i.complete || i.naturalWidth === 0)
    .map((i) => i.getAttribute("src") || "(no src)");
  return {
    pathname: location.pathname,
    overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    h1Text,
    h1Contrast,
    hasErrorBoundary,
    brokenImgs,
    hasDark: document.documentElement.classList.contains("dark"),
    cspViolations: Array.isArray(window.__cspViolations) ? window.__cspViolations : [],
  };
})()`;

async function main() {
  if (!EXTERNAL_SERVER && !fs.existsSync(path.join(REPO_ROOT, "dist", "index.js"))) {
    throw new Error("Missing dist/index.js — run pnpm build first.");
  }
  const server = EXTERNAL_SERVER
    ? null
    : spawn("node", ["dist/index.js"], {
        cwd: REPO_ROOT,
        env: { ...process.env, NODE_ENV: "production", PORT: String(PORT) },
        stdio: ["ignore", "pipe", "pipe"],
      });
  let browser;
  const failures = [];
  try {
    await waitForServer(`${BASE_URL}/`);

    const staticTests = [
      ["/llms.txt", 200, "text/plain; charset=utf-8", "nosniff", true, "*"],
      ["/ai/profile.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/datapackage.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/satoshi-archive.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/satoshi-topic-atlas.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/satoshi-forensics.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/overflow-warroom.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/whitepapers.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/whitepapers.csv", 200, "text/csv; charset=utf-8", "nosniff", true, "*"],
      ["/data/satoshi-archive-index.json", 200, "application/json; charset=utf-8", "nosniff", true, "*"],
      ["/data/satoshi-archive-index.csv", 200, "text/csv; charset=utf-8", "nosniff", true, "*"],
      ["/q/email-1", 200, "text/html", "nosniff", true, null],
      ["/ai", 200, "text/html", "nosniff", true, null],
      ["/ai/", 200, "text/html", "nosniff", true, null],
      ["/ai/workbench", 200, "text/html", "nosniff", true, null],
      ["/ai/workbench/", 200, "text/html", "nosniff", true, null],
      ["/data/missing-qa.json", 404, "text/plain", "nosniff", true, null],
      ["/data/definitely-missing.json", 404, "text/plain", "nosniff", true, null],
      ["/data/missing.csv", 404, "text/plain", "nosniff", true, null],
      ["/data%2fmissing.json", 404, "text/plain", "nosniff", true, null],
      ["/%64ata/missing.csv", 404, "text/plain", "nosniff", true, null],
      ["/assets/missing-qa.js", 404, "text/plain", "nosniff", true, null],
      ["/images/missing-qa.png", 404, "text/plain", "nosniff", true, null],
      ["/q/nonexistent-qa", 404, "text/plain", "nosniff", true, null],
      ["/q/%2e%2e/llms.txt", 404, "text/plain", "nosniff", true, null],
      ["/data/%2e%2e/llms.txt", 404, "text/plain", "nosniff", true, null],
      ["/data/", 404, "text/plain", "nosniff", true, null],
      ["/assets/", 404, "text/plain", "nosniff", true, null],
      ["/images/", 404, "text/plain", "nosniff", true, null],
      ["/og/", 404, "text/plain", "nosniff", true, null],
    ];
    // Guarantee every /data/*.json and /data/*.csv file on disk is live-checked for HTTP 200, CORS *, and Content-Type
    const publicDataDir = path.join(REPO_ROOT, "client", "public", "data");
    if (fs.existsSync(publicDataDir)) {
      const checkedPaths = new Set(staticTests.map(([p]) => p));
      for (const file of fs.readdirSync(publicDataDir).sort()) {
        if (!file.endsWith(".json") && !file.endsWith(".csv")) continue;
        const routePath = `/data/${file}`;
        if (checkedPaths.has(routePath)) continue;
        const ct = file.endsWith(".csv")
          ? "text/csv; charset=utf-8"
          : "application/json; charset=utf-8";
        staticTests.push([routePath, 200, ct, "nosniff", true, "*"]);
      }
    }
    let corsCheckCount = 0;
    for (const [p, status, ct, nosniff, requireCsp, expectedCors] of staticTests) {
      const r = await rawHttpGet(
        BASE_URL,
        p,
        expectedCors ? { Origin: "https://example.com" } : {}
      );
      const actualCt = String(r.headers["content-type"] || "").toLowerCase();
      const csp = String(r.headers["content-security-policy"] || "");
      const xcto = String(r.headers["x-content-type-options"] || "");
      const acao = String(r.headers["access-control-allow-origin"] || "");
      if (expectedCors !== null) corsCheckCount += 1;
      if (
        r.status !== status ||
        !actualCt.includes(ct) ||
        xcto !== nosniff ||
        (requireCsp && !csp.includes("default-src")) ||
        (expectedCors !== null && acao !== expectedCors)
      ) {
        failures.push(
          `HTTP ${p}: got ${r.status} ${actualCt} xcto=${xcto} csp=${Boolean(csp)} acao=${acao || "(missing)"}`
        );
      }
      if (p.startsWith("/ai") && status === 200 && csp.includes("script-src 'self' 'unsafe-inline'")) {
        failures.push(`HTTP ${p}: SPA CSP unexpectedly allows 'unsafe-inline' scripts`);
      }
    }

    browser = await launchBrowser();
    let errs = [];
    let httpErrs = [];
    browser.onEvent((m, p) => {
      if (m === "Runtime.exceptionThrown") errs.push(p.exceptionDetails?.text || "exception");
      if (m === "Runtime.consoleAPICalled" && p.type === "error") errs.push("console.error");
      if (m === "Network.responseReceived" && p.response.status >= 400 && p.response.url.startsWith(BASE_URL)) {
        httpErrs.push(`${p.response.status} ${p.response.url}`);
      }
    });

    await browser.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.__cspViolations = []; window.addEventListener("securitypolicyviolation", (e) => { window.__cspViolations.push(e.violatedDirective + ":" + (e.blockedURI || "")); });`,
    });

    const pages = [
      ["/", 1440, 900, "dark", "home-1440-dark.png"],
      ["/", 390, 844, "dark", "home-390-dark.png"],
      ["/projects", 1440, 900, "light", "projects-1440-light.png"],
      ["/about", 1440, 900, "light", "about-1440-light.png"],
      ["/contact", 1440, 900, "light", "contact-1440-light.png"],
      ["/writing", 1440, 900, "light", "writing-1440-light.png"],
      ["/writing", 390, 844, "dark", "writing-390-dark.png"],
      ["/writing/boss-challenge-route-builder", 1440, 900, "light", "post-1440-light.png"],
      ["/lab", 1440, 900, "dark", "lab-1440-dark.png"],
      ["/lab/workbench", 1440, 900, "dark", "workbench-1440-dark.png"],
      ["/nonexistent-qa", 1440, 900, "dark", "404-1440-dark.png"],
    ];

    let activeThemeScriptId = null;
    for (const [route, width, height, theme, shot] of pages) {
      errs = [];
      httpErrs = [];
      if (activeThemeScriptId) {
        await browser.send("Page.removeScriptToEvaluateOnNewDocument", {
          identifier: activeThemeScriptId,
        });
      }
      const added = await browser.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `try { localStorage.setItem("theme", ${JSON.stringify(theme)}); } catch {}`,
      });
      activeThemeScriptId = added.identifier;

      await browser.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await browser.send("Page.navigate", { url: `${BASE_URL}${route}` });
      const waitDeadline = Date.now() + 5000;
      while (Date.now() < waitDeadline) {
        const ready = (
          await browser.send("Runtime.evaluate", {
            expression: `Boolean(!document.querySelector('[data-prerendered="true"]') && (document.querySelector("h1")?.textContent?.trim() || (document.body?.innerText || "").includes("页面遇到了意外错误")))`,
            returnByValue: true,
          })
        ).result.value;
        if (ready) break;
        await new Promise((r) => setTimeout(r, 120));
      }
      await new Promise((r) => setTimeout(r, 250));
      const { result } = await browser.send("Runtime.evaluate", {
        expression: INSPECT_EXPR,
        returnByValue: true,
      });
      const v = result.value;
      const expectedDark = theme === "dark";
      if (v.hasErrorBoundary) failures.push(`ErrorBoundary rendered on ${route}`);
      if (!v.h1Text) failures.push(`Missing/empty <h1> on ${route}`);
      if (v.hasDark !== expectedDark) {
        failures.push(`Theme mismatch on ${route}: expected ${theme}, got hasDark=${v.hasDark}`);
      }
      if (v.overflow > 0) failures.push(`Overflow ${route} ${width}x${height}: +${v.overflow}px`);
      if (v.brokenImgs.length > 0) failures.push(`Broken imgs ${route}: ${v.brokenImgs.join(",")}`);
      if (v.h1Contrast !== null && v.h1Contrast < 3.0) {
        failures.push(`Low H1 contrast ${route} ${theme}: ${v.h1Contrast}:1`);
      }
      if (v.cspViolations.length > 0) {
        failures.push(`CSP violations on ${route}: ${v.cspViolations.join(", ")}`);
      }
      if (errs.length > 0) failures.push(`Console errors ${route}: ${errs.join("; ")}`);
      if (httpErrs.length > 0) failures.push(`Local HTTP errors ${route}: ${httpErrs.join("; ")}`);
      if (OUT_DIR && shot) {
        const { data } = await browser.send("Page.captureScreenshot", { format: "png", fromSurface: true });
        fs.writeFileSync(path.join(OUT_DIR, shot), Buffer.from(data, "base64"));
      }
    }

    if (activeThemeScriptId) {
      await browser.send("Page.removeScriptToEvaluateOnNewDocument", {
        identifier: activeThemeScriptId,
      });
      activeThemeScriptId = null;
    }

    // Legacy SPA redirects check
    for (const [fromPath, expectedPath] of [
      ["/ai", "/lab"],
      ["/ai/workbench", "/lab/workbench"],
      ["/blog", "/writing"],
    ]) {
      await browser.send("Page.navigate", { url: `${BASE_URL}${fromPath}` });
      await new Promise((r) => setTimeout(r, 600));
      const actualPath = (
        await browser.send("Runtime.evaluate", {
          expression: "location.pathname",
          returnByValue: true,
        })
      ).result.value;
      if (actualPath !== expectedPath) {
        failures.push(`${fromPath} redirect expected ${expectedPath}, got ${actualPath}`);
      }
    }

    // Interactive theme toggle persistence check (/about)
    await browser.send("Page.navigate", { url: `${BASE_URL}/about` });
    await new Promise((r) => setTimeout(r, 500));
    const themeToggleRes = (
      await browser.send("Runtime.evaluate", {
        expression: `(() => {
          const beforeDark = document.documentElement.classList.contains("dark");
          const btn = document.querySelector('button[aria-label="切换主题"]');
          if (!btn) return { ok: false, reason: "no toggle button" };
          btn.click();
          return { ok: true, beforeDark };
        })()`,
        returnByValue: true,
      })
    ).result.value;
    await new Promise((r) => setTimeout(r, 250));
    const afterToggleDark = (
      await browser.send("Runtime.evaluate", {
        expression: `document.documentElement.classList.contains("dark")`,
        returnByValue: true,
      })
    ).result.value;
    if (!themeToggleRes.ok || afterToggleDark === themeToggleRes.beforeDark) {
      failures.push(`Theme toggle failed: ${JSON.stringify({ themeToggleRes, afterToggleDark })}`);
    }

    // BTC donation dialog check (verify actual QR SVG >= 150px)
    await browser.send("Runtime.evaluate", {
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("打赏支持"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 350));
    const btc = (
      await browser.send("Runtime.evaluate", {
        expression: `(() => {
          const dlg = document.querySelector('[role="dialog"]');
          if (!dlg) return { ok: false };
          const maxSvg = Math.max(0, ...Array.from(dlg.querySelectorAll("svg")).map(s => s.getBoundingClientRect().width));
          return { ok: true, hasAddr: dlg.textContent.includes("12eS2k1frjtBYbCyLQR7GUmSrayko3S4L2"), maxSvg: Math.round(maxSvg) };
        })()`,
        returnByValue: true,
      })
    ).result.value;
    if (!btc.ok || !btc.hasAddr || btc.maxSvg < 150) {
      failures.push(`BTCDonation check failed: ${JSON.stringify(btc)}`);
    }

    // Blocked localStorage resilience check (must NOT crash to ErrorBoundary)
    const blockedScript = await browser.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `try { Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("SecurityError", "SecurityError"); } }); } catch {}`,
    });
    errs = [];
    await browser.send("Page.navigate", { url: `${BASE_URL}/about` });
    await new Promise((r) => setTimeout(r, 600));
    const blockedRes = (
      await browser.send("Runtime.evaluate", {
        expression: `({ crashed: document.body.innerText.includes("页面遇到了意外错误"), hasH1: Boolean(document.querySelector("h1")?.textContent?.trim()) })`,
        returnByValue: true,
      })
    ).result.value;
    await browser.send("Page.removeScriptToEvaluateOnNewDocument", {
      identifier: blockedScript.identifier,
    });
    if (blockedRes.crashed || !blockedRes.hasH1 || errs.length > 0) {
      failures.push(`Blocked localStorage crashed page: ${JSON.stringify({ blockedRes, errs })}`);
    }

    if (failures.length > 0) {
      console.error("[smoke-qa] FAILED:\n- " + failures.join("\n- "));
      process.exitCode = 1;
    } else {
      console.log(`[smoke-qa] PASSED (${staticTests.length} HTTP checks incl. ${corsCheckCount} CORS headers, ${pages.length} dual-viewport/theme views, /ai+/ai/workbench+/blog redirects, theme toggle, blocked-localStorage, BTCDonation QR=${btc.maxSvg}px).`);
    }
  } finally {
    if (browser) await browser.close();
    if (server) {
      server.kill("SIGTERM");
      await new Promise((r) => setTimeout(r, 150));
      try { server.kill("SIGKILL"); } catch {}
    }
  }
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((err) => {
    console.error("[smoke-qa] ERROR:", err);
    process.exit(1);
  });
