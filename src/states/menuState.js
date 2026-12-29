import { COLORS, GAME_STATES } from '../config.js';
import {
  drawCenteredText,
  drawCrystalDiamond,
  drawGlacierBackground,
  drawGlowCircle,
  drawRing,
} from '../utils/draw.js';

export function createMenuState({ overlay, stateManager, input }) {
  let time = 0;
  let unsubscribeInput = null;

  function renderOverlay() {
    overlay.innerHTML = `
      <section class="overlay-card" aria-label="Main Menu">
        <h1 class="overlay-title">Glacier Metronome</h1>
        <p class="overlay-subtitle">
          Stay locked to the glacial pulse. Press <strong>Start</strong>, <strong>Space</strong>, or tap the canvas to begin.
        </p>
        <div class="btn-group">
          <button type="button" class="btn btn-primary" data-action="start">Start Game</button>
        </div>
      </section>
    `;

    const startBtn = overlay.querySelector('[data-action="start"]');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        stateManager.change(GAME_STATES.PLAYING);
      });
    }
  }

  return {
    enter() {
      time = 0;
      renderOverlay();
      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'key' && (payload.code === 'Space' || payload.code === 'Enter')) {
          stateManager.change(GAME_STATES.PLAYING);
        }
      });
    },

    update(dt) {
      time += dt;
    },

    render(ctx, width, height) {
      drawGlacierBackground(ctx, width, height, time);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.1);
      const baseRadius = Math.min(width, height) * 0.16;

      drawRing(ctx, cx, cy, baseRadius + pulse * 18, 2, COLORS.iceAccent, 0.25 + pulse * 0.2);
      drawRing(ctx, cx, cy, baseRadius * 0.72, 1.5, COLORS.iceBright, 0.22);
      drawGlowCircle(ctx, cx, cy, 8 + pulse * 4, COLORS.iceAccent, 0.7);
      drawCrystalDiamond(
        ctx,
        cx,
        cy - baseRadius * 0.88,
        10,
        COLORS.iceBright,
        COLORS.iceAccent
      );
      drawCenteredText(
        ctx,
        'PHASE 1 · FOUNDATION READY',
        cx,
        height - 28,
        '600 12px "Segoe UI", system-ui, sans-serif',
        COLORS.frostMuted,
        0.75
      );
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
