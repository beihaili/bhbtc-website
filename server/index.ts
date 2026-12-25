import express from "express";
import fs from "fs";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAFE_QUOTE_ID_RE = /^[a-zA-Z0-9-]+$/;
const MISSING_STATIC_ASSET_RE = /^\/(?:ai|data|q|og|assets|images)\/.+/;

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  // Baseline security headers matching vercel.json
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // Explicitly serve static /q/<id> pre-rendered OG quote pages without directory 301 redirects
  app.get("/q/:id", (req, res, next) => {
    const quoteId = req.params.id;
    if (!SAFE_QUOTE_ID_RE.test(quoteId)) {
      next();
      return;
    }
    const quoteHtmlPath = path.resolve(staticPath, "q", quoteId, "index.html");
    const qRoot = `${path.resolve(staticPath, "q")}${path.sep}`;
    if (quoteHtmlPath.startsWith(qRoot) && fs.existsSync(quoteHtmlPath)) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.sendFile(quoteHtmlPath);
      return;
    }
    next();
  });

  // Disable automatic directory trailing-slash redirect so legacy /ai SPA route redirects to /lab
  app.use(
    express.static(staticPath, {
      redirect: false,
      setHeaders(res, filePath) {
        if (filePath.endsWith("llms.txt")) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (filePath.endsWith(".json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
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

  // Never rewrite missing static data, agent, quote OG, bundle, or image endpoints to SPA index.html
  // Allow bare /ai and /ai/ directory paths to fall through to SPA redirect (/ai -> /lab).
  app.get(
    [
      "/llms.txt",
      "/robots.txt",
      "/sitemap.xml",
      "/ai/*",
      "/data/*",
      "/q/*",
      "/og/*",
      "/assets/*",
      "/images/*",
      "/favicon.svg",
    ],
    (req, res, next) => {
      if (req.path === "/ai" || req.path === "/ai/") {
        next();
        return;
      }
      if (!MISSING_STATIC_ASSET_RE.test(req.path) &&
          req.path !== "/llms.txt" &&
          req.path !== "/robots.txt" &&
          req.path !== "/sitemap.xml" &&
          req.path !== "/favicon.svg") {
        next();
        return;
      }
      res.status(404).type("text/plain; charset=utf-8").send("Not Found");
    }
  );

  // Handle client-side routing - serve index.html for SPA routes
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
