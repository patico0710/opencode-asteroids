# AGENTS.md

## Project
Vanilla HTML5 Canvas Asteroids clone. Zero dependencies, no bundler, no build step, no `package.json`, no CI.

## Files
- `index.html` — app entrypoint; hosts the 800x600 canvas and loads `game.js`
- `game.js` — all game logic (input, entities, physics, collisions, render loop)
- `favicon.svg` — site icon
- `README.md` — description, controls, and scoring (Spanish)

## How to run
- Open `index.html` directly in a browser (double click), OR
- `npx serve .` then visit `http://localhost:3000`
No `npm install` is needed — there is no `package.json`.

## How to edit
- Game logic lives entirely in `game.js`; the page shell is `index.html`.
- All entities (`Ship`, `Bullet`, `Asteroid`, `Particle`) and constants (`RADII`, `SPEEDS`, `POINTS`) are at the top of `game.js`.
- The loop starts at the bottom of `game.js` (`initGame()` + `requestAnimationFrame(loop)`); `dt` is clamped to 0.05s.
- UI strings and the README are in Spanish.

## Verification
- No tests, linter, typechecker, or CI. Verify by opening the page and playing.
- Do not add bundlers, dependencies, or build steps — the project intentionally runs raw ES6 in the browser.
