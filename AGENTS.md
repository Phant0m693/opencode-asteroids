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
- Entities: `Ship`, `Bullet`, `Asteroid`, `ShootingStar`, `PowerUp` (base con `kind`, `ttl` de 12 s y parpadeo de aviso), `SpeedPowerUp`, `TripleShotPowerUp`, `ShieldPowerUp`, `Particle`. `ShootingStar` extends `Asteroid` (size 2, ~210 px/s, 7 s TTL after which it dies without points, 200 points, splits into two size-1 asteroids). It spawns from level 2 with 35% chance per level, max one active, entering from a random edge. Level completion ignores it: `nextLevel()` runs when no non-star asteroids remain and clears the array.
- Skins: `SKINS` catalog in `game.js` (`clasica`, `neon`, `dorada`, `carmesi`), each with `hull`/`detail`/`trail`/`flame` colors, `flameX`/`flameHalf`/`flameMin`/`flameMax` geometry, and `hullPath()`/`detailPath()` canvas paths. `KeyC` (via `pressed('KeyC')` once per `update()`, valid in `playing`/`dead`/`gameover`) calls `cycleSkin()` and shows `ASPECTO <nombre>` for 1.5 s. Choice persists in `localStorage` under `asteroids.skin` (invalid/missing → `clasica`); `initGame()`/`ship.reset()` never reset it. Hitbox invariant: all skins keep `Ship.radius = 12` and bullet `NOSE = 21`.
- Power-ups: `SpeedPowerUp` (cyan bolt, double thrust, 5 s), `TripleShotPowerUp` (magenta fan, 3-bullet spread ±0.14 rad per Space press, 5 s) and `ShieldPowerUp` (green shield, 6 s). Velocidad y Triple comparten una tirada excluyente del 12 % cada uno y un máximo de 2 pickups en campo; Escudo tiene tirada independiente del 8 % y máximo 1. `maybeDropPowerUp()` gestiona los drops al destruir un asteroide y `destroyAsteroid()` centraliza puntos, explosión, drops y `split()` para balas y escudo. Los efectos usan `speedTimer` / `tripleTimer` / `shieldTimer`, son independientes y apilables, se conservan entre niveles y se pierden al morir (`killShip()`) o reiniciar; recoger de nuevo reinicia el temporizador. El HUD apila los tiempos activos en colores correspondientes.
- Escudo: anillo de `SHIELD_RADIUS` 24 px alrededor de la nave con pulso, aviso en los últimos 1,5 s y destello `SHIELD_FLASH` 0,2 s al interceptar (`shieldFlash`). Intercepta antes que la colisión letal, incluso con invencibilidad de reaparición; los fragmentos se concatenan tras comprobar la nave para que no maten el mismo frame. HUD verde `ESCUDO X.Xs`.
- All in-game visuals are vector-drawn canvas paths; there are no sprite or audio assets (only the separate `favicon.svg`). The dependency-free setup is intentional, so adding a runtime dependency or build step is a design change.
