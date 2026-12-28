import express from "express";
import fs from "fs";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAFE_QUOTE_ID_RE = /^[a-zA-Z0-9-]+$/;
const DOT_SEGMENT_RE = /(?:^|\/)\.\.?(?:\/|$)/;
const HIDDEN_DOTFILE_RE = /(?:^|\/)\.[^/]+/;
const ENCODED_SLASH_RE = /%2f/i;
const ENCODED_BACKSLASH_RE = /%5c/i;
const ENCODED_DOT_RE = /%2e/i;
const MISSING_STATIC_ASSET_RE = /^\/(?:ai|data|q|og|assets|images)(?:\/.*)?$/i;
const LOWER_STATIC_PREFIX_RE = /^\/(?:ai|data|q|og|assets|images)(?:\/|$)/;
const ROOT_STATIC_FILES = new Set([
  "/llms.txt",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.svg",
]);
const STATIC_FILE_EXTENSION_RE =
  /\.(?:json|csv|xml|txt|js|css|map|png|jpg|jpeg|svg|ico|webp|woff2?)$/i;
const CONTROL_OR_INVISIBLE_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;

function safeDecodePath(rawPath: string): string | null {
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return null;
  }
}

const DEFAULT_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://formspree.io",
  "frame-src https://giscus.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://formspree.io",
  "frame-ancestors 'self'",
].join("; ");

const QUOTE_REDIRECT_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

export function hasTraversalOrInvalidEncoding(rawPath: string): {
  invalidEncoding: boolean;
  traversal: boolean;
} {
  const isSuspicious = (p: string): boolean =>
    CONTROL_OR_INVISIBLE_RE.test(p) ||
    ENCODED_SLASH_RE.test(p) ||
    ENCODED_BACKSLASH_RE.test(p) ||
    ENCODED_DOT_RE.test(p) ||
    p.includes("\\") ||
    p.includes("//") ||
    DOT_SEGMENT_RE.test(p) ||
    HIDDEN_DOTFILE_RE.test(p);

  if (isSuspicious(rawPath)) {
    return { invalidEncoding: false, traversal: true };
  }

  let current = rawPath;
  for (let i = 0; i < 4; i += 1) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return { invalidEncoding: true, traversal: false };
    }
    if (isSuspicious(next)) {
      return { invalidEncoding: false, traversal: true };
    }
    if (next === current) {
      break;
    }
    current = next;
  }

  // Fail closed on 5+ rounds of over-encoding or multi-layer malformed sequences
  try {
    if (decodeURIComponent(current) !== current) {
      return { invalidEncoding: false, traversal: true };
    }
  } catch {
    return { invalidEncoding: true, traversal: false };
  }

  return { invalidEncoding: false, traversal: false };
}

