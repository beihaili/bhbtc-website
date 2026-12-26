export type PrimaryNavigationItem = {
  label: string;
  path: string;
};

export type LegacyRouteAlias = {
  from: string;
  to: string;
};

export const primaryNavigation: PrimaryNavigationItem[] = [
  { path: "/", label: "工作站" },
  { path: "/writing", label: "研究写作" },
  { path: "/projects", label: "开源项目" },
  { path: "/about", label: "关于" },
  { path: "/contact", label: "联系" },
];

export const publicRoutes = [
  "/",
  "/writing",
  "/writing/:id",
  "/projects",
  "/about",
  "/contact",
] as const;

export const legacyRouteAliases: LegacyRouteAlias[] = [
  { from: "/blog", to: "/writing" },
  { from: "/blog/:id", to: "/writing/:id" },
  { from: "/ai", to: "/lab" },
  { from: "/ai/workbench", to: "/lab/workbench" },
];

const SAFE_POST_SLUG_RE = /^[a-zA-Z0-9_-]+$/;
const DISALLOWED_POST_SLUGS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);
const MAX_POST_SLUG_LENGTH = 160;

export function sanitizePostSlug(rawId: string | undefined): string | null {
  if (
    typeof rawId !== "string" ||
    !rawId ||
    rawId.length > MAX_POST_SLUG_LENGTH ||
    DISALLOWED_POST_SLUGS.has(rawId) ||
    !SAFE_POST_SLUG_RE.test(rawId)
  ) {
    return null;
  }
  return rawId;
}

/**
 * Maps old public URLs to their compatible target paths.
 * Returns null for paths that are already current, malformed, or unknown.
 */
export function resolveLegacyPath(pathname: string): string | null {
  if (!pathname || pathname.startsWith("//") || pathname.includes("\\")) {
    return null;
  }
  const normalized = pathname.replace(/\/+$/, "") || "/";

  if (normalized === "/blog") return "/writing";
  if (normalized.startsWith("/blog/")) {
    const slug = normalized.slice("/blog/".length);
    const safeSlug = sanitizePostSlug(slug);
    return safeSlug ? `/writing/${safeSlug}` : null;
  }
  if (normalized === "/ai") return "/lab";
  if (normalized === "/ai/workbench") return "/lab/workbench";

  return null;
}
