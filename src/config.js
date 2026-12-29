export const GAME_STATES = Object.freeze({
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'game_over',
});

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;
export const MAX_DELTA_TIME = 0.05;

export const COLORS = Object.freeze({
  skyTop: '#061325',
  skyMid: '#0c2340',
  skyBottom: '#133a5e',
  iceBright: '#e0f7ff',
  iceAccent: '#6ce5ff',
  iceGlow: '#38bdf8',
  iceDeep: '#0ea5e9',
  frostMuted: '#8eb8d0',
  glacierFill: 'rgba(130, 215, 255, 0.14)',
  glacierEdge: 'rgba(186, 240, 255, 0.32)',
  danger: '#ff6b8b',
  good: '#5ef2c0',
});

export const METRONOME_DEFAULTS = Object.freeze({
  bpm: 96,
  maxLives: 3,
  storageKeyBestScore: 'glacier_metronome_best_score',
});
