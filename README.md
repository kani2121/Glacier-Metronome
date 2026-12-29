# Glacier Metronome

A responsive HTML5 Canvas rhythm game built with HTML, CSS, and vanilla JavaScript (ES modules).

## Phase 1 — Project Setup
- Responsive, DPR-aware HTML5 Canvas (`src/core/canvas.js`)
- Modular game state machine (`MENU`, `PLAYING`, `PAUSED`, `GAME_OVER`) via `src/core/stateManager.js`
- Reusable input handling (`src/core/input.js`), math helpers (`src/utils/math.js`), and drawing utilities (`src/utils/draw.js`)
- Clean glacial UI overlay styling (`styles/main.css`)

## Run Locally
Serve the project directory with any static HTTP server (required for ES modules), for example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.
