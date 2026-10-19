/** 首页开场时序。毫秒值可直接修改；progress 值是 weave 阶段的 0–1 比例。 */
export const ANIMATION_TIMING = {
  weaveMs: 2500, // 线条交织与主题文字显现
  titleRevealStartProgress: 0.46,
  titleRevealStaggerProgress: 0.3,
  titleCharacterFadeProgress: 0.18,
  titleHoldMs: 1400, // 主题文字完整显示后的停留
  titleDustMs: 1700, // 主题文字崩解
  titleToN4GapMs: 700, // 主题文字完全消失到中央 N4 淡入之间的空档
  n4AppearMs: 650, // 中央 N4 淡入
  n4HoldMs: 1250, // 中央 N4 停留
  n4BreakMs: 1450, // N4 崩解并重组到左上角
  meteorFadeMs: 800, // 主页陨石淡入
} as const;

export const TITLE_FULLY_VISIBLE_PROGRESS =
  ANIMATION_TIMING.titleRevealStartProgress +
  ANIMATION_TIMING.titleRevealStaggerProgress +
  ANIMATION_TIMING.titleCharacterFadeProgress;

export const N4_DURATION =
  ANIMATION_TIMING.n4AppearMs +
  ANIMATION_TIMING.n4HoldMs +
  ANIMATION_TIMING.n4BreakMs;
