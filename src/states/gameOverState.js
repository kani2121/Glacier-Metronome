import { COLORS, GAME_STATES, METRONOME_DEFAULTS } from '../config.js';
import { drawGlacierBackground, drawRing } from '../utils/draw.js';

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(METRONOME_DEFAULTS.storageKeyBestScore);
    const parsed = Number.parseInt(raw || '0', 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(METRONOME_DEFAULTS.storageKeyBestScore, String(value));
  } catch {
    // Ignore storage errors (private mode / quota exceeded).
  }
}

export function createGameOverState({ overlay, stateManager, input }) {
  let time = 0;
  let unsubscribeInput = null;

  function renderOverlay(score, bestScore) {
    overlay.innerHTML = `
      <section class="overlay-card" aria-label="Game Over">
        <h2 class="overlay-title">Run Complete</h2>
        <p class="overlay-subtitle">The glacier fell silent. Want to try again?</p>
        <div class="overlay-stats">
          <div class="stat-box">
            <div class="stat-label">Score</div>
            <div class="stat-value">${score}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Best</div>
            <div class="stat-value">${bestScore}</div>
          </div>
        </div>
        <div class="btn-group">
          <button type="button" class="btn btn-primary" data-action="restart">Play Again</button>
          <button type="button" class="btn btn-secondary" data-action="menu">Main Menu</button>
        </div>
      </section>
    `;

    overlay.querySelector('[data-action="restart"]')?.addEventListener('click', () => {
      stateManager.change(GAME_STATES.PLAYING);
    });
    overlay.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
      stateManager.change(GAME_STATES.MENU);
    });
  }

  return {
    enter(params = {}) {
      time = 0;
      const score = params.score ?? 0;
      const previousBest = loadBestScore();
      const bestScore = Math.max(previousBest, score);
      if (bestScore > previousBest) {
        saveBestScore(bestScore);
      }

      renderOverlay(score, bestScore);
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
      drawRing(ctx, width * 0.5, height * 0.5, Math.min(width, height) * 0.2, 2, COLORS.danger, 0.2);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
