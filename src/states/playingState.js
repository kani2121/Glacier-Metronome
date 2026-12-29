import { COLORS, GAME_STATES, METRONOME_DEFAULTS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { Metronome } from '../core/metronome.js';
import { Player } from '../entities/player.js';
import { createBridgesFromEnvironment } from '../world/crevasseBridge.js';
import { LEVELS, getLevel } from '../world/levels.js';
import { WindSystem } from '../world/windSystem.js';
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
  let levelNumber = 1;
  let currentLevel = getLevel(levelNumber);
  let bpm = currentLevel.bpm;
  const metronome = new Metronome(bpm);
  let pulseFlash = 0;
  let feedbackText = 'Space / Click to jump · A/D or Arrows to move';
  let feedbackColor = COLORS.frostMuted;
  let feedbackAlpha = 0.85;
  let unsubscribeInput = null;
  let hudScoreEl = null;
  let hudStreakEl = null;
  let hudLivesEl = null;
  let hudStateEl = null;
  let hudLevelEl = null;

  let platforms = [];
  let bridges = [];
  let startPlatform = null;
  let goalPlatform = null;
  let player = new Player(80, 480);
  let draggedBridge = null;
  const wind = new WindSystem();

  function loadLevel(nextLevelNumber, playerX = null, playerY = null) {
    levelNumber = nextLevelNumber;
    currentLevel = getLevel(levelNumber);
    bpm = currentLevel.bpm;
    metronome.setBpm(bpm);
    environment.setPlatforms(currentLevel.platforms);
    platforms = environment.getPlatforms();
    bridges = createBridgesFromEnvironment(environment);
    startPlatform = platforms[0];
    goalPlatform = platforms[platforms.length - 1];
    player.reset(
      playerX ?? startPlatform.x + 56,
      playerY ?? startPlatform.y - player.height
    );
    draggedBridge = null;
    wind.reset({
      strengthMin: 85 + (levelNumber - 1) * 25,
      strengthMax: 145 + (levelNumber - 1) * 30,
    });
  }

  function onPointerMove(event) {
    if (!draggedBridge) return;
    const world = canvas.screenToWorld(event.clientX, event.clientY);
    draggedBridge.setWeightFromWorldX(world.x);
  }

  function onPointerUp() {
    if (!draggedBridge) return;
    draggedBridge.isDragging = false;
    draggedBridge = null;
  }

  function renderHud() {
    overlay.innerHTML = `
      <div class="hud-bar" aria-label="Game HUD">
        <div class="hud-group">
          <div class="hud-pill">Level: <span id="hud-level">${levelNumber}/${LEVELS.length}</span></div>
          <div class="hud-pill">Score: <span id="hud-score">${score}</span></div>
          <div class="hud-pill">Streak: <span id="hud-streak">${streak}</span></div>
          <div class="hud-pill">Lives: <span id="hud-lives">${lives}</span></div>
          <div class="hud-pill">State: <span id="hud-player-state">${player.state}</span></div>
        </div>
        <div class="hud-group">
          <button type="button" class="hud-btn" data-action="pause">Pause (P)</button>
        </div>
      </div>
    `;

    hudLevelEl = overlay.querySelector('#hud-level');
    hudScoreEl = overlay.querySelector('#hud-score');
    hudStreakEl = overlay.querySelector('#hud-streak');
    hudLivesEl = overlay.querySelector('#hud-lives');
    hudStateEl = overlay.querySelector('#hud-player-state');

    const pauseBtn = overlay.querySelector('[data-action="pause"]');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        stateManager.change(GAME_STATES.PAUSED, {
          level: levelNumber,
          score,
          streak,
          lives,
          bpm,
          playerX: player.x,
          playerY: player.y,
        });
      });
    }
  }

  function syncHud() {
    if (hudLevelEl) hudLevelEl.textContent = `${levelNumber}/${LEVELS.length}`;
    if (hudScoreEl) hudScoreEl.textContent = String(score);
    if (hudStreakEl) hudStreakEl.textContent = String(streak);
    if (hudLivesEl) hudLivesEl.textContent = String(lives);
    if (hudStateEl) hudStateEl.textContent = player.state;
  }

  function triggerJumpAndBeat() {
    const didJump = player.jump();
    if (!didJump) return;

    const grade = metronome.getTimingGrade();

    if (grade === 'perfect' || grade === 'good') {
      streak += 1;
      const points = grade === 'perfect' ? 100 : 50;
      score += points;
      pulseFlash = 1;
      feedbackText = grade === 'perfect' ? 'PERFECT JUMP' : 'GOOD JUMP';
      feedbackColor = COLORS.good;
      feedbackAlpha = 1;
    } else {
      streak = 0;
      feedbackText = 'OFF-BEAT JUMP';
      feedbackColor = COLORS.iceAccent;
      feedbackAlpha = 0.9;
    }

    syncHud();
  }

  return {
    enter(params = {}) {
      score = params.score ?? 0;
      streak = params.streak ?? 0;
      lives = params.lives ?? METRONOME_DEFAULTS.maxLives;
      loadLevel(params.level ?? 1, params.playerX ?? null, params.playerY ?? null);
      metronome.reset(bpm);
      pulseFlash = 0;
      feedbackText = `Level ${levelNumber}: ${currentLevel.name}`;
      feedbackColor = COLORS.iceAccent;
      feedbackAlpha = 0.95;

      renderHud();

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      unsubscribeInput = input.subscribe((payload) => {
        if (payload.type === 'pointer') {
          const world = canvas.screenToWorld(payload.x, payload.y);
          const hitBridge = bridges.find((b) => b.hitTestWeight(world.x, world.y));
          if (hitBridge) {
            draggedBridge = hitBridge;
            hitBridge.isDragging = true;
            hitBridge.setWeightFromWorldX(world.x);
            return;
          }
          triggerJumpAndBeat();
          return;
        }
        if (payload.type === 'key') {
          if (
            payload.code === 'Space' ||
            payload.code === 'Enter' ||
            payload.code === 'ArrowUp' ||
            payload.code === 'KeyW'
          ) {
            triggerJumpAndBeat();
          } else if (payload.code === 'KeyQ') {
            for (const bridge of bridges) bridge.nudge(-0.2);
          } else if (payload.code === 'KeyE') {
            for (const bridge of bridges) bridge.nudge(0.2);
          } else if (payload.code === 'KeyP' || payload.code === 'Escape') {
            stateManager.change(GAME_STATES.PAUSED, {
              level: levelNumber,
              score,
              streak,
              lives,
              bpm,
              playerX: player.x,
              playerY: player.y,
            });
          }
        }
      });
    },

    update(dt) {
      time += dt;
      if (metronome.update(dt)) {
        pulseFlash = Math.max(pulseFlash, 0.72);
      }
      environment.update(dt, currentLevel.scrollSpeed);
      wind.update(dt);

      for (const bridge of bridges) {
        bridge.update(dt, metronome.elapsed, metronome.bpm);
      }

      const activePlatforms = [
        ...platforms,
        ...bridges.filter((b) => b.aligned).map((b) => b.getPlatformRect()),
      ];

      const moveAxis = input.getHorizontalAxis();
      const { fellIntoCrevasse, justLanded } = player.update(dt, moveAxis, activePlatforms);

      // Apply horizontal wind gust force (clamped to playable world bounds)
      const windForce = wind.getForce();
      if (windForce !== 0) {
        player.x = clamp(player.x + windForce * dt, 0, VIRTUAL_WIDTH - player.width);
      }

      if (justLanded) {
        pulseFlash = Math.max(pulseFlash, 0.35);
      }

      // Phase 7: evaluate bridge alignment detection & safe crossing conditions
      for (const bridge of bridges) {
        const { status, awarded } = bridge.evaluateCrossing(player);
        if (awarded) {
          score += 150;
          streak += 1;
          pulseFlash = 1;
          feedbackText = 'SAFE CROSSING +150';
          feedbackColor = COLORS.good;
          feedbackAlpha = 1;
        } else if (status === 'unsafe' && !player.grounded) {
          feedbackText = 'BRIDGE UNALIGNED!';
          feedbackColor = COLORS.danger;
          feedbackAlpha = 0.95;
        }
      }

      if (fellIntoCrevasse) {
        streak = 0;
        lives = Math.max(0, lives - 1);
        feedbackText = 'FELL IN CREVASSE';
        feedbackColor = COLORS.danger;
        feedbackAlpha = 1;

        if (lives <= 0) {
          stateManager.change(GAME_STATES.GAME_OVER, { score, bpm, level: levelNumber });
          return;
        }

        player.reset(startPlatform.x + 56, startPlatform.y - player.height);
      }

      // Check summit goal beacon on the final platform
      const goalX = goalPlatform.x + goalPlatform.width - 42;
      const goalY = goalPlatform.y - 36;
      if (Math.hypot(player.x + player.width * 0.5 - goalX, player.y + player.height * 0.5 - goalY) < 42) {
        score += 300;
        if (levelNumber < LEVELS.length) {
          lives = Math.min(METRONOME_DEFAULTS.maxLives, lives + 1);
          loadLevel(levelNumber + 1);
          pulseFlash = 1;
          feedbackText = `LEVEL ${levelNumber}: ${currentLevel.name.toUpperCase()}`;
          feedbackColor = COLORS.good;
          feedbackAlpha = 1;
        } else {
          stateManager.change(GAME_STATES.GAME_OVER, {
            score,
            bpm,
            level: levelNumber,
            victory: true,
          });
          return;
        }
      }

      pulseFlash = clamp(pulseFlash - dt * 2.4, 0, 1);
      feedbackAlpha = clamp(feedbackAlpha - dt * 0.45, 0.35, 1);
      syncHud();
    },

    render(ctx, width, height) {
      environment.renderSkyBackdrop(ctx, width, height);

      canvas.beginWorld(ctx);
      environment.renderWorld(ctx, {
        beatIndex: metronome.beatIndex,
        pulse: pulseFlash,
      });

      // Background metronome guide ring
      const cx = VIRTUAL_WIDTH * 0.5;
      const cy = VIRTUAL_HEIGHT * 0.34;
      const radius = 104;
      const phase = metronome.getPhase();
      const ringProgress = 1 - phase;
      const approachingRadius = radius + ringProgress * radius * 0.72;

      drawRing(ctx, cx, cy, radius, 3.5, COLORS.iceAccent, 0.38 + pulseFlash * 0.4);
      drawRing(
        ctx,
        cx,
        cy,
        approachingRadius,
        2,
        COLORS.iceBright,
        easeOutCubic(phase) * 0.65
      );

      const swingAngle = Math.sin(time * Math.PI * (bpm / 60)) * 0.58;
      const armLength = radius * 1.1;
      const tipX = cx + Math.sin(swingAngle) * armLength;
      const tipY = cy - Math.cos(swingAngle) * armLength;

      ctx.save();
      ctx.strokeStyle = 'rgba(224, 247, 255, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.restore();

      drawCrystalDiamond(ctx, tipX, tipY, 10, COLORS.iceAccent, COLORS.iceBright);
      drawGlowCircle(ctx, cx, cy, 8 + pulseFlash * 6, COLORS.iceGlow, 0.85);

      // Render crevasse bridges with sliding pendulum weights
      for (const bridge of bridges) {
        bridge.render(ctx);
      }

      // Render summit goal beacon on final platform
      const goalX = goalPlatform.x + goalPlatform.width - 42;
      const goalY = goalPlatform.y - 34;
      const beaconPulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      drawRing(ctx, goalX, goalY, 18 + beaconPulse * 12, 2.5, COLORS.good, 0.4 + beaconPulse * 0.4);
      drawCrystalDiamond(ctx, goalX, goalY, 13, COLORS.good, COLORS.iceBright);
      drawCenteredText(
        ctx,
        levelNumber < LEVELS.length ? 'NEXT' : 'SUMMIT',
        goalX,
        goalY - 28,
        '700 10px "Segoe UI", system-ui, sans-serif',
        COLORS.good,
        0.92
      );

      // Render player character on ice platforms
      player.render(ctx);

      // Render periodic wind gust warnings & streaks
      wind.render(ctx);

      drawCenteredText(
        ctx,
        feedbackText,
        cx,
        cy + radius + 34,
        '700 19px "Segoe UI", system-ui, sans-serif',
        feedbackColor,
        feedbackAlpha
      );
      drawCenteredText(
        ctx,
        `LEVEL ${levelNumber}/${LEVELS.length} · ${currentLevel.name.toUpperCase()} · ${bpm} BPM`,
        cx,
        VIRTUAL_HEIGHT - 24,
        '600 13px "Segoe UI", system-ui, sans-serif',
        COLORS.iceBright,
        0.82
      );

      canvas.endWorld(ctx);
    },

    exit() {
      if (unsubscribeInput) unsubscribeInput();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      draggedBridge = null;
      overlay.innerHTML = '';
    },
  };
}
