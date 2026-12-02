import type { ReactNode } from "react";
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
import type { LanguageRegistration } from "shiki/core";

export type MarkdownHeading = { id: string; text: string; level: number };

type LangLoader = () => Promise<{ default: LanguageRegistration[] }>;

const LANG_LOADERS: Record<string, LangLoader> = {
  javascript: () => import("shiki/dist/langs/javascript.mjs"),
  js: () => import("shiki/dist/langs/javascript.mjs"),
  typescript: () => import("shiki/dist/langs/typescript.mjs"),
  ts: () => import("shiki/dist/langs/typescript.mjs"),
  jsx: () => import("shiki/dist/langs/jsx.mjs"),
  tsx: () => import("shiki/dist/langs/tsx.mjs"),
  json: () => import("shiki/dist/langs/json.mjs"),
  bash: () => import("shiki/dist/langs/bash.mjs"),
  sh: () => import("shiki/dist/langs/bash.mjs"),
  shell: () => import("shiki/dist/langs/bash.mjs"),
  zsh: () => import("shiki/dist/langs/bash.mjs"),
  rust: () => import("shiki/dist/langs/rust.mjs"),
  rs: () => import("shiki/dist/langs/rust.mjs"),
  python: () => import("shiki/dist/langs/python.mjs"),
  py: () => import("shiki/dist/langs/python.mjs"),
  css: () => import("shiki/dist/langs/css.mjs"),
  html: () => import("shiki/dist/langs/html.mjs"),
  yaml: () => import("shiki/dist/langs/yaml.mjs"),
  yml: () => import("shiki/dist/langs/yaml.mjs"),
  markdown: () => import("shiki/dist/langs/markdown.mjs"),
  md: () => import("shiki/dist/langs/markdown.mjs"),
  sql: () => import("shiki/dist/langs/sql.mjs"),
  diff: () => import("shiki/dist/langs/diff.mjs"),
  go: () => import("shiki/dist/langs/go.mjs"),
  toml: () => import("shiki/dist/langs/toml.mjs"),
};

let highlighterPromise: ReturnType<typeof createHighlighterCore> | undefined;

function getHighlighter() {
  return (highlighterPromise ??= createHighlighterCore({
    themes: [import("shiki/dist/themes/github-dark.mjs")],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  }).catch((error) => {
    highlighterPromise = undefined;
    throw error;
  }));
}

function extractFenceLanguages(markdown: string): string[] {
  const langs = new Set<string>();
  const fenceRegex = /^[ \t]*(?:```|~~~)[ \t]*([A-Za-z0-9_+-]+)/gm;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(markdown)) !== null) {
    langs.add(match[1].toLowerCase());
  }
  return Array.from(langs);
}

/** Render markdown to React elements and collect outline headings on the client. */
export async function renderMarkdownOnClient(
  markdown: string,
): Promise<{ headings: MarkdownHeading[]; content: ReactNode }> {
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

  const fenceLangs = extractFenceLanguages(markdown);
  const hasCodeFence = fenceLangs.length > 0 || /^[ \t]*(?:```|~~~)/m.test(markdown);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rehypePlugins: any[] = [
    [rehypeSlug, { prefix: "article-" }],
    collectHeadings,
    [rehypeKatex, { throwOnError: false, strict: "ignore", trust: false }],
  ];

  if (hasCodeFence) {
    const hl = await getHighlighter();
    const loaded = new Set(hl.getLoadedLanguages());
    const toLoad = fenceLangs
      .filter((lang) => !loaded.has(lang) && LANG_LOADERS[lang])
      .map((lang) => LANG_LOADERS[lang]());
    if (toLoad.length > 0) {
      const mods = await Promise.all(toLoad);
      await hl.loadLanguage(...mods.map((m) => m.default));
    }
    rehypePlugins.push([
      rehypeShiki,
      hl,
      {
        theme: "github-dark",
        defaultLanguage: "text",
        fallbackLanguage: "text",
        addLanguageClass: true,
      },
    ]);
  }

  const rendered = await MarkdownAsync({
    children: markdown,
    remarkRehypeOptions: {
      footnoteLabel: "脚注",
      footnoteBackLabel: "返回引用",
    },
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins,
    components: {
      table: ({ children }) => (
        <div
          className="markdown-table-scroll"
          role="region"
          aria-label="文章表格"
          tabIndex={0}
        >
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
