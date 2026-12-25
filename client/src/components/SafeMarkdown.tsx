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
const DISALLOWED_CTRL_INVIS_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
const DISALLOWED_HREF_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\\]/;
const ZERO_PORT_AUTHORITY_RE = /^https?:\/\/(?:\[[^\]]+\]|[^/:?#]+):0(?:[/?#]|$)/i;
const ENCODED_CTRL_RE = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;

export function sanitizeMarkdownHref(rawHref?: string): string | undefined {
  if (typeof rawHref !== "string") return undefined;
  // Reject ASCII/C1 controls, bidi/invisible format characters, null bytes, or backslashes before trim()
  // (JS String.prototype.trim() silently strips \ufeff, \u2028, \u2029, \r, \n, \t)
  if (DISALLOWED_HREF_CHARS_RE.test(rawHref)) return undefined;
  const trimmed = rawHref.trim();
  if (!trimmed) return undefined;
  // Also reject percent-encoded control/bidi/invisible characters (e.g. remark encodes \u202e -> %E2%80%AE)
  if (trimmed.includes("%")) {
    try {
      const decoded = decodeURIComponent(trimmed);
      if (DISALLOWED_CTRL_INVIS_RE.test(decoded)) return undefined;
    } catch {
      // Fall through to protocol/URL parsing; encoded control bytes still checked below
    }
  }
  if (trimmed.startsWith("#")) return trimmed;
  if (trimmed.startsWith("/")) {
    // Reject protocol-relative //evil.com URLs
    if (trimmed.startsWith("//")) return undefined;
    return trimmed;
  }
  if (ZERO_PORT_AUTHORITY_RE.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (!SAFE_URL_PROTOCOLS.has(protocol)) {
      return undefined;
    }
    if (protocol === "http:" || protocol === "https:") {
      if (parsed.username || parsed.password || parsed.port === "0") {
        return undefined;
      }
    } else if (protocol === "mailto:") {
      if (ENCODED_CTRL_RE.test(trimmed)) {
        return undefined;
      }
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
  const safeRel = isInternal
    ? (rel ?? undefined)
    : "noopener noreferrer";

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
