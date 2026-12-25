import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aiPosts, getPostImages } from "./aiContent";
import { blogPosts } from "./blogPosts";

const publicDir = path.resolve(import.meta.dirname, "../../public");

describe("static asset and routing integrity", () => {
  it("references only existing local /images/ files in aiContent and blogPosts", () => {
    const missing: string[] = [];

    for (const post of aiPosts) {
      for (const img of getPostImages(post)) {
        if (img.src.startsWith("/")) {
          const full = path.join(publicDir, img.src.slice(1));
          if (!existsSync(full)) missing.push(`aiContent:${post.id}:${img.src}`);
        }
      }
    }

    for (const post of blogPosts) {
      if (post.author.avatar.startsWith("/")) {
        const full = path.join(publicDir, post.author.avatar.slice(1));
        if (!existsSync(full)) {
          missing.push(`blogPosts:${post.id}:${post.author.avatar}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it("includes every blogPost id in sitemap.xml", () => {
    const sitemap = readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
    for (const post of blogPosts) {
      expect(sitemap).toContain(`<loc>https://bhbtc.xyz/writing/${post.id}</loc>`);
    }
  });

  it("keeps security headers, redirect: false, and /assets/+/images/ 404 guards in server/index.ts", () => {
    const serverSrc = readFileSync(
      path.resolve(import.meta.dirname, "../../../server/index.ts"),
      "utf8"
    );
    expect(serverSrc).toContain("redirect: false");
    expect(serverSrc).toContain("X-Content-Type-Options");
    expect(serverSrc).toContain("assets|images");
    expect(serverSrc).toContain('app.get("/q/:id"');
  });

  it("keeps theme-aware workstation-dot-grid and accessible light primary color", () => {
    const css = readFileSync(
      path.resolve(import.meta.dirname, "../index.css"),
      "utf8"
    );
    expect(css).toContain("--primary: #b45309;");
    expect(css).toContain(".dark .workstation-dot-grid");
    expect(css).toContain(".workstation-shell .workstation-dot-grid");
  });
});
