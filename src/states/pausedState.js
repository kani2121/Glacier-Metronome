import { COLORS, GAME_STATES } from '../config.js';
import { drawGlacierBackground, drawRing } from '../utils/draw.js';

export function createPausedState({ overlay, stateManager, input }) {
  let time = 0;
  let savedParams = {};
  let unsubscribeInput = null;

  function resume() {
    stateManager.change(GAME_STATES.PLAYING, savedParams);
  }

  function renderOverlay() {
    overlay.innerHTML = `
      <section class="overlay-card" aria-label="Game Paused">
        <h2 class="overlay-title">Paused</h2>
        <p class="overlay-subtitle">Catch your breath. Ready to return to the pulse?</p>
        <div class="btn-group">
          <button type="button" class="btn btn-primary" data-action="resume">Resume</button>
          <button type="button" class="btn btn-secondary" data-action="menu">Main Menu</button>
        </div>
      </section>
    `;

    overlay.querySelector('[data-action="resume"]')?.addEventListener('click', resume);
    overlay.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
      stateManager.change(GAME_STATES.MENU);
    });
  }

  return {
    enter(params = {}) {
      savedParams = params;
      time = 0;
      renderOverlay();
      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'key' && (payload.code === 'KeyP' || payload.code === 'Escape')) {
          resume();
        }
      });
    },

    update(dt) {
      time += dt;
    },

    render(ctx, width, height) {
      drawGlacierBackground(ctx, width, height, time);
      drawRing(ctx, width * 0.5, height * 0.5, Math.min(width, height) * 0.22, 3, COLORS.iceAccent, 0.18);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
