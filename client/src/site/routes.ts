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

/**
 * Maps old public URLs to their compatible target paths.
 * Returns null for paths that are already current or unknown.
 */
export function resolveLegacyPath(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";

  if (normalized === "/blog") return "/writing";
  if (normalized.startsWith("/blog/")) {
    return normalized.replace(/^\/blog/, "/writing");
  }
  if (normalized === "/ai") return "/lab";
  if (normalized === "/ai/workbench") return "/lab/workbench";

  return null;
}
