"use client";

import { useEffect, useRef } from "react";
import { drawOppositeEdgesWeaveScene } from "./canvas/drawOppositeEdgesWeaveScene";
import { drawN4Scene } from "./canvas/drawN4Scene";
import { parseWeaveText, type WeaveTextConfig } from "./canvas/weaveText";
import { ANIMATION_TIMING, N4_DURATION, TITLE_FULLY_VISIBLE_PROGRESS } from "./animationTiming";

const DUST_START =
  ANIMATION_TIMING.weaveMs * TITLE_FULLY_VISIBLE_PROGRESS +
  ANIMATION_TIMING.titleHoldMs;
const DUST_END = DUST_START + ANIMATION_TIMING.titleDustMs;
const N4_START = DUST_END + ANIMATION_TIMING.titleToN4GapMs;
const HOME_START = N4_START + N4_DURATION;

export default function EntranceCanvas({
  onHomeReady,
  skipAnimation,
}: {
  onHomeReady: () => void;
  skipAnimation: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let frame = 0;
    let startTime: number | null = null;
    let elapsed = 0;
    let width = 0;
    let height = 0;
    let didRevealHome = false;
    let disposed = false;
    let textConfig: WeaveTextConfig = { items: [], separator: "•" };
    const controller = new AbortController();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const skipOpening = skipAnimation || reducedMotion;

    const draw = () => {
      if (elapsed >= N4_START) {
        drawN4Scene(ctx, width, height, elapsed - N4_START);
        if (elapsed >= HOME_START && !didRevealHome) {
          didRevealHome = true;
          onHomeReady();
        }
        return;
      }
      if (elapsed >= DUST_END) {
        ctx.fillStyle = "#111";
        ctx.fillRect(0, 0, width, height);
        return;
      }
      const progress = Math.min(elapsed / ANIMATION_TIMING.weaveMs, 1);
      const dust = Math.min(
        Math.max((elapsed - DUST_START) / ANIMATION_TIMING.titleDustMs, 0),
        1,
      );
      drawOppositeEdgesWeaveScene(ctx, width, height, progress, textConfig, dust);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };

    const render = (now: number) => {
      if (startTime === null) startTime = now;
      elapsed = now - startTime + (skipOpening ? HOME_START + ANIMATION_TIMING.meteorFadeMs : 0);
      draw();
      if (!reducedMotion || !didRevealHome) {
        frame = requestAnimationFrame(render);
      }
    };

    const start = async () => {
      if (!skipOpening) {
        try {
          const response = await fetch("/weave-text.md", { signal: controller.signal });
          if (!response.ok) throw new Error(`weave-text.md: ${response.status}`);
          textConfig = parseWeaveText(await response.text());
        } catch (error) {
          if (controller.signal.aborted) return;
          console.error("Could not load weave text:", error);
        }
      }
      if (disposed) return;
      elapsed = skipOpening ? HOME_START + ANIMATION_TIMING.meteorFadeMs : 0;
      resize();
      frame = requestAnimationFrame(render);
      window.addEventListener("resize", resize);
    };

    void start();
    return () => {
      disposed = true;
      controller.abort();
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, [onHomeReady, skipAnimation]);

  return <canvas className="weave-home-canvas" ref={canvasRef} aria-hidden="true" />;
}
