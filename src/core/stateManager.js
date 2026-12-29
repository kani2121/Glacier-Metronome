export class StateManager {
  constructor(context) {
    this.context = context;
    this.states = new Map();
    this.currentName = null;
    this.currentState = null;
  }

  register(name, stateFactory) {
    if (typeof stateFactory !== 'function') {
      throw new Error(`State "${name}" must be registered with a factory function.`);
    }
    this.states.set(name, stateFactory);
  }

  change(name, params = {}) {
    const factory = this.states.get(name);
    if (!factory) {
      throw new Error(`Unknown game state: "${name}".`);
    }

    if (this.currentState && typeof this.currentState.exit === 'function') {
      this.currentState.exit();
    }

    this.currentName = name;
    this.currentState = factory(this.context);

    if (typeof this.currentState.enter === 'function') {
      this.currentState.enter(params);
    }
  }

  update(dt) {
    if (this.currentState && typeof this.currentState.update === 'function') {
      this.currentState.update(dt);
    }
  }

  render(ctx, width, height) {
    if (this.currentState && typeof this.currentState.render === 'function') {
      this.currentState.render(ctx, width, height);
    }
  }
}
