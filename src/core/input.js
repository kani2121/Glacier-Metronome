export class InputManager {
  constructor(targetElement) {
    this.target = targetElement;
    this.listeners = new Set();
    this.keysDown = new Set();

    this.onKeyDown = (event) => {
      this.keysDown.add(event.code);

      if (event.repeat) return;
      if (
        event.code === 'Space' ||
        event.code === 'ArrowUp' ||
        event.code === 'ArrowDown' ||
        event.code === 'ArrowLeft' ||
        event.code === 'ArrowRight'
      ) {
        event.preventDefault();
      }
      this.emit({ type: 'key', code: event.code, event });
    };

    this.onKeyUp = (event) => {
      this.keysDown.delete(event.code);
    };

    this.onWindowBlur = () => {
      this.keysDown.clear();
    };

    this.onPointerDown = (event) => {
      if (event.target !== this.target) return;
      this.emit({
        type: 'pointer',
        x: event.clientX,
        y: event.clientY,
        event,
      });
    };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.target.addEventListener('pointerdown', this.onPointerDown);
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  getHorizontalAxis() {
    const left = this.isKeyDown('ArrowLeft') || this.isKeyDown('KeyA');
    const right = this.isKeyDown('ArrowRight') || this.isKeyDown('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  emit(payload) {
    for (const listener of this.listeners) {
      listener(payload);
    }
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.target.removeEventListener('pointerdown', this.onPointerDown);
    this.listeners.clear();
    this.keysDown.clear();
  }
}
