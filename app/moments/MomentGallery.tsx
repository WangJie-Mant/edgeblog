"use client";

import { useRef, useState } from "react";

export default function MomentGallery({ images }: { images: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const multiple = images.length > 1;

  function move(step: number) {
    setIndex(current => current === null ? null : (current + step + images.length) % images.length);
  }

  return (
    <div className={multiple ? "mt-4 grid grid-cols-2 gap-2" : "mt-4"}>
      {images.map((src, i) => (
        <button
          key={src}
          type="button"
          aria-label={`查看配图 ${i + 1}`}
          aria-haspopup="dialog"
          className="block max-w-full cursor-zoom-in overflow-hidden rounded-xl transition-opacity hover:opacity-80"
          onClick={() => {
            setIndex(i);
            dialog.current?.showModal();
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" src={src} alt={`日常配图 ${i + 1}`}
            className={multiple ? "aspect-square w-full object-cover" : "max-h-[70vh] rounded-xl"} />
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-label="日常图片预览"
        className="moment-preview fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-white backdrop:bg-black/90"
        onClose={() => setIndex(null)}
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={event => {
          if (!multiple) return;
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
        onTouchStart={({ touches }) => {
          touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!multiple || !touch.current) return;
          const dx = changedTouches[0].clientX - touch.current.x;
          const dy = changedTouches[0].clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        }}
      >
        <button type="button" aria-label="关闭预览" onClick={() => dialog.current?.close()}
          className="absolute top-4 right-4 size-11 cursor-pointer rounded-full bg-white/10 text-xl hover:bg-white/20">✕</button>
        {index !== null && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={images[index]} src={images[index]} alt={`日常配图 ${index + 1}`}
              className="absolute inset-0 m-auto max-h-[calc(100dvh-9rem)] max-w-full touch-pan-y touch-pinch-zoom object-contain sm:max-w-[88vw]" />
            {multiple && (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-5">
                <button type="button" aria-label="上一张" onClick={() => move(-1)}
                  className="size-11 cursor-pointer rounded-full bg-white/10 text-xl hover:bg-white/20">←</button>
                <span aria-live="polite" className="font-mono text-sm">{index + 1} / {images.length}</span>
                <button type="button" aria-label="下一张" onClick={() => move(1)}
                  className="size-11 cursor-pointer rounded-full bg-white/10 text-xl hover:bg-white/20">→</button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
