"use client";

import { useState } from "react";
import Card from "@/app/components/Card/Card";
import BlogOutline from "@/app/components/BlogOutline/BlogOutline";
import UserGroupTag from "@/app/components/Tag/UserGroupTag";
import ClientMarkdown, {
  type MarkdownHeading,
} from "@/app/components/Markdown/ClientMarkdown";
import type { PostDetail } from "@/app/lib/api";

/** Client wrapper connecting rendered article headings to BlogOutline. */
export default function BlogArticleClient({ post }: { post: PostDetail }) {
  const [headings, setHeadings] = useState<MarkdownHeading[]>([]);

  return (
    <>
      <BlogOutline headings={headings} />
      <div className="flex justify-center">
        <Card
          title={post.title}
          degistion={post.digest}
          date={post.date}
          imageSrc={post.image ?? undefined}
          content={
            <ClientMarkdown
              markdown={post.markdown}
              onHeadings={setHeadings}
            />
          }
          topRight={
            post.author ? (
              <UserGroupTag
                label={
                  <span className="inline-flex items-center gap-1">
                    <img
                      src="/icons/author.svg"
                      alt="Author"
                      className="h-3 w-3"
                    />
                    <span>{post.author}</span>
                  </span>
                }
                className="border-base-content/60 text-base-content"
                color="neutral"
              />
            ) : undefined
          }
        />
      </div>
    </>
  );
}
