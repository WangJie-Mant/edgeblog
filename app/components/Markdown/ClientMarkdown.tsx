"use client";

import dynamic from "next/dynamic";
import type { MarkdownHeading } from "./clientRenderMarkdown";

export type { MarkdownHeading };

function MarkdownSkeleton() {
  return (
    <div className="markdown-body blog-markdown" aria-busy="true">
      <div className="space-y-3 py-2 opacity-60">
        <div className="h-4 w-3/4 rounded bg-base-content/10 animate-pulse" />
        <div className="h-4 w-full rounded bg-base-content/10 animate-pulse" />
        <div className="h-4 w-5/6 rounded bg-base-content/10 animate-pulse" />
      </div>
    </div>
  );
}

const DynamicMarkdownRenderer = dynamic(
  () => import("./ClientMarkdownRenderer"),
  {
    ssr: false,
    loading: () => <MarkdownSkeleton />,
  },
);

type ClientMarkdownProps = {
  markdown: string;
  onHeadings?: (headings: MarkdownHeading[]) => void;
};

/**
 * Loads the markdown/Shiki/KaTeX renderer strictly on the client via ssr: false
 * so Cloudflare Worker SSR never bundles or initializes syntax grammars.
 */
export default function ClientMarkdown({
  markdown,
  onHeadings,
}: ClientMarkdownProps) {
  return (
    <DynamicMarkdownRenderer markdown={markdown} onHeadings={onHeadings} />
  );
}
