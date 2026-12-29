export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start, end, t) {
  return start + (end - start) * t;
}

export function inverseLerp(start, end, value) {
  if (end === start) return 0;
  return clamp((value - start) / (end - start), 0, 1);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
