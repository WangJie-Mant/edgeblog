import { drawMeteorField } from "./drawMeteorField";
import { ANIMATION_TIMING, N4_DURATION } from "../animationTiming";

// NextBlog's navbar uses Tailwind's text-xl: 1.25rem = 20 CSS px.
const FINAL_SIZE = 20;
const INK = "#fff";

type Fragment = {
  x: number;
  y: number;
  width: number;
  height: number;
  trigger: number;
  dx: number;
  dy: number;
};

type LetterSource = {
  canvas: HTMLCanvasElement;
  fragments: Fragment[];
  scale: number;
};

let cached: { key: string; value: LetterSource } | null = null;

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function smooth(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function prepare(ctx: CanvasRenderingContext2D, width: number): LetterSource {
  const ratio = Math.min(Math.max(ctx.getTransform().a, 1), 2);
  const fontSize = Math.min(172, Math.max(92, width * 0.22));
  const key = `${width}:${ratio}:${fontSize}`;
  if (cached?.key === key) return cached.value;

  const canvas = document.createElement("canvas");
  const temp = canvas.getContext("2d", { willReadFrequently: true });
  if (!temp) return { canvas, fragments: [], scale: 1 };
  temp.font = `900 ${fontSize}px system-ui, sans-serif`;
  const textWidth = temp.measureText("N4").width;
  const logicalWidth = Math.ceil(textWidth + 24);
  const logicalHeight = Math.ceil(fontSize * 1.25);
  canvas.width = Math.ceil(logicalWidth * ratio);
  canvas.height = Math.ceil(logicalHeight * ratio);
  temp.setTransform(ratio, 0, 0, ratio, 0, 0);
  temp.font = `900 ${fontSize}px system-ui, sans-serif`;
  temp.textBaseline = "alphabetic";
  temp.fillStyle = INK;
  temp.fillText("N4", 12, fontSize);

  const pixels = temp.getImageData(0, 0, canvas.width, canvas.height).data;
  const cell = Math.max(4, Math.round(4 * ratio));
  const fragments: Fragment[] = [];
  for (let y = 0; y < canvas.height; y += cell) {
    for (let x = 0; x < canvas.width; x += cell) {
      const fw = Math.min(cell, canvas.width - x);
      const fh = Math.min(cell, canvas.height - y);
      let ink = false;
      for (let py = y; py < y + fh && !ink; py++) {
        for (let px = x; px < x + fw; px++) {
          if (pixels[(py * canvas.width + px) * 4 + 3] > 32) {
            ink = true;
            break;
          }
        }
      }
      if (!ink) continue;
      const across = x / canvas.width;
      const down = y / canvas.height;
      const irregularity =
        (noise(Math.floor(x / (cell * 3)), Math.floor(y / (cell * 3)), 1) - 0.5) * 0.08;
      fragments.push({
        x,
        y,
        width: fw,
        height: fh,
        trigger: clamp(0.08 + (across * 0.55 + down * 0.45) * 0.62 + irregularity),
        dx: (noise(x, y, 2) - 0.5) * 65,
        dy: (noise(x, y, 3) - 0.5) * 58,
      });
    }
  }
  const value = { canvas, fragments, scale: FINAL_SIZE / fontSize };
  cached = { key, value };
  return value;
}

function drawFinal(ctx: CanvasRenderingContext2D, source: LetterSource) {
  ctx.drawImage(
    source.canvas,
    0,
    0,
    source.canvas.width,
    source.canvas.height,
    28,
    22,
    (source.canvas.width / Math.min(Math.max(ctx.getTransform().a, 1), 2)) * source.scale,
    (source.canvas.height / Math.min(Math.max(ctx.getTransform().a, 1), 2)) * source.scale,
  );
}

export function drawN4Scene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
) {
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, width, height);
  const source = prepare(ctx, width);
  const { canvas, fragments } = source;
  if (!canvas.width || !canvas.height) return;
  const ratio = Math.min(Math.max(ctx.getTransform().a, 1), 2);
  const sourceX = (width - canvas.width / ratio) / 2;
  const sourceY = (height - canvas.height / ratio) / 2;

  if (elapsed < ANIMATION_TIMING.n4AppearMs + ANIMATION_TIMING.n4HoldMs) {
    ctx.globalAlpha = smooth(elapsed / ANIMATION_TIMING.n4AppearMs);
    ctx.drawImage(canvas, sourceX, sourceY, canvas.width / ratio, canvas.height / ratio);
    ctx.globalAlpha = 1;
    return;
  }

  const progress = clamp(
    (elapsed - ANIMATION_TIMING.n4AppearMs - ANIMATION_TIMING.n4HoldMs) /
      ANIMATION_TIMING.n4BreakMs,
  );
  if (progress >= 1) {
    const ambientElapsed = Math.max(0, elapsed - N4_DURATION);
    ctx.save();
    ctx.globalAlpha = smooth(ambientElapsed / ANIMATION_TIMING.meteorFadeMs);
    drawMeteorField(ctx, width, height, ambientElapsed / 1000);
    ctx.restore();
    drawFinal(ctx, source);
    return;
  }

  for (const fragment of fragments) {
    const sx = sourceX + fragment.x / ratio;
    const sy = sourceY + fragment.y / ratio;
    const fw = fragment.width / ratio;
    const fh = fragment.height / ratio;
    if (progress < fragment.trigger) {
      ctx.drawImage(canvas, fragment.x, fragment.y, fragment.width, fragment.height, sx, sy, fw, fh);
    } else {
      const age = clamp((progress - fragment.trigger) / 0.24);
      if (age < 1) {
        ctx.globalAlpha = (1 - age) ** 1.5;
        ctx.drawImage(
          canvas,
          fragment.x,
          fragment.y,
          fragment.width,
          fragment.height,
          sx + fragment.dx * age,
          sy + fragment.dy * age - 18 * age * age,
          fw,
          fh,
        );
      }
    }

    // The small N4 reforms in the same top-left-to-bottom-right order.
    const formingStart = fragment.trigger + 0.04;
    if (progress >= formingStart) {
      const forming = smooth((progress - formingStart) / 0.2);
      ctx.globalAlpha = forming;
      ctx.drawImage(
        canvas,
        fragment.x,
        fragment.y,
        fragment.width,
        fragment.height,
        28 + (fragment.x / ratio) * source.scale + fragment.dx * (1 - forming) * 0.28,
        22 + (fragment.y / ratio) * source.scale + fragment.dy * (1 - forming) * 0.28,
        fw * source.scale,
        fh * source.scale,
      );
    }
    ctx.globalAlpha = 1;
  }
}
