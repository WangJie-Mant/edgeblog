type Side = "left" | "right";

const METEOR_TRAVEL_SECONDS = 22;
const METEOR_CYCLE_SECONDS = 34;
const MAX_START_DELAY_SECONDS = 7;
const METEOR_PATH_FRACTION = 0.75;

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function startDelay(cycle: number, side: Side) {
  if (cycle === 0) return 0;
  const seed = Math.sin(cycle * 12.9898 + (side === "left" ? 2 : 5) * 78.233) * 43758.5453;
  return (seed - Math.floor(seed)) * MAX_START_DELAY_SECONDS;
}

function pathOutline(ctx: CanvasRenderingContext2D, seed: number) {
  const steps = 72;
  ctx.beginPath();
  for (let index = 0; index <= steps; index++) {
    const angle = (index / steps) * Math.PI * 2;
    const ripple = 1 +
      0.046 * Math.sin(angle * 5 + seed * 1.9) +
      0.028 * Math.sin(angle * 9 - seed * 2.3) +
      0.012 * Math.sin(angle * 17 + seed * 3.7);
    const x = Math.cos(angle) * ripple;
    const y = Math.sin(angle) * ripple * 0.94;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRelief(ctx: CanvasRenderingContext2D, seed: number) {
  ctx.beginPath();
  ctx.moveTo(-0.62, -0.45);
  ctx.bezierCurveTo(-0.47, -0.51, -0.43, -0.35, -0.25, -0.43);
  ctx.moveTo(-0.06, -0.71);
  ctx.bezierCurveTo(-0.13, -0.52, 0.1, -0.48, 0.07, -0.31);
  ctx.moveTo(-0.68, -0.03);
  ctx.bezierCurveTo(-0.51, -0.1, -0.5, 0.08, -0.48, 0.28);
  ctx.moveTo(-0.28, 0.25);
  ctx.bezierCurveTo(-0.1, 0.06, 0.04, 0.31, 0.22, 0.12);
  ctx.moveTo(0.48, -0.47);
  ctx.bezierCurveTo(0.39, -0.29, 0.66, -0.28, 0.62, -0.05);
  ctx.moveTo(0.53, 0.26);
  ctx.bezierCurveTo(0.4, 0.33, 0.51, 0.45, 0.36, 0.51);
  ctx.moveTo(-0.32, 0.59);
  ctx.bezierCurveTo(-0.2, 0.48, -0.04, 0.67, 0.09, 0.58);
  ctx.stroke();

  // Two uneven craters read as depressions without filling the stone.
  for (const crater of [
    { x: -0.15, y: -0.16, rx: 0.105, ry: 0.14 },
    { x: 0.28, y: 0.39, rx: 0.13, ry: 0.1 },
  ]) {
    ctx.beginPath();
    const count = 28;
    for (let index = 0; index <= count; index++) {
      const angle = (index / count) * Math.PI * 2;
      const uneven = 1 + 0.12 * Math.sin(angle * 3 + seed);
      const x = crater.x + Math.cos(angle) * crater.rx * uneven;
      const y = crater.y + Math.sin(angle) * crater.ry * uneven;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
}

function drawOutlineMeteor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  opacity: number,
  seed: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(radius, radius);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(0.8, Math.min(3, radius * 0.018)) / radius;
  ctx.strokeStyle = `rgba(222, 229, 237, ${opacity})`;
  pathOutline(ctx, seed);
  ctx.stroke();
  ctx.clip();
  ctx.lineWidth = Math.max(0.65, Math.min(2.2, radius * 0.014)) / radius;
  ctx.strokeStyle = `rgba(190, 202, 216, ${opacity * 0.78})`;
  drawRelief(ctx, seed);
  ctx.restore();
}

function drawOne(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
  side: Side,
) {
  const isLeft = side === "left";
  const localSeconds = seconds + (isLeft ? 0 : 9);
  const cycle = Math.floor(localSeconds / METEOR_CYCLE_SECONDS);
  const cycleSeconds = localSeconds - cycle * METEOR_CYCLE_SECONDS;
  const delay = startDelay(cycle, side);
  if (cycleSeconds < delay || cycleSeconds >= delay + METEOR_TRAVEL_SECONDS) return;
  const travel = (cycleSeconds - delay) / METEOR_TRAVEL_SECONDS;
  const depth = 1 - travel * METEOR_PATH_FRACTION;
  const radius = 7 + Math.min(width, height) * 0.34 * depth ** 1.5;
  const farX = width * (isLeft ? 0.42 : 0.58);
  const nearX = isLeft ? -radius * 0.15 : width + radius * 0.15;
  const x = farX + (nearX - farX) * depth ** 0.85;
  const farY = height * 0.25;
  const nearY = height + radius * 0.35;
  const y = farY + (nearY - farY) * depth ** 1.4;
  const edgeFade = Math.min(1, (1 - depth) * 12);
  const endFade = clamp((1 - travel) / 0.14);
  const opacity = clamp((0.28 + depth * 0.62) * edgeFade * endFade);
  drawOutlineMeteor(
    ctx,
    x,
    y,
    radius,
    (isLeft ? -0.15 : 0.19) + seconds * (isLeft ? -0.018 : 0.022),
    opacity,
    isLeft ? 2 : 5,
  );
}

export function drawMeteorField(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
) {
  const vanishX = width * 0.5;
  const vanishY = height * 0.25;
  const glow = ctx.createRadialGradient(vanishX, vanishY, 0, vanishX, vanishY, width * 0.72);
  glow.addColorStop(0, "rgba(75, 85, 99, 0.07)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  drawOne(ctx, width, height, seconds, "left");
  drawOne(ctx, width, height, seconds, "right");
}
