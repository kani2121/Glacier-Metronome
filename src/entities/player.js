import { COLORS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';
import { clamp } from '../utils/math.js';

export const PLAYER_STATES = Object.freeze({
  GROUNDED: 'grounded',
  AIRBORNE: 'airborne',
  FALLING: 'falling',
  LANDING: 'landing',
});

const PHYSICS = Object.freeze({
  width: 34,
  height: 46,
  moveSpeed: 310,
  jumpVelocity: -640,
  gravity: 1650,
  maxFallSpeed: 980,
  landingDuration: 0.14,
  coyoteTime: 0.1,
});

export class Player {
  constructor(startX = 100, startY = 480) {
    this.width = PHYSICS.width;
    this.height = PHYSICS.height;
    this.spawnX = startX;
    this.spawnY = startY;

    this.x = startX;
    this.y = startY;
    this.vx = 0;
    this.vy = 0;

    this.state = PLAYER_STATES.GROUNDED;
    this.facing = 1;
    this.grounded = true;
    this.coyoteTimer = PHYSICS.coyoteTime;
    this.landingTimer = 0;
    this.snowPuffs = [];
  }

  reset(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.state = PLAYER_STATES.GROUNDED;
    this.grounded = true;
    this.coyoteTimer = PHYSICS.coyoteTime;
    this.landingTimer = 0;
    this.snowPuffs = [];
  }

  canJump() {
    return this.grounded || this.coyoteTimer > 0;
  }

  jump() {
    if (!this.canJump()) return false;

    this.vy = PHYSICS.jumpVelocity;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.landingTimer = 0;
    this.state = PLAYER_STATES.AIRBORNE;
    this.spawnPuff(this.x + this.width * 0.5, this.y + this.height, 6);
    return true;
  }

  spawnPuff(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.snowPuffs.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 140,
        vy: -30 - Math.random() * 90,
        life: 0.32 + Math.random() * 0.16,
        maxLife: 0.48,
        radius: 3 + Math.random() * 3,
      });
    }
  }

  /**
   * Updates player physics, platform collisions, and movement state.
   * Returns { fellIntoCrevasse: boolean, justLanded: boolean }.
   */
  update(dt, moveInput, platforms) {
    const prevBottom = this.y + this.height;
    let justLanded = false;

    // Horizontal movement
    this.vx = moveInput * PHYSICS.moveSpeed;
    if (moveInput !== 0) {
      this.facing = Math.sign(moveInput);
    }
    this.x = clamp(this.x + this.vx * dt, 0, VIRTUAL_WIDTH - this.width);

    // Coyote time countdown when walking off a ledge
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Gravity and vertical motion
    this.vy = Math.min(this.vy + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);
    this.y += this.vy * dt;

    // Consistent platform landing check (top surface collision)
    const nextBottom = this.y + this.height;
    let landedPlatform = null;

    if (this.vy >= 0) {
      for (const platform of platforms) {
        const overlapsX =
          this.x + this.width - 4 > platform.x &&
          this.x + 4 < platform.x + platform.width;
        const crossedTop = prevBottom <= platform.y + 8 && nextBottom >= platform.y;

        if (overlapsX && crossedTop) {
          landedPlatform = platform;
          break;
        }
      }
    }

    const wasGrounded = this.grounded;

    if (landedPlatform) {
      this.y = landedPlatform.y - this.height;
      this.vy = 0;
      this.grounded = true;

      if (!wasGrounded) {
        justLanded = true;
        this.state = PLAYER_STATES.LANDING;
        this.landingTimer = PHYSICS.landingDuration;
        this.spawnPuff(this.x + this.width * 0.5, this.y + this.height, 8);
      } else if (this.landingTimer > 0) {
        this.landingTimer = Math.max(0, this.landingTimer - dt);
        this.state = this.landingTimer > 0 ? PLAYER_STATES.LANDING : PLAYER_STATES.GROUNDED;
      } else {
        this.state = PLAYER_STATES.GROUNDED;
      }
    } else {
      this.grounded = false;
      this.landingTimer = 0;
      this.state = this.vy < 0 ? PLAYER_STATES.AIRBORNE : PLAYER_STATES.FALLING;
    }

    // Update landing/jump snow puffs
    for (let i = this.snowPuffs.length - 1; i >= 0; i -= 1) {
      const p = this.snowPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.snowPuffs.splice(i, 1);
      }
    }

    const fellIntoCrevasse = this.y > VIRTUAL_HEIGHT + 40;
    return { fellIntoCrevasse, justLanded };
  }

  render(ctx) {
    // Draw snow puffs behind player feet
    for (const p of this.snowPuffs) {
      const alpha = clamp(p.life / p.maxLife, 0, 1) * 0.8;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#e8f9ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Squash & stretch per movement state
    let scaleX = 1;
    let scaleY = 1;
    if (this.state === PLAYER_STATES.AIRBORNE) {
      scaleX = 0.88;
      scaleY = 1.12;
    } else if (this.state === PLAYER_STATES.FALLING) {
      scaleX = 0.94;
      scaleY = 1.06;
    } else if (this.state === PLAYER_STATES.LANDING) {
      scaleX = 1.18;
      scaleY = 0.82;
    }

    const centerX = this.x + this.width * 0.5;
    const footY = this.y + this.height;

    ctx.save();
    ctx.translate(centerX, footY);
    ctx.scale(scaleX, scaleY);

    // Parka / explorer body
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.roundRect(-this.width * 0.48, -this.height * 0.72, this.width * 0.96, this.height * 0.72, 10);
    ctx.fill();

    // Glowing ice trim stripe
    ctx.fillStyle = COLORS.iceAccent;
    ctx.fillRect(-this.width * 0.4, -this.height * 0.36, this.width * 0.8, 5);

    // Head / hood
    ctx.fillStyle = '#e8f9ff';
    ctx.beginPath();
    ctx.arc(0, -this.height * 0.82, this.width * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Goggle visor facing direction
    ctx.fillStyle = COLORS.iceGlow;
    ctx.beginPath();
    ctx.roundRect(this.facing > 0 ? -1 : -10, -this.height * 0.88, 11, 6, 3);
    ctx.fill();

    ctx.restore();
  }
}
