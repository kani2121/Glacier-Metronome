import { COLORS, GAME_STATES, METRONOME_DEFAULTS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { drawRing } from '../utils/draw.js';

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

export function createGameOverState({ canvas, environment, overlay, stateManager, input }) {
  let unsubscribeInput = null;

  function renderOverlay(score, bestScore, victory = false) {
    const title = victory ? 'Summit Reached!' : 'Run Complete';
    const subtitle = victory
      ? 'You conquered all 3 glacial levels. Ready for another run?'
      : 'The glacier fell silent. Want to try again?';

    overlay.innerHTML = `
      <section class="overlay-card" aria-label="Game Over">
        <h2 class="overlay-title">${title}</h2>
        <p class="overlay-subtitle">${subtitle}</p>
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
      const score = params.score ?? 0;
      const previousBest = loadBestScore();
      const bestScore = Math.max(previousBest, score);
      if (bestScore > previousBest) {
        saveBestScore(bestScore);
      }

      renderOverlay(score, bestScore, Boolean(params.victory));
      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'key' && (payload.code === 'Space' || payload.code === 'Enter')) {
          stateManager.change(GAME_STATES.PLAYING);
        }
      });
    },

    update(dt) {
      environment.update(dt, 6);
    },

    render(ctx, width, height) {
      environment.renderSkyBackdrop(ctx, width, height);
      canvas.beginWorld(ctx);
      environment.renderWorld(ctx);
      drawRing(ctx, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.42, 120, 2, COLORS.danger, 0.22);
      canvas.endWorld(ctx);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      overlay.innerHTML = '';
    },
  };
}
