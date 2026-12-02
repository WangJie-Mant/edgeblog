import BackToPreviousPage from "@/app/components/BackToPre/BackToPreviousPage";
import ChatBoard from "@/app/components/Comments/ChatBoard";
import { getPostDetail } from "@/app/lib/api";
import BlogArticleClient from "@/app/components/Markdown/BlogArticleClient";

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

  return (
    <main className="py-8">
      <div>
        <BackToPreviousPage />
      </div>
      <BlogArticleClient post={post} />
      {/* 评论区 */}
      <div className="mt-6">
        <ChatBoard threadId={`blog:${slug}`} title="评论" />
      </div>
    </main>
  );
}
