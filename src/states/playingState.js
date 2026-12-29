import { COLORS, GAME_STATES, METRONOME_DEFAULTS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { clamp, easeOutCubic } from '../utils/math.js';
import {
  drawCenteredText,
  drawCrystalDiamond,
  drawGlowCircle,
  drawRing,
} from '../utils/draw.js';

export function createPlayingState({ canvas, environment, overlay, stateManager, input }) {
  let time = 0;
  let score = 0;
  let streak = 0;
  let lives = METRONOME_DEFAULTS.maxLives;
  let bpm = METRONOME_DEFAULTS.bpm;
  let beatInterval = 60 / bpm;
  let beatTimer = 0;
  let lastBeatIndex = -1;
  let pulseFlash = 0;
  let feedbackText = 'Tap / Space on the beat';
  let feedbackColor = COLORS.frostMuted;
  let feedbackAlpha = 0.85;
  let unsubscribeInput = null;
  let hudScoreEl = null;
  let hudStreakEl = null;
  let hudLivesEl = null;

  function renderHud() {
    overlay.innerHTML = `
      <div class="hud-bar" aria-label="Game HUD">
        <div class="hud-group">
          <div class="hud-pill">Score: <span id="hud-score">${score}</span></div>
          <div class="hud-pill">Streak: <span id="hud-streak">${streak}</span></div>
          <div class="hud-pill">Lives: <span id="hud-lives">${lives}</span></div>
        </div>
        <div class="hud-group">
          <button type="button" class="hud-btn" data-action="pause">Pause (P)</button>
        </div>
      </div>
    `;

    hudScoreEl = overlay.querySelector('#hud-score');
    hudStreakEl = overlay.querySelector('#hud-streak');
    hudLivesEl = overlay.querySelector('#hud-lives');

    const pauseBtn = overlay.querySelector('[data-action="pause"]');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        stateManager.change(GAME_STATES.PAUSED, { score, streak, lives, bpm });
      });
    }
  }

  function syncHud() {
    if (hudScoreEl) hudScoreEl.textContent = String(score);
    if (hudStreakEl) hudStreakEl.textContent = String(streak);
    if (hudLivesEl) hudLivesEl.textContent = String(lives);
  }

  function triggerTap() {
    const phase = beatTimer / beatInterval;
    const distanceToBeat = Math.min(phase, 1 - phase);

    if (distanceToBeat <= 0.22) {
      streak += 1;
      const points = distanceToBeat <= 0.1 ? 100 : 50;
      score += points;
      pulseFlash = 1;
      feedbackText = distanceToBeat <= 0.1 ? 'PERFECT' : 'GOOD';
      feedbackColor = COLORS.good;
      feedbackAlpha = 1;
    } else {
      streak = 0;
      lives = Math.max(0, lives - 1);
      feedbackText = 'OFF BEAT';
      feedbackColor = COLORS.danger;
      feedbackAlpha = 1;
      if (lives <= 0) {
        stateManager.change(GAME_STATES.GAME_OVER, { score, bpm });
        return;
      }
    }

    syncHud();
  }

  return {
    enter(params = {}) {
      score = params.score ?? 0;
      streak = params.streak ?? 0;
      lives = params.lives ?? METRONOME_DEFAULTS.maxLives;
      bpm = params.bpm ?? METRONOME_DEFAULTS.bpm;
      beatInterval = 60 / bpm;
      beatTimer = 0;
      lastBeatIndex = -1;
      pulseFlash = 0;
      feedbackText = 'Tap / Space on the beat';
      feedbackColor = COLORS.frostMuted;
      feedbackAlpha = 0.85;

      renderHud();

      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'pointer') {
          triggerTap();
          return;
        }
        if (payload.type === 'key') {
          if (payload.code === 'Space' || payload.code === 'Enter') {
            triggerTap();
          } else if (payload.code === 'KeyP' || payload.code === 'Escape') {
            stateManager.change(GAME_STATES.PAUSED, { score, streak, lives, bpm });
          }
        }
      });
    },

    update(dt) {
      time += dt;
      beatTimer += dt;
      environment.update(dt, 28);

      const currentBeatIndex = Math.floor(time / beatInterval);
      if (currentBeatIndex !== lastBeatIndex) {
        lastBeatIndex = currentBeatIndex;
        pulseFlash = Math.max(pulseFlash, 0.55);
      }

      if (beatTimer >= beatInterval) {
        beatTimer -= beatInterval;
      }

      pulseFlash = clamp(pulseFlash - dt * 2.4, 0, 1);
      feedbackAlpha = clamp(feedbackAlpha - dt * 0.45, 0.35, 1);
    },

    render(ctx, width, height) {
      environment.renderSkyBackdrop(ctx, width, height);

      canvas.beginWorld(ctx);
      environment.renderWorld(ctx);

      const cx = VIRTUAL_WIDTH * 0.5;
      const cy = VIRTUAL_HEIGHT * 0.42;
      const radius = 128;
      const phase = beatTimer / beatInterval;
      const ringProgress = 1 - phase;
      const approachingRadius = radius + ringProgress * radius * 0.78;

      // Target beat ring
      drawRing(ctx, cx, cy, radius, 4, COLORS.iceAccent, 0.55 + pulseFlash * 0.45);
      // Approaching pulse ring
      drawRing(
        ctx,
        cx,
        cy,
        approachingRadius,
        2.5,
        COLORS.iceBright,
        easeOutCubic(phase) * 0.8
      );

      // Swinging metronome arm
      const swingAngle = Math.sin(time * Math.PI * (bpm / 60)) * 0.62;
      const armLength = radius * 1.12;
      const tipX = cx + Math.sin(swingAngle) * armLength;
      const tipY = cy - Math.cos(swingAngle) * armLength;

      ctx.save();
      ctx.strokeStyle = COLORS.iceBright;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.restore();

      drawCrystalDiamond(ctx, tipX, tipY, 12, COLORS.iceAccent, COLORS.iceBright);
      drawGlowCircle(ctx, cx, cy, 10 + pulseFlash * 8, COLORS.iceGlow, 0.9);

      drawCenteredText(
        ctx,
        feedbackText,
        cx,
        cy + radius + 48,
        '700 22px "Segoe UI", system-ui, sans-serif',
        feedbackColor,
        feedbackAlpha
      );
      drawCenteredText(
        ctx,
        `${bpm} BPM`,
        cx,
        VIRTUAL_HEIGHT - 28,
        '600 13px "Segoe UI", system-ui, sans-serif',
        COLORS.iceBright,
        0.82
      );

      canvas.endWorld(ctx);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
