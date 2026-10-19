"use client";

import { useEffect } from "react";
import type { Tutorial } from "./types";

type TutorialModalProps = {
  tutorial: Tutorial;
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onGoTo: (index: number) => void;
  onClose: () => void;
  onFinish: () => void;
};

export default function TutorialModal({
  tutorial,
  stepIndex,
  onPrev,
  onNext,
  onGoTo,
  onClose,
  onFinish,
}: TutorialModalProps) {
  const steps = tutorial.steps;
  const step = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
      if (event.key === "ArrowLeft") {
        onPrev();
      }
      if (event.key === "ArrowRight") {
        onNext();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext]);

  if (!step) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
      <div className="relative flex h-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl rounded-2xl border border-white/35 bg-base-100 text-base-content shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between border-b border-white/25 px-6 py-4">
            <div className="text-xs uppercase tracking-[0.2em] text-base-content/60">
              {tutorial.key}
            </div>
            <button
              className="rounded-full border border-white/50 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/10"
              onClick={onClose}
              type="button"
            >
              Close
            </button>
          </div>

          <div className="px-6 py-6">
            <div className="text-2xl font-semibold text-white">
              {step.title}({stepIndex + 1}/{steps.length})
            </div>
            {step.subtitle ? (
              <div className="mt-2 text-sm text-base-content/60">{step.subtitle}</div>
            ) : null}
            <div className="mt-4 text-base leading-relaxed text-base-content">
              {step.contentHtml ? (
                <div
                  className="prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: step.contentHtml }}
                />
              ) : (
                step.content
              )}
            </div>
            {step.image ? (
              <div className="mt-5 overflow-hidden rounded-xl border border-white/25">
                <img
                  src={step.image}
                  alt={step.imageAlt || step.title}
                  className="h-auto w-full object-cover"
                  loading="lazy"
                />
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/25 px-6 py-4">
            <div className="flex items-center gap-3">
              <button
                className="rounded-full border border-white/50 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={onPrev}
                type="button"
                disabled={isFirst}
              >
                Previous
              </button>
              <button
                className="rounded-full border border-white bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-white/85"
                onClick={isLast ? onFinish : onNext}
                type="button"
              >
                {isLast ? "Finish" : "Next"}
              </button>
            </div>
            <div className="flex items-center gap-2">
              {steps.map((_, index) => {
                const active = index === stepIndex;
                return (
                  <button
                    key={`${tutorial.key}-dot-${index}`}
                    type="button"
                    aria-label={`Go to step ${index + 1}`}
                    onClick={() => onGoTo(index)}
                    className={`h-2.5 w-2.5 rounded-full transition ${
                      active
                        ? "bg-white shadow-[0_0_12px_rgba(255,255,255,0.45)]"
                        : "bg-base-300"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
