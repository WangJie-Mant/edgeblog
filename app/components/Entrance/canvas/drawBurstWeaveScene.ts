import { TITLE_FONT, placeTitle } from "./titleLayout";
import { drawTitleDust, type DustOrder } from "./titleDust";
import { composeTrackText, type WeaveTextConfig } from "./weaveText";
import { ANIMATION_TIMING } from "../animationTiming";

type Side = "left" | "top" | "right" | "bottom";
type EdgePoint = { side: Side; position: number };
type Point = { x: number; y: number };
export type TrackSpec = { from: EdgePoint; to: EdgePoint; text: string };
type ActiveTrack = {
  from: Point;
  to: Point;
  visibleFrom: number;
  visibleTo: number;
};

function buildBurstTracks(config: WeaveTextConfig): TrackSpec[] {
  const PHRASES = [0, 1, 2, 3].map((index) => composeTrackText(config, index * 2));
  return [
  // Long sweeps stay in the outer bands; the title area in the middle remains open.
  {
    from: { side: "left", position: 0.16 },
    to: { side: "right", position: 0.25 },
    text: PHRASES[0],
  },
  {
    from: { side: "top", position: 0.18 },
    to: { side: "bottom", position: 0.26 },
    text: PHRASES[1],
  },
  {
    from: { side: "right", position: 0.17 },
    to: { side: "left", position: 0.28 },
    text: PHRASES[2],
  },
  {
    from: { side: "bottom", position: 0.16 },
    to: { side: "top", position: 0.26 },
    text: PHRASES[3],
  },
  {
    from: { side: "right", position: 0.72 },
    to: { side: "left", position: 0.82 },
    text: PHRASES[1],
  },
  {
    from: { side: "bottom", position: 0.78 },
    to: { side: "top", position: 0.82 },
    text: PHRASES[0],
  },
  {
    from: { side: "left", position: 0.75 },
    to: { side: "right", position: 0.88 },
    text: PHRASES[3],
  },
  {
    from: { side: "top", position: 0.72 },
    to: { side: "bottom", position: 0.87 },
    text: PHRASES[2],
  },
  {
    from: { side: "right", position: 0.09 },
    to: { side: "left", position: 0.29 },
    text: PHRASES[3],
  },
  {
    from: { side: "bottom", position: 0.08 },
    to: { side: "top", position: 0.3 },
    text: PHRASES[2],
  },
  {
    from: { side: "left", position: 0.9 },
    to: { side: "right", position: 0.7 },
    text: PHRASES[0],
  },
  {
    from: { side: "top", position: 0.91 },
    to: { side: "bottom", position: 0.69 },
    text: PHRASES[1],
  },
  // Short diagonals add crossings in each corner without passing through the centre.
  {
    from: { side: "left", position: 0.05 },
    to: { side: "top", position: 0.42 },
    text: PHRASES[0],
  },
  {
    from: { side: "top", position: 0.58 },
    to: { side: "right", position: 0.06 },
    text: PHRASES[1],
  },
  {
    from: { side: "right", position: 0.95 },
    to: { side: "bottom", position: 0.57 },
    text: PHRASES[2],
  },
  {
    from: { side: "bottom", position: 0.43 },
    to: { side: "left", position: 0.93 },
    text: PHRASES[3],
  },
  {
    from: { side: "top", position: 0.31 },
    to: { side: "left", position: 0.31 },
    text: PHRASES[2],
  },
  {
    from: { side: "right", position: 0.31 },
    to: { side: "top", position: 0.69 },
    text: PHRASES[3],
  },
  {
    from: { side: "bottom", position: 0.67 },
    to: { side: "right", position: 0.68 },
    text: PHRASES[0],
  },
  {
    from: { side: "left", position: 0.68 },
    to: { side: "bottom", position: 0.33 },
    text: PHRASES[1],
  },
  ];
}

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function smoothstep(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function toPoint(edge: EdgePoint, width: number, height: number): Point {
  switch (edge.side) {
    case "left":
      return { x: 0, y: edge.position * height };
    case "top":
      return { x: edge.position * width, y: 0 };
    case "right":
      return { x: width, y: edge.position * height };
    case "bottom":
      return { x: edge.position * width, y: height };
  }
}

function drawTrack(
  ctx: CanvasRenderingContext2D,
  track: TrackSpec,
  index: number,
  width: number,
  height: number,
  progress: number,
  opposite: boolean,
): ActiveTrack | null {
  const rawLocal = (progress - index * (opposite ? 0.004 : 0.009)) / 0.35;
  const local = clamp(rawLocal);
  if (local <= 0 || (!opposite && local >= 1)) return null;

  const from = toPoint(track.from, width, height);
  const to = toPoint(track.to, width, height);
  const forward = from.x < to.x || (from.x === to.x && from.y < to.y);
  const origin = forward ? from : to;
  const target = forward ? to : from;
  const length = Math.hypot(target.x - origin.x, target.y - origin.y);
  if (length < 1) return null;

  const headArrival = 0.6;
  const head = clamp(local / headArrival);
  // In the opposite scene, the tail departs exactly when the head reaches the far edge.
  const tail = opposite
    ? clamp((rawLocal - headArrival) / 0.8)
    : clamp((rawLocal - 0.21) / 0.82);
  const headDistance = length * (forward ? head : 1 - head);
  const tailDistance = length * (forward ? tail : 1 - tail);
  const clipStart = Math.min(headDistance, tailDistance);
  const clipLength = Math.abs(headDistance - tailDistance);
  if (clipLength < 0.5) return null;

  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.rotate(Math.atan2(target.y - origin.y, target.x - origin.x));
  ctx.beginPath();
  ctx.rect(clipStart, -19, clipLength, 23);
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, -0.5, length, 1);
  ctx.font = "12px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  if (track.text) {
    const phraseWidth = ctx.measureText(track.text).width;
    const repeat = phraseWidth + 25;
    const offset = (local * 300 + index * 13) % repeat;
    for (let x = -offset; x < length; x += repeat) {
      ctx.fillText(track.text, x, -3);
    }
  }
  ctx.restore();

  return { from, to, visibleFrom: tail, visibleTo: head };
}

