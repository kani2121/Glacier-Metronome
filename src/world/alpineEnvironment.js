import { COLORS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { randomRange } from '../utils/math.js';

const FAR_MOUNTAINS = [
  { x: -40, w: 320, h: 250, peakOffset: 0.48 },
  { x: 180, w: 380, h: 310, peakOffset: 0.52 },
  { x: 460, w: 360, h: 280, peakOffset: 0.44 },
  { x: 740, w: 420, h: 335, peakOffset: 0.54 },
  { x: 1020, w: 340, h: 265, peakOffset: 0.47 },
];

const MID_MOUNTAINS = [
  { x: -60, w: 280, h: 195, peakOffset: 0.45 },
  { x: 140, w: 320, h: 230, peakOffset: 0.55 },
  { x: 410, w: 290, h: 205, peakOffset: 0.42 },
  { x: 660, w: 340, h: 245, peakOffset: 0.5 },
  { x: 940, w: 390, h: 220, peakOffset: 0.58 },
];

const DEFAULT_PLATFORMS = [
  { x: 0, y: 545, width: 250, height: 175, hasSnowCap: true },
  { x: 345, y: 525, width: 215, height: 195, hasSnowCap: true },
  { x: 655, y: 505, width: 225, height: 215, hasSnowCap: true },
  { x: 975, y: 535, width: 305, height: 185, hasSnowCap: true },
];

export class AlpineEnvironment {
  constructor(snowCount = 72) {
    this.time = 0;
    this.cameraOffset = 0;
    this.platforms = DEFAULT_PLATFORMS.map((p) => ({ ...p }));
    this.crevasses = this.computeCrevasses(this.platforms);
    this.snowflakes = Array.from({ length: snowCount }, () => this.createSnowflake(true));
  }

  createSnowflake(randomY = false) {
    const depth = randomRange(0.35, 1);
    return {
      x: randomRange(0, VIRTUAL_WIDTH),
      y: randomY ? randomRange(0, VIRTUAL_HEIGHT) : randomRange(-40, -5),
      radius: 1.2 + depth * 2.4,
      speedY: 22 + depth * 52,
      driftAmp: 12 + depth * 22,
      driftFreq: randomRange(0.6, 1.5),
      phase: randomRange(0, Math.PI * 2),
      alpha: 0.25 + depth * 0.55,
    };
  }

  computeCrevasses(platforms) {
    const gaps = [];
    for (let i = 0; i < platforms.length - 1; i += 1) {
      const current = platforms[i];
      const next = platforms[i + 1];
      const startX = current.x + current.width;
      const width = next.x - startX;
      if (width > 0) {
        gaps.push({
          x: startX,
          y: Math.min(current.y, next.y) + 8,
          width,
          height: VIRTUAL_HEIGHT - Math.min(current.y, next.y),
        });
      }
    }
    return gaps;
  }

  getPlatforms() {
    return this.platforms;
  }

  getCrevasses() {
    return this.crevasses;
  }

  setPlatforms(platforms) {
    this.platforms = platforms.map((p) => ({ ...p }));
    this.crevasses = this.computeCrevasses(this.platforms);
  }

  update(dt, scrollSpeed = 0) {
    this.time += dt;
    this.cameraOffset += scrollSpeed * dt;

    for (const flake of this.snowflakes) {
      flake.y += flake.speedY * dt;
      flake.x += Math.sin(this.time * flake.driftFreq + flake.phase) * flake.driftAmp * dt;

      if (flake.x < -10) flake.x = VIRTUAL_WIDTH + 10;
      if (flake.x > VIRTUAL_WIDTH + 10) flake.x = -10;
      if (flake.y > VIRTUAL_HEIGHT + 12) {
        Object.assign(flake, this.createSnowflake(false));
      }
    }
  }

  /**
   * Renders a full-bleed sky across the entire physical viewport
   * so ultra-wide and tall screens never show harsh black bars.
   */
  renderSkyBackdrop(ctx, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#040f1e');
    sky.addColorStop(0.45, '#0b2342');
    sky.addColorStop(0.78, '#17426a');
    sky.addColorStop(1, '#091b31');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const auroraShift = Math.sin(this.time * 0.3) * width * 0.06;
    const aurora = ctx.createRadialGradient(
      width * 0.5 + auroraShift,
      height * 0.18,
      20,
      width * 0.5,
      height * 0.24,
      Math.max(width, height) * 0.55
    );
    aurora.addColorStop(0, 'rgba(108, 229, 255, 0.2)');
    aurora.addColorStop(0.5, 'rgba(94, 242, 192, 0.07)');
    aurora.addColorStop(1, 'rgba(108, 229, 255, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, width, height);
  }

  renderWorld(ctx, beatState = null) {
    this.renderStars(ctx);
    this.renderMountainLayer(ctx, FAR_MOUNTAINS, 540, '#102d4d', '#1c466f', 0.12, '#cceeff');
    this.renderMountainLayer(ctx, MID_MOUNTAINS, 585, '#163a5f', '#275982', 0.25, '#e6f7ff');
    this.renderCrevasseMist(ctx);
    this.renderIcePlatforms(ctx, beatState);
    this.renderSnowfall(ctx);
  }

  renderStars(ctx) {
    ctx.save();
    ctx.fillStyle = COLORS.iceBright;
    for (let i = 0; i < 24; i += 1) {
      const sx = ((i * 197 + 43) % VIRTUAL_WIDTH);
      const sy = ((i * 89 + 29) % 210);
      const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.time * 1.4 + i * 1.7));
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderMountainLayer(ctx, peaks, baseY, shadowColor, litColor, parallax, snowColor) {
    const shift = -(this.cameraOffset * parallax) % 240;

    for (const m of peaks) {
      const leftX = m.x + shift;
      const rightX = leftX + m.w;
      const peakX = leftX + m.w * m.peakOffset;
      const peakY = baseY - m.h;

      // Shaded left face
      ctx.beginPath();
      ctx.moveTo(leftX, baseY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(peakX, baseY);
      ctx.closePath();
      ctx.fillStyle = shadowColor;
      ctx.fill();

      // Sunlit right face
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(rightX, baseY);
      ctx.lineTo(peakX, baseY);
      ctx.closePath();
      ctx.fillStyle = litColor;
      ctx.fill();

      // Snow cap
      const capHeight = m.h * 0.32;
      const capY = peakY + capHeight;
      const capLeftX = peakX + (leftX - peakX) * 0.32;
      const capRightX = peakX + (rightX - peakX) * 0.32;

      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(capRightX, capY);
      ctx.lineTo(peakX + m.w * 0.06, capY + 10);
      ctx.lineTo(peakX, capY - 2);
      ctx.lineTo(peakX - m.w * 0.05, capY + 12);
      ctx.lineTo(capLeftX, capY);
      ctx.closePath();
      ctx.fillStyle = snowColor;
      ctx.globalAlpha = 0.82;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  renderCrevasseMist(ctx) {
    for (const gap of this.crevasses) {
      // Deep chasm shadow behind gap
      const chasmGrad = ctx.createLinearGradient(0, gap.y, 0, VIRTUAL_HEIGHT);
      chasmGrad.addColorStop(0, 'rgba(3, 12, 26, 0.92)');
      chasmGrad.addColorStop(0.55, 'rgba(4, 24, 48, 0.96)');
      chasmGrad.addColorStop(1, 'rgba(20, 92, 138, 0.65)');
      ctx.fillStyle = chasmGrad;
      ctx.fillRect(gap.x, gap.y, gap.width, gap.height);

      // Rising glacial mist pulse
      const mistPulse = 0.16 + 0.08 * Math.sin(this.time * 1.8 + gap.x * 0.02);
      const mistGrad = ctx.createLinearGradient(0, VIRTUAL_HEIGHT - 95, 0, VIRTUAL_HEIGHT);
      mistGrad.addColorStop(0, 'rgba(108, 229, 255, 0)');
      mistGrad.addColorStop(1, `rgba(108, 229, 255, ${mistPulse.toFixed(3)})`);
      ctx.fillStyle = mistGrad;
      ctx.fillRect(gap.x, VIRTUAL_HEIGHT - 95, gap.width, 95);
    }
  }

  renderIcePlatforms(ctx, beatState = null) {
    const activeBeatIndex = beatState ? beatState.beatIndex % this.platforms.length : -1;
    const beatPulse = beatState ? beatState.pulse : 0;

    for (let idx = 0; idx < this.platforms.length; idx += 1) {
      const platform = this.platforms[idx];
      const { x, y, width, height } = platform;
      const isCadenceActive = idx === activeBeatIndex;
      const cadenceGlow = isCadenceActive ? beatPulse : 0;

      // Main ice body
      const bodyGrad = ctx.createLinearGradient(0, y, 0, y + height);
      bodyGrad.addColorStop(0, '#5cc8ee');
      bodyGrad.addColorStop(0.18, '#2684b5');
      bodyGrad.addColorStop(0.6, '#124a73');
      bodyGrad.addColorStop(1, '#08223a');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y, width, height);

      // Diagonal crystalline highlights
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, width, height);
      ctx.clip();
      ctx.fillStyle = 'rgba(224, 247, 255, 0.12)';
      for (let i = -height; i < width; i += 64) {
        ctx.beginPath();
        ctx.moveTo(x + i, y);
        ctx.lineTo(x + i + 26, y);
        ctx.lineTo(x + i - 34, y + height);
        ctx.lineTo(x + i - 60, y + height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Side cliff edges framing crevasses
      ctx.strokeStyle = 'rgba(190, 242, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + height);
      ctx.moveTo(x + width, y);
      ctx.lineTo(x + width, y + height);
      ctx.stroke();

      // Top snow cap & overhang lip
      if (platform.hasSnowCap) {
        ctx.fillStyle = isCadenceActive ? '#f4fcff' : '#e8f9ff';
        ctx.beginPath();
        ctx.roundRect(x - 2, y - 6, width + 4, 18, 6);
        ctx.fill();

        // Cadence beat shimmer along active platform edge
        if (cadenceGlow > 0.05) {
          ctx.save();
          ctx.strokeStyle = COLORS.iceAccent;
          ctx.globalAlpha = cadenceGlow * 0.85;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(x - 2, y - 6, width + 4, 18, 6);
          ctx.stroke();
          ctx.restore();
        }

        // Subtle shadow beneath snow cap
        ctx.fillStyle = 'rgba(14, 72, 110, 0.35)';
        ctx.fillRect(x, y + 10, width, 6);

        // Small icicle teeth along platform lip
        ctx.fillStyle = 'rgba(186, 240, 255, 0.72)';
        for (let ix = x + 16; ix < x + width - 16; ix += 34) {
          const drop = 10 + ((ix * 7) % 14);
          ctx.beginPath();
          ctx.moveTo(ix - 5, y + 10);
          ctx.lineTo(ix + 5, y + 10);
          ctx.lineTo(ix, y + 10 + drop);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  renderSnowfall(ctx) {
    ctx.save();
    ctx.fillStyle = '#e8f9ff';
    for (const flake of this.snowflakes) {
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
