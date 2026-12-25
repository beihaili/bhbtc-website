import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  legacyRouteAliases,
  primaryNavigation,
  publicRoutes,
  resolveLegacyPath,
} from "./routes";

describe("public work routing contract", () => {
  it("uses clean workstation navigation without legacy /ai or /lab entries", () => {
    expect(primaryNavigation.map(item => item.label)).toEqual([
      "工作站",
      "研究写作",
      "开源项目",
      "关于",
      "联系",
    ]);
    expect(primaryNavigation.map(item => item.path)).toEqual([
      "/",
      "/writing",
      "/projects",
      "/about",
      "/contact",
    ]);
    expect(primaryNavigation.map(item => item.path)).not.toContain("/ai");
    expect(primaryNavigation.map(item => item.path)).not.toContain("/lab");
  });

  it("declares public routes cleanly", () => {
    expect(publicRoutes).toEqual(
      expect.arrayContaining([
        "/",
        "/writing",
        "/writing/:id",
        "/projects",
        "/about",
        "/contact",
      ])
    );
  });

  it("keeps legacy blog and ai paths compatible", () => {
    expect(legacyRouteAliases).toEqual([
      { from: "/blog", to: "/writing" },
      { from: "/blog/:id", to: "/writing/:id" },
      { from: "/ai", to: "/lab" },
      { from: "/ai/workbench", to: "/lab/workbench" },
    ]);

    expect(resolveLegacyPath("/blog")).toBe("/writing");
    expect(resolveLegacyPath("/blog/boss-challenge-route-builder")).toBe(
      "/writing/boss-challenge-route-builder"
    );
    expect(resolveLegacyPath("/ai")).toBe("/lab");
    expect(resolveLegacyPath("/ai/workbench")).toBe("/lab/workbench");
    expect(resolveLegacyPath("/blog/")).toBe("/writing");
    expect(resolveLegacyPath("/blog/post-1/")).toBe("/writing/post-1");
    expect(resolveLegacyPath("/ai/")).toBe("/lab");
    expect(resolveLegacyPath("/ai/workbench/")).toBe("/lab/workbench");
    expect(resolveLegacyPath("/blogger")).toBeNull();
    expect(resolveLegacyPath("/blog-archive")).toBeNull();
    expect(resolveLegacyPath("/air")).toBeNull();
    expect(resolveLegacyPath("/ai/workbench-extra")).toBeNull();
    expect(resolveLegacyPath("/")).toBeNull();
    expect(resolveLegacyPath("///")).toBeNull();
    expect(resolveLegacyPath("/projects")).toBeNull();
  });

  it("serves /q/* and /og/* directly in Express server without SPA fallback rewrite", () => {
    const serverSrc = readFileSync(
      new URL("../../../server/index.ts", import.meta.url),
      "utf8"
    );
    expect(serverSrc).toContain('"/q/*"');
    expect(serverSrc).toContain('"/og/*"');
    expect(serverSrc).toContain('"/data/*"');
    expect(serverSrc).toContain('"/llms.txt"');
    expect(serverSrc).toContain('"/ai/*"');
  });
});
