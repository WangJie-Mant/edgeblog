import { FONT_SIZE, TITLE_FONT, placeTitle } from "./titleLayout";

export type DustOrder = "simultaneous" | "sequential";

type Fragment = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  x: number;
  y: number;
  trigger: number;
  vx: number;
  vy: number;
  spread: number;
  opacity: number;
  shade: number;
};

type DustSource = {
  canvas: HTMLCanvasElement;
  fragments: Fragment[];
  ratio: number;
};

let cached: { key: string; source: DustSource } | null = null;

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function random(x: number, y: number, seed: number) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

function prepareTitleDust(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  order: DustOrder,
): DustSource {
  const ratio = Math.min(Math.max(ctx.getTransform().a, 1), 2);
  const key = `${width}:${height}:${ratio}:${TITLE_FONT}:${order}`;
  if (cached?.key === key) return cached.source;

  ctx.save();
  ctx.font = TITLE_FONT;
  const placed = placeTitle(ctx, width, height);
  const advances = placed.map((item) => ctx.measureText(item.char).width);
  ctx.restore();

  const left = Math.floor(Math.min(...placed.map((item) => item.x)) - 4);
  const right = Math.ceil(
    Math.max(...placed.map((item, index) => item.x + advances[index])) + 4,
  );
  const top = Math.floor(Math.min(...placed.map((item) => item.y)) - FONT_SIZE - 5);
  const bottom = Math.ceil(Math.max(...placed.map((item) => item.y)) + FONT_SIZE + 5);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((right - left) * ratio);
  canvas.height = Math.ceil((bottom - top) * ratio);
  const sourceCtx = canvas.getContext("2d", { willReadFrequently: true });
  if (!sourceCtx) {
    const source = { canvas, fragments: [], ratio };
    cached = { key, source };
    return source;
  }

  sourceCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  sourceCtx.font = TITLE_FONT;
  sourceCtx.textAlign = "left";
  sourceCtx.textBaseline = "middle";
  sourceCtx.fillStyle = "#ffffff";
  for (const item of placed) {
    sourceCtx.fillText(item.char, item.x - left, item.y - top);
  }

  const rowYs = [...new Set(placed.map((item) => item.y))].sort((a, b) => a - b);
  const rows = rowYs.map((y) => {
    const chars = placed.filter((item) => item.y === y);
    return { y, chars };
  });

  const pixels = sourceCtx.getImageData(0, 0, canvas.width, canvas.height).data;
  const cell = Math.max(3, Math.round(ratio * 3));
  const fragments: Fragment[] = [];
  for (let sy = 0; sy < canvas.height; sy += cell) {
    for (let sx = 0; sx < canvas.width; sx += cell) {
      const sw = Math.min(cell, canvas.width - sx);
      const sh = Math.min(cell, canvas.height - sy);
      let alphaSum = 0;
      let peakAlpha = 0;
      for (let py = sy; py < sy + sh; py++) {
        for (let px = sx; px < sx + sw; px++) {
          const alpha = pixels[(py * canvas.width + px) * 4 + 3];
          alphaSum += alpha;
          peakAlpha = Math.max(peakAlpha, alpha);
        }
      }
      if (peakAlpha < 24) continue;

      const x = left + sx / ratio;
      const y = top + sy / ratio;
      const centreY = y + sh / (2 * ratio);
      let rowIndex = 0;
      for (let index = 1; index < rows.length; index++) {
        if (Math.abs(centreY - rows[index].y) < Math.abs(centreY - rows[rowIndex].y)) {
          rowIndex = index;
        }
      }
      const row = rows[rowIndex];
      const centreX = x + sw / (2 * ratio);
      const owner = row.chars.find(
        (item) => centreX < item.x + advances[item.index],
      ) ?? row.chars[row.chars.length - 1];
      const across = clamp(
        (centreX - owner.x) / Math.max(advances[owner.index], 1),
      );
      const downward = clamp((centreY - row.y + FONT_SIZE / 2) / FONT_SIZE);
      const jitter = (random(sx, sy, 1) - 0.5) * 0.008;
      const localSweep = 0.6 * across + 0.4 * downward;
      const glyphDelay = random(owner.index, 0, 10) * 0.14;
      const acrossWeight = 0.3 + random(owner.index, 0, 11) * 0.5;
      const unevenSweep = acrossWeight * across + (1 - acrossWeight) * downward;
      const sweepDuration = 0.39 + random(owner.index, 0, 12) * 0.2;
      const coarseNoise = (
        random(
          Math.floor((centreX - owner.x) / 8),
          Math.floor((centreY - row.y + FONT_SIZE / 2) / 8),
          owner.index + 13,
        ) - 0.5
      ) * 0.11;
      const fineNoise = (random(sx, sy, 14) - 0.5) * 0.03;
      const variedTrigger = glyphDelay + sweepDuration * unevenSweep + coarseNoise + fineNoise;
      const trigger = clamp(
        (order === "simultaneous"
          ? variedTrigger > 0.62
            ? 0.62 + (variedTrigger - 0.62) * 0.25
            : variedTrigger
          : 0.62 * (owner.index / Math.max(placed.length - 1, 1)) +
            0.08 * localSweep) + jitter,
      );
      const coverage = alphaSum / (sw * sh * 255);
      fragments.push({
        sx,
        sy,
        sw,
        sh,
        x,
        y,
        trigger,
        vx: (random(sx, sy, 2) - 0.3) * 110,
        vy: (random(sx, sy, 3) - 0.65) * 80,
        spread: (random(sx, sy, 4) - 0.5) * 28,
        opacity: Math.max(0.35, Math.min(1, coverage * 1.8)),
        shade: Math.round(145 + random(sx, sy, 5) * 75),
      });
    }
  }

  const source = { canvas, fragments, ratio };
  cached = { key, source };
  return source;
}

export function drawTitleDust(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  order: DustOrder = "simultaneous",
) {
  const { canvas, fragments, ratio } = prepareTitleDust(ctx, width, height, order);
  for (const fragment of fragments) {
    if (progress < fragment.trigger) {
      ctx.drawImage(
        canvas,
        fragment.sx,
        fragment.sy,
        fragment.sw,
        fragment.sh,
        fragment.x,
        fragment.y,
        fragment.sw / ratio,
        fragment.sh / ratio,
      );
      continue;
    }

    const age = clamp((progress - fragment.trigger) / 0.28);
    if (age >= 1) continue;
    const fade = Math.pow(1 - age, 1.5) * fragment.opacity;
    const x = fragment.x + fragment.vx * age;
    const y = fragment.y + fragment.vy * age - 12 * age * age;
    ctx.fillStyle = `rgba(${fragment.shade}, ${fragment.shade}, ${fragment.shade}, ${fade})`;
    ctx.fillRect(x, y, 1.5, 1.5);
    ctx.fillStyle = `rgba(130, 130, 130, ${fade * 0.55})`;
    ctx.fillRect(x + fragment.spread * age, y - fragment.spread * age * 0.4, 1, 1);
  }
}
