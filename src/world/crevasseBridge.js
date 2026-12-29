import { COLORS } from '../config.js';
import { clamp } from '../utils/math.js';
import { drawCrystalDiamond, drawGlowCircle, drawRing } from '../utils/draw.js';

const ALIGNMENT_THRESHOLD = 0.22; // normalized distance from center (0..1)
const RAIL_MARGIN = 12;

export class CrevasseBridge {
  constructor(crevasse, leftPlatform, rightPlatform, index = 0) {
    this.x = crevasse.x;
    this.width = crevasse.width;
    this.y = Math.min(leftPlatform.y, rightPlatform.y) + 2;
    this.height = 18;
    this.railY = this.y + 34;
    this.phaseOffset = index * 0.65;

    // Movement limits along the bridge rail: [-1, +1]
    this.minNormalized = -1;
    this.maxNormalized = 1;

    // Current pendulum state
    this.weightNormalized = 0;
    this.weightX = this.x + this.width * 0.5;
    this.aligned = true;

    // Interactive sliding control & visual feedback state
    this.manualOffset = 0;
    this.isDragging = false;
    this.limitFlash = 0;
    this.limitSide = 0; // -1 left limit, +1 right limit
    this.alignPulse = 0;
    this.crossingFlash = 0;
    this.crossingAwarded = false;
    this.lastCrossingStatus = 'none';
  }

  isSafeToCross() {
    return this.aligned;
  }

  isPlayerOverBridge(player) {
    const playerLeft = player.x + 4;
    const playerRight = player.x + player.width - 4;
    return playerRight > this.x && playerLeft < this.x + this.width;
  }

  getCrossingStatus(player) {
    if (!this.isPlayerOverBridge(player)) return 'none';
    return this.isSafeToCross() ? 'safe' : 'unsafe';
  }

  evaluateCrossing(player) {
    const status = this.getCrossingStatus(player);
    let awarded = false;

    if (status === 'safe' && player.grounded && !this.crossingAwarded) {
      this.crossingAwarded = true;
      this.crossingFlash = 1;
      awarded = true;
    } else if (status === 'unsafe') {
      this.crossingFlash = Math.max(this.crossingFlash, 0.75);
    }

    this.lastCrossingStatus = status;
    return { status, awarded };
  }