function intersection(a: ActiveTrack, b: ActiveTrack): Point | null {
  const ax = a.to.x - a.from.x;
  const ay = a.to.y - a.from.y;
  const bx = b.to.x - b.from.x;
  const by = b.to.y - b.from.y;
  const denominator = ax * by - ay * bx;
  if (Math.abs(denominator) < 0.001) return null;
  const dx = b.from.x - a.from.x;
  const dy = b.from.y - a.from.y;
  const t = (dx * by - dy * bx) / denominator;
  const u = (dx * ay - dy * ax) / denominator;
  if (
    t < a.visibleFrom ||
    t > a.visibleTo ||
    u < b.visibleFrom ||
    u > b.visibleTo
  ) {
    return null;
  }
  return { x: a.from.x + t * ax, y: a.from.y + t * ay };
}

export function drawBurstWeaveScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  textConfig: WeaveTextConfig,
  dustProgress = 0,
  dustOrder: DustOrder = "simultaneous",
) {
  drawWeaveScene(ctx, width, height, progress, buildBurstTracks(textConfig), false, dustProgress, dustOrder);
}

export function drawWeaveScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  tracks: TrackSpec[],
  opposite = false,
  dustProgress = 0,
  dustOrder: DustOrder = "simultaneous",
) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, width, height);

  if (dustProgress > 0) {
    drawTitleDust(ctx, width, height, dustProgress, dustOrder);
    return;
  }

  const active: ActiveTrack[] = [];
  tracks.forEach((track, index) => {
    const result = drawTrack(
      ctx,
      track,
      index,
      width,
      height,
      progress,
      opposite,
    );
    if (result) active.push(result);
  });

  // Small gaps at active crossings give the dense paths an interwoven rhythm.
  ctx.fillStyle = "#111";
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const point = intersection(active[i], active[j]);
      if (point) ctx.fillRect(point.x - 2.5, point.y - 2.5, 5, 5);
    }
  }

  const titleStart = opposite ? ANIMATION_TIMING.titleRevealStartProgress : 0.6;
  if (progress < titleStart) return;
  ctx.save();
  ctx.font = TITLE_FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  const placed = placeTitle(ctx, width, height);
  for (const item of placed) {
    const start =
      titleStart +
      (item.index / Math.max(placed.length - 1, 1)) *
        ANIMATION_TIMING.titleRevealStaggerProgress;
    ctx.globalAlpha = opposite
      ? smoothstep(start, start + ANIMATION_TIMING.titleCharacterFadeProgress, progress)
      : clamp((progress - 0.6) / 0.34);
    ctx.fillText(item.char, item.x, item.y);
  }
  ctx.restore();
}
