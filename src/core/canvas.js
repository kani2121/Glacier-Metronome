import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../config.js';

export class CanvasManager {
  constructor(canvas) {
    if (!canvas) {
      throw new Error('Canvas element not found.');
    }
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;

    // Virtual viewport transform for consistent playable proportions
    this.virtualWidth = VIRTUAL_WIDTH;
    this.virtualHeight = VIRTUAL_HEIGHT;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.handleResize = this.resize.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Uniform scale-to-fit keeps the entire playable world visible without distortion
    const scaleX = this.width / this.virtualWidth;
    const scaleY = this.height / this.virtualHeight;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (this.width - this.virtualWidth * this.scale) * 0.5;
    this.offsetY = (this.height - this.virtualHeight * this.scale) * 0.5;
  }

  /**
   * Enters the centered 1280x720 virtual coordinate space.
   * Always pair with endWorld().
   */
  beginWorld(ctx = this.ctx) {
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
  }

  endWorld(ctx = this.ctx) {
    ctx.restore();
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return {
      x: (x - this.offsetX) / this.scale,
      y: (y - this.offsetY) / this.scale,
    };
  }

  getCenter() {
    return {
      x: this.virtualWidth * 0.5,
      y: this.virtualHeight * 0.5,
    };
  }

  destroy() {
    window.removeEventListener('resize', this.handleResize);
  }
}
