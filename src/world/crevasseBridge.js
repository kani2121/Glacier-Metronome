import { COLORS } from '../config.js';
import { drawCrystalDiamond, drawGlowCircle } from '../utils/draw.js';

const ALIGNMENT_THRESHOLD = 0.22; // normalized distance from center (0..1)

export class CrevasseBridge {
  constructor(crevasse, leftPlatform, rightPlatform, index = 0) {
    this.x = crevasse.x;
    this.width = crevasse.width;
    this.y = Math.min(leftPlatform.y, rightPlatform.y) + 2;
    this.height = 18;
    this.phaseOffset = index * 0.65;

    // Normalized position along bridge: -1 (left) to +1 (right)
    this.weightNormalized = 0;
    this.weightX = this.x + this.width * 0.5;
    this.aligned = true;
  }

  getPlatformRect() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      isBridge: true,
    };
  }

  update(time, bpm) {
    const angularSpeed = Math.PI * (bpm / 60);
    this.weightNormalized = Math.sin(time * angularSpeed + this.phaseOffset);
    this.weightX = this.x + this.width * 0.5 + this.weightNormalized * (this.width * 0.42);
    this.aligned = Math.abs(this.weightNormalized) <= ALIGNMENT_THRESHOLD;
  }

  render(ctx) {
    const centerX = this.x + this.width * 0.5;
    const bridgeColor = this.aligned ? COLORS.good : COLORS.iceAccent;

    // Guide rail across crevasse
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 240, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 8);
    ctx.lineTo(this.x + this.width, this.y + 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bridge deck (solid & glowing when aligned, ghosted outline when unaligned)
    if (this.aligned) {
      ctx.fillStyle = 'rgba(94, 242, 192, 0.34)';
      ctx.strokeStyle = COLORS.good;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(108, 229, 255, 0.1)';
      ctx.strokeStyle = 'rgba(108, 229, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Center alignment target zone indicator
    const zoneWidth = this.width * ALIGNMENT_THRESHOLD * 0.85;
    ctx.fillStyle = this.aligned ? 'rgba(94, 242, 192, 0.45)' : 'rgba(224, 247, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(centerX - zoneWidth * 0.5, this.y - 6, zoneWidth, 5, 3);
    ctx.fill();

    // Sliding pendulum weight track underneath the bridge
    const railY = this.y + 34;
    ctx.strokeStyle = 'rgba(186, 240, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x + 8, railY);
    ctx.lineTo(this.x + this.width - 8, railY);
    ctx.stroke();

    // Vertical stem connecting bridge deck to sliding pendulum weight
    ctx.strokeStyle = bridgeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.weightX, this.y + this.height);
    ctx.lineTo(this.weightX, railY + 12);
    ctx.stroke();

    // Alignment beacon dot at center of rail
    drawGlowCircle(
      ctx,
      centerX,
      railY,
      this.aligned ? 6 : 3.5,
      this.aligned ? COLORS.good : COLORS.frostMuted,
      this.aligned ? 0.95 : 0.45
    );

    // Sliding pendulum diamond weight
    drawCrystalDiamond(
      ctx,
      this.weightX,
      railY + 14,
      10,
      this.aligned ? COLORS.good : COLORS.iceAccent,
      COLORS.iceBright
    );

    ctx.restore();
  }
}

export function createBridgesFromEnvironment(environment) {
  const platforms = environment.getPlatforms();
  const crevasses = environment.getCrevasses();
  return crevasses.map(
    (gap, index) => new CrevasseBridge(gap, platforms[index], platforms[index + 1], index)
  );
}
