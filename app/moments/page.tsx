import Link from "next/link";
import { getMoments } from "../lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "日常 · N4" };

const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hour12: false,
});

export default async function MomentsPage({
  searchParams,
}: {
  searchParams: Promise<{ before?: string }>;
}) {
  const cursor = Number((await searchParams).before);
  const before = Number.isSafeInteger(cursor) && cursor > 0 ? cursor : undefined;
  const { items, more } = await getMoments(before);

  return (
    <section className="mx-auto max-w-2xl px-6 pt-8 pb-20">
      <h1 className="text-3xl font-bold">日常</h1>
      <p className="mt-2 mb-10 text-base-content/60">没写成博客的片刻。</p>
      {!items.length && <p className="py-10 text-base-content/60">这里还没有日常。</p>}
      <ol className="ml-1 border-l border-base-content/20">
        {items.map(item => (
          <li key={item.id} className="relative pl-6 pb-12 last:pb-2">
            <span className="absolute top-2 -left-[4.5px] size-2 rounded-full bg-base-content" />
            <time dateTime={item.created_at} className="font-mono text-sm text-base-content/60">
              {dateFormat.format(new Date(item.created_at))}
            </time>
            {item.content && <p className="mt-3 leading-8 whitespace-pre-wrap [overflow-wrap:anywhere]">{item.content}</p>}
            {!!item.images.length && (
              <div className={item.images.length === 1 ? "mt-4" : "mt-4 grid grid-cols-2 gap-2"}>
                {item.images.map((src, index) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl transition-opacity hover:opacity-80">
                    {/* R2 serves the original image directly on the Worker route. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" src={src} alt={`日常配图 ${index + 1}`}
                      className={item.images.length === 1 ? "max-h-[70vh] rounded-xl" : "aspect-square w-full object-cover"} />
                  </a>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
      <nav className="mt-10 flex justify-between">
        {before && <Link className="btn btn-ghost" href="/moments">回到最新</Link>}
        {more && <Link className="btn btn-outline ml-auto rounded-full" href={`/moments?before=${items[items.length - 1].id}`}>更早的日常 →</Link>}
      </nav>
    </section>
  );
}