export function createApp(staticPath: string) {
  const app = express();
  app.disable("x-powered-by");
  const resolvedStaticPath = path.resolve(staticPath);

  // Baseline security headers matching vercel.json
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    const forwardedProto = String(req.headers["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    if (req.secure || forwardedProto === "https") {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
    const decodedForCsp = safeDecodePath(req.path) ?? req.path;
    res.setHeader(
      "Content-Security-Policy",
      decodedForCsp === "/q" || decodedForCsp.startsWith("/q/")
        ? QUOTE_REDIRECT_CSP
        : DEFAULT_CSP
    );
    next();
  });

  // Reject encoded/double-encoded dot-segments, protocol-relative //, dotfiles, backslashes, and null bytes
  app.use((req, res, next) => {
    const rawUrlPath = (req.originalUrl || req.url || req.path).split("?", 1)[0];
    const rawCheck = hasTraversalOrInvalidEncoding(rawUrlPath);
    if (rawCheck.invalidEncoding) {
      res.status(400).type("text/plain; charset=utf-8").send("Bad Request");
      return;
    }
    if (rawCheck.traversal) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    const check = hasTraversalOrInvalidEncoding(req.path);
    if (check.invalidEncoding) {
      res.status(400).type("text/plain; charset=utf-8").send("Bad Request");
      return;
    }
    if (check.traversal) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    next();
  });

  // Explicitly serve static /q/<id> pre-rendered OG quote pages without directory 301 redirects
  app.get("/q/:id", (req, res) => {
    // Enforce exact lowercase /q/ prefix so CSP parity matches QUOTE_REDIRECT_CSP
    if (!req.path.startsWith("/q/")) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    const quoteId = req.params.id;
    if (!SAFE_QUOTE_ID_RE.test(quoteId)) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    const qDir = path.resolve(resolvedStaticPath, "q");
    const quoteHtmlPath = path.resolve(qDir, quoteId, "index.html");
    const qRoot = `${qDir}${path.sep}`;
    if (quoteHtmlPath.startsWith(qRoot) && fs.existsSync(quoteHtmlPath)) {
      try {
        const realQRoot = `${fs.realpathSync(qDir)}${path.sep}`;
        const realQuotePath = fs.realpathSync(quoteHtmlPath);
        if (
          realQuotePath.startsWith(realQRoot) &&
          fs.statSync(realQuotePath).isFile()
        ) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.sendFile(realQuotePath);
          return;
        }
      } catch {
        // Broken symlink or inaccessible target -> 404
      }
    }
    res.status(404).type("text/plain; charset=utf-8").send("Not Found");
  });

  // Reject uppercase case-drift on static asset namespaces (important on case-insensitive filesystems)
  // and block any symlink escaping resolvedStaticPath before express.static serves files.
  // Always inspect decodeURIComponent(req.path) to eliminate Express vs express.static parser differentials.
  app.use((req, res, next) => {
    const decodedPath = safeDecodePath(req.path);
    if (decodedPath === null) {
      res.status(400).type("text/plain; charset=utf-8").send("Bad Request");
      return;
    }
    const lowerDecoded = decodedPath.toLowerCase();
    if (
      (MISSING_STATIC_ASSET_RE.test(decodedPath) &&
        !LOWER_STATIC_PREFIX_RE.test(decodedPath)) ||
      (ROOT_STATIC_FILES.has(lowerDecoded) && decodedPath !== lowerDecoded)
    ) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }

    const relPath = decodedPath.replace(/^\/+/, "");
    if (!relPath) {
      next();
      return;
    }

    let realStaticRoot: string;
    try {
      realStaticRoot = fs.realpathSync(resolvedStaticPath);
    } catch {
      next();
      return;
    }
    const realStaticPrefix = realStaticRoot.endsWith(path.sep)
      ? realStaticRoot
      : `${realStaticRoot}${path.sep}`;
    const candidatePath = path.resolve(resolvedStaticPath, relPath);
    const staticPrefix = resolvedStaticPath.endsWith(path.sep)
      ? resolvedStaticPath
      : `${resolvedStaticPath}${path.sep}`;
    if (
      candidatePath !== resolvedStaticPath &&
      !candidatePath.startsWith(staticPrefix)
    ) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }

    const verifyContainedIfPresent = (targetPath: string): boolean => {
      let st: fs.Stats;
      try {
        st = fs.lstatSync(targetPath);
      } catch {
        return true;
      }
      try {
        const realTarget = fs.realpathSync(targetPath);
        if (
          realTarget !== realStaticRoot &&
          !realTarget.startsWith(realStaticPrefix)
        ) {
          return false;
        }
        if (st.isDirectory() || fs.statSync(realTarget).isDirectory()) {
          const indexCandidate = path.join(realTarget, "index.html");
          try {
            fs.lstatSync(indexCandidate);
            const realIndex = fs.realpathSync(indexCandidate);
            if (!realIndex.startsWith(realStaticPrefix)) {
              return false;
            }
          } catch (err) {
            if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
              return false;
            }
          }
        }
        return true;
      } catch {
        // Broken symlink or unreadable target -> fail closed
        return false;
      }
    };

    if (!verifyContainedIfPresent(candidatePath)) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    next();
  });

  // Disable automatic directory trailing-slash redirect so legacy /ai SPA route redirects to /lab
  app.use(
    express.static(resolvedStaticPath, {
      redirect: false,
      dotfiles: "deny",
      setHeaders(res, filePath) {
        if (filePath.endsWith("llms.txt")) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (filePath.endsWith(".json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (filePath.endsWith(".csv")) {
          res.setHeader("Content-Type", "text/csv; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (filePath.endsWith(".png")) {
          res.setHeader("Content-Type", "image/png");
          res.setHeader("Cache-Control", "public, max-age=86400");
        } else if (
          filePath.includes(`${path.sep}q${path.sep}`) &&
          filePath.endsWith(".html")
        ) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
        }
      },
    })
  );

  // Never rewrite missing static data, agent, quote OG, bundle, or image endpoints to SPA index.html.
  // Allow legacy /ai and /ai/workbench SPA routes (with optional trailing slash) to fall through.
  const isMissingStaticAssetPath = (p: string): boolean => {
    if (
      p === "/ai" ||
      p === "/ai/" ||
      p === "/ai/workbench" ||
      p === "/ai/workbench/"
    ) {
      return false;
    }
    const lowerPath = p.toLowerCase();
    return (
      MISSING_STATIC_ASSET_RE.test(p) ||
      ROOT_STATIC_FILES.has(lowerPath) ||
      STATIC_FILE_EXTENSION_RE.test(p)
    );
  };

  app.get(
    [
      "/llms.txt",
      "/robots.txt",
      "/sitemap.xml",
      "/ai",
      "/ai/*",
      "/data",
      "/data/*",
      "/q",
      "/q/*",
      "/og",
      "/og/*",
      "/assets",
      "/assets/*",
      "/images",
      "/images/*",
      "/favicon.svg",
    ],
    (req, res, next) => {
      const decodedPath = safeDecodePath(req.path) ?? req.path;
      if (!isMissingStaticAssetPath(decodedPath)) {
        next();
        return;
      }
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
    }
  );

  // Catch percent-encoded static namespace paths (e.g. /%64ata/missing.json) that bypass literal route match
  app.use((req, res, next) => {
    const decodedPath = safeDecodePath(req.path) ?? req.path;
    if (isMissingStaticAssetPath(decodedPath)) {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
      return;
    }
    next();
  });

  // Handle client-side routing - serve pre-rendered static route index.html when available,
  // otherwise fall back to root SPA index.html (always keeping /ai* on root SPA for redirects).
  app.get("*", (req, res) => {
    const decodedPath = safeDecodePath(req.path);
    if (decodedPath === null) {
      res.status(400).type("text/plain; charset=utf-8").send("Bad Request");
      return;
    }
    const cleanRel = decodedPath.replace(/^\/+|\/+$/g, "");
    if (cleanRel && !decodedPath.startsWith("/ai")) {
      const routeIndex = path.resolve(resolvedStaticPath, cleanRel, "index.html");
      const staticPrefix = resolvedStaticPath.endsWith(path.sep)
        ? resolvedStaticPath
        : `${resolvedStaticPath}${path.sep}`;
      if (!routeIndex.startsWith(staticPrefix)) {
        res.status(404).type("text/plain; charset=utf-8").send("Not Found");
        return;
      }
      let routeIndexExists = false;
      try {
        fs.lstatSync(routeIndex);
        routeIndexExists = true;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code !== "ENOENT" && code !== "ENOTDIR") {
          res.status(404).type("text/plain; charset=utf-8").send("Not Found");
          return;
        }
      }
      if (routeIndexExists) {
        try {
          const realStaticRoot = fs.realpathSync(resolvedStaticPath);
          const realStaticPrefix = realStaticRoot.endsWith(path.sep)
            ? realStaticRoot
            : `${realStaticRoot}${path.sep}`;
          const realRouteIndex = fs.realpathSync(routeIndex);
          if (
            realRouteIndex.startsWith(realStaticPrefix) &&
            fs.statSync(realRouteIndex).isFile()
          ) {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.sendFile(realRouteIndex);
            return;
          }
          res.status(404).type("text/plain; charset=utf-8").send("Not Found");
          return;
        } catch {
          res.status(404).type("text/plain; charset=utf-8").send("Not Found");
          return;
        }
      }
    }
    const fallbackIndex = path.join(resolvedStaticPath, "index.html");
    try {
      const realStaticRoot = fs.realpathSync(resolvedStaticPath);
      const realStaticPrefix = realStaticRoot.endsWith(path.sep)
        ? realStaticRoot
        : `${realStaticRoot}${path.sep}`;
      const realFallbackIndex = fs.realpathSync(fallbackIndex);
      if (
        !realFallbackIndex.startsWith(realStaticPrefix) ||
        !fs.statSync(realFallbackIndex).isFile()
      ) {
        res.status(404).type("text/plain; charset=utf-8").send("Not Found");
        return;
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.sendFile(realFallbackIndex);
    } catch {
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
    }
  });

  return app;
}

async function startServer() {
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  const app = createApp(staticPath);
  const server = createServer(app);
  const port = process.env.PORT || 3000;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  startServer().catch(console.error);
}
