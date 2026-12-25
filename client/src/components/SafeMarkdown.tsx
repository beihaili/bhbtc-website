import type { AnchorHTMLAttributes } from "react";
import {
  Streamdown,
  defaultRehypePlugins,
  type StreamdownProps,
} from "streamdown";

type RehypePlugins = NonNullable<StreamdownProps["rehypePlugins"]>;

function buildSafeRehypePlugins(): RehypePlugins {
  const plugins: RehypePlugins = [];
  const hardenEntry = defaultRehypePlugins.harden;
  if (Array.isArray(hardenEntry) && typeof hardenEntry[0] === "function") {
    const [hardenPlugin, defaultOpts] = hardenEntry as [
      unknown,
      Record<string, unknown> | undefined,
    ];
    plugins.push([
      hardenPlugin,
      {
        ...(defaultOpts ?? {}),
        allowDataImages: false,
      },
    ] as RehypePlugins[number]);
  } else if (hardenEntry) {
    plugins.push(hardenEntry);
  }

  if (defaultRehypePlugins.katex) {
    plugins.push(defaultRehypePlugins.katex);
  }
  return plugins;
}

export const SAFE_MARKDOWN_REHYPE_PLUGINS = buildSafeRehypePlugins();

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

export function sanitizeMarkdownHref(rawHref?: string): string | undefined {
  if (typeof rawHref !== "string") return undefined;
  const trimmed = rawHref.trim();
  if (!trimmed) return undefined;
  // Reject ASCII control characters, null bytes, or backslashes that enable protocol confusion
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return undefined;
  if (trimmed.startsWith("#")) return trimmed;
  if (trimmed.startsWith("/")) {
    // Reject protocol-relative //evil.com URLs
    if (trimmed.startsWith("//")) return undefined;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (!SAFE_URL_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return undefined;
    }
    return parsed.href;
  } catch {
    return undefined;
  }
}

type MarkdownAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  node?: unknown;
};

export function SafeMarkdownLink({
  node: _node,
  href,
  rel,
  target,
  className,
  ...props
}: MarkdownAnchorProps) {
  const safeHref = sanitizeMarkdownHref(href);
  const mergedClass = [
    "wrap-anywhere font-medium text-primary underline",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!safeHref) {
    return <span className="text-muted-foreground">{props.children}</span>;
  }

  const isInternal = safeHref.startsWith("#") || safeHref.startsWith("/");
  const safeTarget = isInternal ? undefined : (target ?? "_blank");
  const safeRel =
    safeTarget === "_blank" ? "noopener noreferrer" : (rel ?? undefined);

  return (
    <a
      {...props}
      className={mergedClass}
      href={safeHref}
      target={safeTarget}
      rel={safeRel}
    />
  );
}

export default function SafeMarkdown({ children }: { children: string }) {
  return (
    <Streamdown
      rehypePlugins={SAFE_MARKDOWN_REHYPE_PLUGINS}
      mermaidConfig={{ securityLevel: "strict" }}
      components={{ a: SafeMarkdownLink }}
    >
      {children}
    </Streamdown>
  );
}
