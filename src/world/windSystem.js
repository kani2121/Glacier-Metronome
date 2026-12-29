import { COLORS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { clamp, randomRange } from '../utils/math.js';

export const WIND_STATES = Object.freeze({
  CALM: 'calm',
  WARNING: 'warning',
  GUST: 'gust',
});

const DEFAULT_CONFIG = Object.freeze({
  intervalMin: 4.5,
  intervalMax: 7.5,
  warningDuration: 1.6,
  gustDuration: 2.2,
  strengthMin: 95,
  strengthMax: 165,
});

export class WindSystem {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.state = WIND_STATES.CALM;
    this.direction = 1; // -1 left, +1 right
    this.strength = 0; // px/s force during active gust
    this.timer = 0;
    this.phaseDuration = this.pickCalmDuration();
    this.streaks = Array.from({ length: 18 }, () => this.createStreak(true));
  }

  pickCalmDuration() {
    return randomRange(this.config.intervalMin, this.config.intervalMax);
  }

  createStreak(randomX = false) {
    return {
      x: randomX ? randomRange(0, VIRTUAL_WIDTH) : this.direction > 0 ? -120 : VIRTUAL_WIDTH + 120,
      y: randomRange(80, VIRTUAL_HEIGHT - 120),
      length: randomRange(70, 170),
      speedFactor: randomRange(0.85, 1.35),
      alpha: randomRange(0.18, 0.45),
    };
  }

  reset(configOverrides = {}) {
    if (Object.keys(configOverrides).length > 0) {
      this.config = { ...DEFAULT_CONFIG, ...configOverrides };
    }
    this.state = WIND_STATES.CALM;
    this.direction = 1;
    this.strength = 0;
    this.timer = 0;
    this.phaseDuration = this.pickCalmDuration();
  }

  getForce() {
    if (this.state !== WIND_STATES.GUST) return 0;
    // Smooth ramp-in and ramp-out envelope so gusts feel natural
    const progress = clamp(this.timer / Math.max(0.01, this.phaseDuration), 0, 1);
    const envelope = Math.sin(progress * Math.PI);
    return this.direction * this.strength * envelope;
  }

  update(dt) {
    this.timer += dt;

    if (this.state === WIND_STATES.CALM) {
      if (this.timer >= this.phaseDuration) {
        this.state = WIND_STATES.WARNING;
        this.timer = 0;
        this.phaseDuration = this.config.warningDuration;
        this.direction = Math.random() < 0.5 ? -1 : 1;
        this.strength = randomRange(this.config.strengthMin, this.config.strengthMax);
      }
    } else if (this.state === WIND_STATES.WARNING) {
      if (this.timer >= this.phaseDuration) {
        this.state = WIND_STATES.GUST;
        this.timer = 0;
        this.phaseDuration = this.config.gustDuration;
      }
    } else if (this.state === WIND_STATES.GUST) {
      if (this.timer >= this.phaseDuration) {
        this.state = WIND_STATES.CALM;
        this.timer = 0;
        this.phaseDuration = this.pickCalmDuration();
      }
    }

    // Animate wind streaks when gusting
    if (this.state === WIND_STATES.GUST) {
      const speed = 580 + this.strength * 2.4;
      for (const s of this.streaks) {
        s.x += this.direction * speed * s.speedFactor * dt;
        if (this.direction > 0 && s.x > VIRTUAL_WIDTH + 160) {
          Object.assign(s, this.createStreak(false));
        } else if (this.direction < 0 && s.x < -160) {
          Object.assign(s, this.createStreak(false));
        }
      }
    }
  }

  render(ctx) {
    if (this.state === WIND_STATES.CALM) return;

    const arrow = this.direction > 0 ? '→' : '←';
    const cx = VIRTUAL_WIDTH * 0.5;

    ctx.save();

    if (this.state === WIND_STATES.WARNING) {
      const remaining = clamp(1 - this.timer / Math.max(0.01, this.phaseDuration), 0, 1);
      const pulse = 0.65 + 0.35 * Math.sin(this.timer * 14);
      const barWidth = 180;

      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(7, 20, 38, 0.72)';
      ctx.strokeStyle = COLORS.danger;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - 110, 74, 220, 38, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.danger;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        this.direction > 0 ? `WIND GUST ${arrow}` : `${arrow} WIND GUST`,
        cx,
        89
      );

      // Countdown bar
      ctx.fillStyle = 'rgba(255, 107, 139, 0.25)';
      ctx.fillRect(cx - barWidth * 0.5, 102, barWidth, 4);
      ctx.fillStyle = COLORS.danger;
      ctx.fillRect(cx - barWidth * 0.5, 102, barWidth * remaining, 4);
    } else if (this.state === WIND_STATES.GUST) {
      // Sweeping wind streaks across the alpine world
      ctx.strokeStyle = COLORS.iceBright;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const s of this.streaks) {
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + this.direction * s.length, s.y + 4);
        ctx.stroke();
      }

      // Active wind indicator badge
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = 'rgba(7, 20, 38, 0.72)';
      ctx.strokeStyle = COLORS.iceAccent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - 95, 74, 190, 30, 999);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.iceAccent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `GUST ACTIVE ${arrow} ${Math.round(this.strength)}`,
        cx,
        89
      );
    }

    ctx.restore();
  }
}
