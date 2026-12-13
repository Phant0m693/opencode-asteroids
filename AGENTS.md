# AGENTS.md

Vanilla HTML5 Canvas Asteroids clone: one HTML page (`index.html`) and one script (`game.js`). No package manager, bundler, dependencies, build step, CI, or automated tests.

## Run and verify

- Open `index.html` directly in a browser, or run `npx serve .` and visit `http://localhost:3000`.
- There is no test/lint/build command. For a syntax check use `node --check game.js`; gameplay changes need a manual browser check.
- Canvas dimensions are duplicated: `<canvas width="800" height="600">` in `index.html` and `W`/`H` in `game.js`. Update both together.

## Architecture

- `game.js` is a classic global script loaded with `<script src="game.js">`; it is not an ES module. There are no imports/exports, so keep additions in the same global style.
- Entrypoint is the bottom of `game.js`: `initGame()` then `requestAnimationFrame(loop)`. `loop` clamps `dt` to 0.05s and calls `update(dt)` then `draw()`.
- State machine: `playing` -> `dead` (2s pause before `ship.reset()`) -> `gameover`. Space restarts after game over.
- Input: `keys[code]` for held keys; `pressed(code)` for one-shot actions. `pressed` consumes the event, so call it once per action.
- The world is toroidal: wrap the positions of the ship, bullets, and asteroids with `wrap(value, max)`. Collisions are simple center-distance checks against radii.
- Asteroid sizes are 1–3 and index the parallel `RADII`, `SPEEDS`, and `POINTS` arrays; index 0 is unused. `split()` produces two asteroids one size smaller.

## Conventions and cautions

- Player-facing text is Spanish (`NIVEL`, `PUNTAJE`, `GAME OVER`). Keep new UI copy in Spanish unless asked otherwise.
- `README.md` advertises power-ups and "estrella fugaz" asteroids, but `game.js` implements neither. The only entities are `Ship`, `Bullet`, `Asteroid`, and `Particle`.
- All in-game visuals are vector-drawn canvas paths; there are no sprite or audio assets (only the separate `favicon.svg`). The dependency-free setup is intentional, so adding a runtime dependency or build step is a design change.
