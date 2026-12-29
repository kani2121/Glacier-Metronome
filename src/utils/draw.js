import { COLORS } from '../config.js';

export function drawGlacierBackground(ctx, width, height, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, COLORS.skyTop);
  gradient.addColorStop(0.55, COLORS.skyMid);
  gradient.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle drifting aurora band
  const waveOffset = Math.sin(time * 0.35) * 40;
  const aurora = ctx.createRadialGradient(
    width * 0.5 + waveOffset,
    height * 0.22,
    40,
    width * 0.5,
    height * 0.28,
    width * 0.55
  );
  aurora.addColorStop(0, 'rgba(108, 229, 255, 0.16)');
  aurora.addColorStop(1, 'rgba(108, 229, 255, 0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, width, height);

  // Distant glacier ridge silhouette
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.78);
  ctx.lineTo(width * 0.16, height * 0.66);
  ctx.lineTo(width * 0.31, height * 0.74);
  ctx.lineTo(width * 0.48, height * 0.62);
  ctx.lineTo(width * 0.64, height * 0.72);
  ctx.lineTo(width * 0.82, height * 0.64);
  ctx.lineTo(width, height * 0.76);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = COLORS.glacierFill;
  ctx.fill();
  ctx.strokeStyle = COLORS.glacierEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawGlowCircle(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(12, radius * 0.6);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRing(ctx, x, y, radius, lineWidth, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCrystalDiamond(ctx, x, y, size, fillColor, strokeColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.68, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.68, 0);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCenteredText(ctx, text, x, y, font, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}
