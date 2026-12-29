import { METRONOME_DEFAULTS } from '../config.js';

export class Metronome {
  constructor(bpm = METRONOME_DEFAULTS.bpm) {
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.elapsed = 0;
    this.beatTimer = 0;
    this.beatIndex = 0;
    this.justTicked = false;
  }

  setBpm(nextBpm) {
    const safeBpm = Math.max(40, Math.min(220, nextBpm));
    const currentPhase = this.getPhase();
    this.bpm = safeBpm;
    this.beatInterval = 60 / safeBpm;
    this.beatTimer = currentPhase * this.beatInterval;
  }

  reset(bpm = this.bpm) {
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.elapsed = 0;
    this.beatTimer = 0;
    this.beatIndex = 0;
    this.justTicked = false;
  }

  update(dt) {
    this.elapsed += dt;
    this.beatTimer += dt;
    this.justTicked = false;

    if (this.beatTimer >= this.beatInterval) {
      this.beatTimer -= this.beatInterval;
      this.beatIndex += 1;
      this.justTicked = true;
    }

    return this.justTicked;
  }

  getPhase() {
    return this.beatTimer / this.beatInterval;
  }

  getDistanceToBeat() {
    const phase = this.getPhase();
    return Math.min(phase, 1 - phase);
  }

  getTimingGrade() {
    const dist = this.getDistanceToBeat();
    if (dist <= 0.11) return 'perfect';
    if (dist <= 0.24) return 'good';
    return 'miss';
  }
}
