export const LEVELS = Object.freeze([
  {
    id: 1,
    name: 'Frost Ridge',
    bpm: 96,
    scrollSpeed: 18,
    platforms: [
      { x: 0, y: 545, width: 250, height: 175, hasSnowCap: true },
      { x: 345, y: 525, width: 215, height: 195, hasSnowCap: true },
      { x: 655, y: 505, width: 225, height: 215, hasSnowCap: true },
      { x: 975, y: 535, width: 305, height: 185, hasSnowCap: true },
    ],
  },
  {
    id: 2,
    name: 'Windgap Shelf',
    bpm: 112,
    scrollSpeed: 28,
    platforms: [
      { x: 0, y: 555, width: 195, height: 165, hasSnowCap: true },
      { x: 300, y: 515, width: 155, height: 205, hasSnowCap: true },
      { x: 565, y: 470, width: 160, height: 250, hasSnowCap: true },
      { x: 835, y: 510, width: 155, height: 210, hasSnowCap: true },
      { x: 1095, y: 465, width: 185, height: 255, hasSnowCap: true },
    ],
  },
  {
    id: 3,
    name: 'Glacial Spire',
    bpm: 128,
    scrollSpeed: 40,
    platforms: [
      { x: 0, y: 565, width: 150, height: 155, hasSnowCap: true },
      { x: 245, y: 510, width: 125, height: 210, hasSnowCap: true },
      { x: 470, y: 455, width: 125, height: 265, hasSnowCap: true },
      { x: 695, y: 520, width: 120, height: 200, hasSnowCap: true },
      { x: 910, y: 460, width: 125, height: 260, hasSnowCap: true },
      { x: 1130, y: 420, width: 150, height: 300, hasSnowCap: true },
    ],
  },
]);

export function getLevel(levelNumber) {
  const index = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
  return LEVELS[index];
}
