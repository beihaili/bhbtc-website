import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(
    express.static(staticPath, {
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

  // Never rewrite missing static data, agent, quote OG, or image endpoints to SPA index.html
  app.get(["/llms.txt", "/ai/*", "/data/*", "/q/*", "/og/*", "/favicon.svg"], (_req, res) => {
    res.status(404).type("text/plain; charset=utf-8").send("Not Found");
  });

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
