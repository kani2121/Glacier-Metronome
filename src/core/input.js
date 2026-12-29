export class InputManager {
  constructor(targetElement) {
    this.target = targetElement;
    this.listeners = new Set();

    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
      }
      this.emit({ type: 'key', code: event.code, event });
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
    this.target.addEventListener('pointerdown', this.onPointerDown);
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
    this.target.removeEventListener('pointerdown', this.onPointerDown);
    this.listeners.clear();
  }
}
