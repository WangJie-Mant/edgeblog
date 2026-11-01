import "server-only";

import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype/core";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { visit } from "unist-util-visit";
import { toText } from "hast-util-to-text";
import type { Root } from "hast";

export type MarkdownHeading = { id: string; text: string; level: number };

// Reuse the highlighter across requests; only bundle common blog languages.
// The JavaScript engine avoids runtime WASM initialization in the Worker.
let highlighter: ReturnType<typeof createHighlighterCore> | undefined;
function getHighlighter() {
  return (highlighter ??= createHighlighterCore({
    themes: [import("shiki/dist/themes/github-dark.mjs")],
    langs: [
      import("shiki/dist/langs/javascript.mjs"),
      import("shiki/dist/langs/typescript.mjs"),
      import("shiki/dist/langs/jsx.mjs"),
      import("shiki/dist/langs/tsx.mjs"),
      import("shiki/dist/langs/json.mjs"),
      import("shiki/dist/langs/bash.mjs"),
      import("shiki/dist/langs/rust.mjs"),
      import("shiki/dist/langs/python.mjs"),
      import("shiki/dist/langs/css.mjs"),
      import("shiki/dist/langs/html.mjs"),
      import("shiki/dist/langs/yaml.mjs"),
      import("shiki/dist/langs/markdown.mjs"),
      import("shiki/dist/langs/sql.mjs"),
      import("shiki/dist/langs/diff.mjs"),
      import("shiki/dist/langs/go.mjs"),
      import("shiki/dist/langs/toml.mjs"),
    ],
    engine: createJavaScriptRegexEngine(),
  }).catch((error) => {
    highlighter = undefined;
    throw error;
  }));
}

/** Render the article and collect its outline from the very same HTML tree. */
export async function renderMarkdown(markdown: string) {
  const headings: MarkdownHeading[] = [];
  function collectHeadings() {
    return (tree: Root) => {
      visit(tree, "element", (node) => {
        if (!/^h[1-6]$/.test(node.tagName)) return;
        headings.push({
          id: String(node.properties.id),
          text: toText(node),
          level: Number(node.tagName[1]),
        });
      });
    };
  }

  const rendered = await MarkdownAsync({
    children: markdown,
    remarkRehypeOptions: {
      footnoteLabel: "脚注",
      footnoteBackLabel: "返回引用",
    },
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [
      [rehypeSlug, { prefix: "article-" }],
      collectHeadings,
      [rehypeKatex, { throwOnError: false, strict: "ignore", trust: false }],
      [rehypeShiki, await getHighlighter(), {
        theme: "github-dark",
        defaultLanguage: "text",
        fallbackLanguage: "text",
        addLanguageClass: true,
      }],
    ],
    components: {
      // Keep wide tables scrollable without widening the entire article.
      table: ({ children }) => (
        <div className="markdown-table-scroll" role="region" aria-label="文章表格" tabIndex={0}>
          <table>{children}</table>
        </div>
      ),
    },
  });

  return {
    headings,
    content: <div className="markdown-body blog-markdown">{rendered}</div>,
  };
}
