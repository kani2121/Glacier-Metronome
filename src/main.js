import { GAME_STATES, MAX_DELTA_TIME } from './config.js';
import { CanvasManager } from './core/canvas.js';
import { InputManager } from './core/input.js';
import { StateManager } from './core/stateManager.js';
import { AlpineEnvironment } from './world/alpineEnvironment.js';
import { createMenuState } from './states/menuState.js';
import { createPlayingState } from './states/playingState.js';
import { createPausedState } from './states/pausedState.js';
import { createGameOverState } from './states/gameOverState.js';

function bootstrap() {
  const canvasEl = document.getElementById('game-canvas');
  const overlayEl = document.getElementById('ui-overlay');

  if (!canvasEl || !overlayEl) {
    throw new Error('Required DOM elements (#game-canvas, #ui-overlay) are missing.');
  }

  const canvas = new CanvasManager(canvasEl);
  const input = new InputManager(canvasEl);
  const environment = new AlpineEnvironment();
  const stateManager = new StateManager({
    canvas,
    input,
    environment,
    overlay: overlayEl,
    stateManager: null,
  });

  // Expose stateManager inside shared state context.
  stateManager.context.stateManager = stateManager;

  stateManager.register(GAME_STATES.MENU, createMenuState);
  stateManager.register(GAME_STATES.PLAYING, createPlayingState);
  stateManager.register(GAME_STATES.PAUSED, createPausedState);
  stateManager.register(GAME_STATES.GAME_OVER, createGameOverState);

  stateManager.change(GAME_STATES.MENU);

  let lastTimestamp = performance.now();

  function frame(timestamp) {
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_TIME);

    stateManager.update(dt);
    stateManager.render(canvas.ctx, canvas.width, canvas.height);

    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
}

bootstrap();
