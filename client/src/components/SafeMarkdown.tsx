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

type MarkdownAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  node?: unknown;
};

function SafeMarkdownLink({
  node: _node,
  href,
  rel,
  target,
  className,
  ...props
}: MarkdownAnchorProps) {
  const safeTarget = target ?? "_blank";
  const safeRel =
    safeTarget === "_blank" ? "noopener noreferrer" : (rel ?? undefined);
  const mergedClass = [
    "wrap-anywhere font-medium text-primary underline",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <a
      {...props}
      className={mergedClass}
      href={href}
      target={safeTarget}
      rel={safeRel}
    />
  );
}

export default function SafeMarkdown({ children }: { children: string }) {
  return (
    <Streamdown
      rehypePlugins={SAFE_MARKDOWN_REHYPE_PLUGINS}
      components={{ a: SafeMarkdownLink }}
    >
      {children}
    </Streamdown>
  );
}
