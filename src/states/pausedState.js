import { COLORS, GAME_STATES, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { drawRing } from '../utils/draw.js';

export function createPausedState({ canvas, environment, overlay, stateManager, input }) {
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
      renderOverlay();
      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'key' && (payload.code === 'KeyP' || payload.code === 'Escape')) {
          resume();
        }
      });
    },

    update() {
      // Keep world frozen while paused.
    },

    render(ctx, width, height) {
      environment.renderSkyBackdrop(ctx, width, height);
      canvas.beginWorld(ctx);
      environment.renderWorld(ctx);
      drawRing(ctx, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.42, 128, 3, COLORS.iceAccent, 0.18);
      canvas.endWorld(ctx);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
