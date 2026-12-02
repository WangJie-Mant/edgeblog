"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  renderMarkdownOnClient,
  type MarkdownHeading,
} from "./clientRenderMarkdown";

type ClientMarkdownRendererProps = {
  markdown: string;
  onHeadings?: (headings: MarkdownHeading[]) => void;
};

export default function ClientMarkdownRenderer({
  markdown,
  onHeadings,
}: ClientMarkdownRendererProps) {
  const [content, setContent] = useState<ReactNode>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    renderMarkdownOnClient(markdown)
      .then((result) => {
        if (cancelled) return;
        setError(false);
        setContent(result.content);
        onHeadings?.(result.headings);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[ClientMarkdown] Failed to render markdown:", err);
        setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [markdown, onHeadings]);

  if (error) {
    return (
      <div className="markdown-body blog-markdown">
        <pre className="whitespace-pre-wrap break-words">{markdown}</pre>
      </div>
    );
  }

  if (content === null) {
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

  return <>{content}</>;
}
