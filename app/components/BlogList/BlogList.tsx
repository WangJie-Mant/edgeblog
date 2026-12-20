import Link from "next/link";
import Card from "@/app/components/Card/Card";
import { getAllPostSummaries, type PostSummary } from "@/app/lib/api";
import UserGroupTag from "../Tag/UserGroupTag";
import BlogListFilter from "./BlogListFilter";

type BlogTagMeta = {
  key: string;
  label: string;
  color:
    | "primary"
    | "success"
    | "warning"
    | "error"
    | "neutral"
    | "info"
    | "accent";
};

const BLOG_TAGS: BlogTagMeta[] = [
  { key: "nichichou", label: "日常 | Nichichou", color: "primary" },
  { key: "popsc", label: "科普 | PopSc", color: "info" },
  { key: "tools", label: "工具 | Tools", color: "success" },
  { key: "anime", label: "动画 | Anime", color: "warning" },
];

const TAG_ALIAS = new Map(Object.entries({
  nichichou: "nichichou",
  日常: "nichichou",
  "日常|nichichou": "nichichou",
  popsc: "popsc",
  科普: "popsc",
  "科普|popsc": "popsc",
  tools: "tools",
  工具: "tools",
  "工具|tools": "tools",
  anime: "anime",
  动画: "anime",
  "动画|anime": "anime",
}));

const BLOG_TAG_MAP = new Map(BLOG_TAGS.map((tag) => [tag.key, tag]));

function normalizeTagKey(label: string): string {
  const normalized = label.trim().toLowerCase();
  return TAG_ALIAS.get(normalized.replace(/\s+/g, "")) ?? normalized;
}

type Props = {
  page?: number;
  basePath?: string;
  selectedTag?: string | null;
};

