"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

function Preview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={file.name} className="aspect-square w-full rounded-lg object-cover" />;
}

export default function MomentComposer({ token }: { token: string }) {
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const body = new FormData();
    body.set("content", content.trim());
    files.forEach(file => body.append("images", file));
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/moments", {
        method: "POST", body, headers: { Authorization: "Bearer " + token },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setMessage(data?.error || "发布失败，请稍后重试");
        return;
      }
      setFiles([]);
      setContent("");
      setMessage("日常已发布");
    } catch {
      setMessage("网络异常，请检查是否已发布");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={publish} className="card bg-base-100 shadow-sm">
      <fieldset disabled={busy} className="card-body">
        <h2 className="card-title">分享日常</h2>
        <textarea aria-label="日常内容" className="textarea w-full" rows={5} maxLength={1000}
          placeholder="今天有什么想记下来的？" value={content}
          onChange={event => { setContent(event.target.value); setMessage(""); }} />
        <div className="flex justify-between gap-2 text-xs opacity-70">
          <span>最多 4 张 JPG、PNG、WebP 或 GIF，共 20 MB</span>
          <span>{content.length}/1000</span>
        </div>
        {!!files.length && <div className="grid grid-cols-4 gap-2">
          {files.map((file, index) => (
            <div key={index} className="relative">
              <Preview file={file} />
              <button type="button" aria-label={`移除配图 ${index + 1}`} className="btn btn-circle btn-xs absolute top-1 right-1"
                onClick={() => setFiles(files.filter((_, i) => i !== index))}>✕</button>
            </div>
          ))}
        </div>}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="btn btn-outline relative">
            添加图片
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif"
              className="absolute inset-0 w-full cursor-pointer opacity-0" disabled={files.length >= 4}
              onChange={event => {
                const next = [...files, ...Array.from(event.target.files || [])];
                event.target.value = "";
                if (next.length > 4 || next.reduce((sum, file) => sum + file.size, 0) > 20 * 1024 * 1024) {
                  setMessage("最多 4 张图片，总大小不能超过 20 MB");
                  return;
                }
                setMessage("");
                setFiles(next);
              }} />
          </label>
          <span role="status">{message}</span>
          <button className="btn btn-primary ml-auto" disabled={busy || (!content.trim() && !files.length)}>
            {busy ? "发布中…" : "发布日常"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