  getRailBounds() {
    return {
      minX: this.x + RAIL_MARGIN,
      maxX: this.x + this.width - RAIL_MARGIN,
      y: this.railY,
    };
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

  hitTestWeight(worldX, worldY, hitRadius = 28) {
    const wy = this.railY + 14;
    return Math.hypot(worldX - this.weightX, worldY - wy) <= hitRadius;
  }

  setWeightFromWorldX(worldX) {
    const { minX, maxX } = this.getRailBounds();
    const clampedX = clamp(worldX, minX, maxX);
    const ratio = (clampedX - minX) / Math.max(1, maxX - minX); // 0..1
    const normalized = ratio * 2 - 1; // -1..+1

    if (worldX <= minX) {
      this.triggerLimitFeedback(-1);
    } else if (worldX >= maxX) {
      this.triggerLimitFeedback(1);
    }

    this.weightNormalized = clamp(normalized, this.minNormalized, this.maxNormalized);
    this.weightX = clampedX;
    this.aligned = Math.abs(this.weightNormalized) <= ALIGNMENT_THRESHOLD;
  }

  nudge(delta) {
    const next = this.manualOffset + delta;
    if (next <= this.minNormalized) {
      this.manualOffset = this.minNormalized;
      this.triggerLimitFeedback(-1);
    } else if (next >= this.maxNormalized) {
      this.manualOffset = this.maxNormalized;
      this.triggerLimitFeedback(1);
    } else {
      this.manualOffset = next;
    }
  }

  triggerLimitFeedback(side) {
    this.limitSide = side;
    this.limitFlash = 1;
  }

  update(dt, time, bpm) {
    const wasAligned = this.aligned;

    if (!this.isDragging) {
      const angularSpeed = Math.PI * (bpm / 60);
      const oscillation = Math.sin(time * angularSpeed + this.phaseOffset) * 0.78;
      const raw = oscillation + this.manualOffset;

      if (raw <= this.minNormalized) {
        this.weightNormalized = this.minNormalized;
      } else if (raw >= this.maxNormalized) {
        this.weightNormalized = this.maxNormalized;
      } else {
        this.weightNormalized = raw;
      }

      const { minX, maxX } = this.getRailBounds();
      const centerX = (minX + maxX) * 0.5;
      const halfSpan = (maxX - minX) * 0.5;
      this.weightX = centerX + this.weightNormalized * halfSpan;
      this.aligned = Math.abs(this.weightNormalized) <= ALIGNMENT_THRESHOLD;
    }

    if (this.aligned && !wasAligned) {
      this.alignPulse = 1;
    }

    this.limitFlash = Math.max(0, this.limitFlash - dt * 3.2);
    this.alignPulse = Math.max(0, this.alignPulse - dt * 2.6);
    this.crossingFlash = Math.max(0, this.crossingFlash - dt * 2.4);
  }

  render(ctx) {
    const { minX, maxX, y: railY } = this.getRailBounds();
    const centerX = this.x + this.width * 0.5;
    const bridgeColor = this.aligned ? COLORS.good : this.isDragging ? COLORS.iceBright : COLORS.iceAccent;

    ctx.save();

    // Guide rail across crevasse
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
    ctx.fillStyle = this.aligned ? 'rgba(94, 242, 192, 0.5)' : 'rgba(224, 247, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(centerX - zoneWidth * 0.5, this.y - 6, zoneWidth, 5, 3);
    ctx.fill();

    // Subtle bridge safety status label
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = this.aligned
      ? COLORS.good
      : this.lastCrossingStatus === 'unsafe'
        ? COLORS.danger
        : 'rgba(186, 240, 255, 0.72)';
    ctx.fillText(this.aligned ? 'SAFE' : 'UNALIGNED', centerX, this.y - 10);

    // Safe / unsafe crossing flash glow
    if (this.crossingFlash > 0) {
      ctx.save();
      ctx.strokeStyle = this.aligned ? COLORS.good : COLORS.danger;
      ctx.globalAlpha = this.crossingFlash * 0.85;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4, 8);
      ctx.stroke();
      ctx.restore();
    }

    // Sliding pendulum weight track
    ctx.strokeStyle = this.isDragging ? 'rgba(224, 247, 255, 0.65)' : 'rgba(186, 240, 255, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(minX, railY);
    ctx.lineTo(maxX, railY);
    ctx.stroke();

    // Left & right movement limit end-stop bumpers
    const leftStopColor = this.limitSide === -1 && this.limitFlash > 0 ? COLORS.danger : 'rgba(186, 240, 255, 0.55)';
    const rightStopColor = this.limitSide === 1 && this.limitFlash > 0 ? COLORS.danger : 'rgba(186, 240, 255, 0.55)';

    ctx.fillStyle = leftStopColor;
    ctx.fillRect(minX - 4, railY - 7, 4, 14);
    ctx.fillStyle = rightStopColor;
    ctx.fillRect(maxX, railY - 7, 4, 14);

    // Alignment pulse feedback ring
    if (this.alignPulse > 0) {
      drawRing(
        ctx,
        centerX,
        railY,
        8 + (1 - this.alignPulse) * 20,
        2,
        COLORS.good,
        this.alignPulse * 0.85
      );
    }

    // Vertical stem connecting bridge deck to sliding pendulum weight
    ctx.strokeStyle = bridgeColor;
    ctx.lineWidth = this.isDragging ? 3 : 2;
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
      this.isDragging ? 13 : 10,
      this.aligned ? COLORS.good : this.isDragging ? COLORS.iceBright : COLORS.iceAccent,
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