export default async function BlogList({
  page = 1,
  basePath = "/blog",
  selectedTag = null,
}: Props) {
  const pageSize = 8;

  let items: PostSummary[] = [];

  try {
    items = await getAllPostSummaries();
  } catch (error) {
    console.error(
      "[BlogList] Error fetching posts:",
      error instanceof Error ? error.message : String(error),
    );
  }

  const tagOptions = new Map(
    BLOG_TAGS.map(({ key, label }) => [key, { key, label, count: 0 }]),
  );

  const taggedPosts = items.map((blog) => {
    const keys = new Set<string>();
    for (const tag of Array.isArray(blog.tags) ? blog.tags : []) {
      if (typeof tag !== "string") continue;
      const label = tag.trim();
      const key = normalizeTagKey(label);
      if (!key || keys.has(key)) continue;

      keys.add(key);
      const option = tagOptions.get(key);
      if (option) {
        option.count++;
      } else {
        tagOptions.set(key, { key, label, count: 1 });
      }
    }
    return { blog, keys };
  });

  const requestedKey = normalizeTagKey(selectedTag ?? "");
  const selectedKey = tagOptions.has(requestedKey) ? requestedKey : null;
  const filteredItems = selectedKey
    ? taggedPosts.filter(({ keys }) => keys.has(selectedKey))
    : taggedPosts;

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const offset = (currentPage - 1) * pageSize;
  const pageItems = filteredItems.slice(offset, offset + pageSize);

  const timelineItems = pageItems.map(({ blog }) => blog)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);
  const showTimelineEllipsis = pageItems.length > 3;
  const tagQuery = selectedKey ? `&tag=${encodeURIComponent(selectedKey)}` : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="lg:flex lg:items-start lg:gap-6">
        <aside className="flex flex-col gap-4 lg:w-[240px] lg:shrink-0">
          <Card
            title=""
            date=""
            className="!w-[220px] !max-w-[220px] !mx-0 my-2"
            content={
              <BlogListFilter
                basePath={basePath}
                selectedTag={selectedKey}
                options={[...tagOptions.values()]}
              />
            }
          />

          <Card
            title=""
            date=""
            className="!w-[220px] !max-w-[220px] !mx-0 my-2 ml-2"
            content={
              <div>
                <div className="text-xs uppercase tracking-widest text-base-content/50 mb-3">
                  时间线
                </div>
                <ul className="timeline timeline-vertical">
                  {timelineItems.map((post, idx, list) => {
                    const isLatest = idx === 0;
                    const isFirst = idx === 0;
                    const isLast =
                      idx === list.length - 1 && !showTimelineEllipsis;
                    return (
                      <li key={`timeline-${post.id}`}>
                        {isFirst ? null : <hr className="bg-base-300 my-0" />}
                        <div
                          className={`timeline-start text-xs ${
                            isLatest
                              ? "text-primary/90"
                              : "text-base-content/60"
                          }`}
                        >
                          {post.date}
                        </div>
                        <div className="timeline-middle">
                          <span
                            className={`block rounded-full ${
                              isLatest
                                ? "h-3 w-3 bg-primary shadow-[0_0_0_4px_rgba(255,255,255,0.18)]"
                                : "h-2 w-2 bg-base-300"
                            }`}
                          />
                        </div>
                        <div
                          className={`timeline-end text-sm mt-1 ${
                            isLatest
                              ? "text-base-content font-semibold"
                              : "text-base-content"
                          }`}
                        >
                          {post.title}
                        </div>
                        {isLast ? null : <hr className="bg-base-300 my-0" />}
                      </li>
                    );
                  })}
                  {showTimelineEllipsis ? (
                    <li>
                      <hr className="bg-base-300 my-0" />
                      <div className="timeline-start text-xs text-base-content/50">
                        ...
                      </div>
                      <div className="timeline-middle">
                        <span className="block h-2 w-2 rounded-full bg-base-300" />
                      </div>
                      <div className="timeline-end" />
                    </li>
                  ) : null}
                </ul>
              </div>
            }
          />
        </aside>

        <div className="space-y-4 flex-1">
          {pageItems.map(({ blog, keys }) => {
            const tagKey = [...keys].find((key) => BLOG_TAG_MAP.has(key));
            const tagMeta = tagKey ? BLOG_TAG_MAP.get(tagKey) : null;
            const authorLabel = blog.author?.trim();
            const authorTag = authorLabel ? (
              <UserGroupTag
                label={
                  <span className="inline-flex items-center gap-1">
                    <img
                      src="/icons/author.svg"
                      alt="Author"
                      className="h-3 w-3"
                    />
                    <span>{authorLabel}</span>
                  </span>
                }
                className="border-base-content/60 text-base-content"
                color="neutral"
              />
            ) : null;
            return (
              <Card
                key={blog.id}
                title={blog.title}
                degistion={blog.digest}
                date={blog.date}
                link={`${basePath}/${blog.id}`}
                imageSrc={blog.image ?? undefined}
                topRight={
                  authorTag || tagMeta ? (
                    <div className="flex items-center gap-2">
                      {authorTag}
                      {tagMeta ? (
                        <UserGroupTag
                          label={tagMeta.label}
                          color={tagMeta.color}
                        />
                      ) : null}
                    </div>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      </div>
      <div className="sticky bottom-0 mt-auto border-t border-base-200 bg-base-100/90 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 max-w-5xl mx-auto">
          <Link
            aria-label="Previous page"
            className={`btn btn-sm ${currentPage <= 1 ? "btn-disabled" : "btn-outline"}`}
            href={`${basePath}?page=${Math.max(currentPage - 1, 1)}${tagQuery}`}
          >
            ‹ Prev
          </Link>

          <span className="text-sm text-base-content/70">
            Page {currentPage} / {totalPages}
          </span>

          <Link
            aria-label="Next page"
            className={`btn btn-sm ${currentPage >= totalPages ? "btn-disabled" : "btn-outline"}`}
            href={`${basePath}?page=${Math.min(currentPage + 1, totalPages)}${tagQuery}`}
          >
            Next ›
          </Link>
        </div>
      </div>
    </div>
  );
}
