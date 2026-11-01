import BackToPreviousPage from "@/app/components/BackToPre/BackToPreviousPage";
import ChatBoard from "@/app/components/Comments/ChatBoard";
import { getPostDetail } from "@/app/lib/api";
import Card from "@/app/components/Card/Card";
import BlogOutline from "@/app/components/BlogOutline/BlogOutline";
import UserGroupTag from "@/app/components/Tag/UserGroupTag";
import { renderMarkdown } from "@/app/components/Markdown/renderMarkdown";

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const slug = (await params).id;
  let post: Awaited<ReturnType<typeof getPostDetail>>;
  try {
    post = await getPostDetail(slug);
  } catch {
    return (
      <main className="py-8">
        <div className="alert alert-error w-[90vw] sm:w-[85vw] lg:w-[70vw] max-w-4xl mx-auto">
          <span>未找到博客：{slug}</span>
        </div>
      </main>
    );
  }
  const { content, headings } = await renderMarkdown(post.markdown);

  return (
    <main className="py-8">
      <div>
        <BackToPreviousPage />
      </div>
      <BlogOutline headings={headings} />
      <div className="flex justify-center">
        <Card
          title={post.title}
          degistion={post.digest}
          date={post.date}
          imageSrc={post.image ?? undefined}
          content={content}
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
      {/* 评论区 */}
      <div className="mt-6">
        <ChatBoard threadId={`blog:${slug}`} title="评论" />
      </div>
    </main>
  );
}
