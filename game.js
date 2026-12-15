'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins de nave ─────────────────────────────────────────────────────────────
// Puramente cosmético: silueta, colores de casco/detalle, llama del propulsor
// y estela del power-up "Velocidad". El radio de colisión (12) y la salida de
// bala (NOSE 21) no cambian entre skins.
const SKIN_KEY = 'asteroids.skin';
const SKIN_NOTICE_DURATION = 1.5;

const SKINS = [
  {
    id: 'clasica',
    name: 'Clásica',
    hull: '#ffffff',
    detail: null,
    trail: '79, 227, 255',
    flame: 'rgba(255, 130, 0, 0.85)',
    flameX: -8,
    flameHalf: 4,
    flameMin: 6,
    flameMax: 14,
    hullPath() {
      ctx.beginPath();
      ctx.moveTo(20, 0);    // nariz
      ctx.lineTo(-12, -9);  // ala izquierda
      ctx.lineTo(-7, 0);    // muesca trasera
      ctx.lineTo(-12, 9);   // ala derecha
      ctx.closePath();
    },
    detailPath: null,
  },
  {
    id: 'neon',
    name: 'Neón',
    hull: '#4fe3ff',
    detail: '#ffffff',
    trail: '79, 227, 255',
    flame: 'rgba(120, 240, 255, 0.9)',
    flameX: -7,
    flameHalf: 3,
    flameMin: 6,
    flameMax: 14,
    hullPath() {
      // Dardo afilado con alerones traseros
      ctx.beginPath();
      ctx.moveTo(22, 0);    // nariz
      ctx.lineTo(-4, -4);   // flanco
      ctx.lineTo(-12, -10); // alerón izquierdo
      ctx.lineTo(-7, 0);    // muesca trasera
      ctx.lineTo(-12, 10);  // alerón derecho
      ctx.lineTo(-4, 4);    // flanco
      ctx.closePath();
    },
    detailPath() {
      // Cabina en rombo
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(2, -3);
      ctx.lineTo(-4, 0);
      ctx.lineTo(2, 3);
      ctx.closePath();
    },
  },
  {
    id: 'dorada',
    name: 'Dorada',
    hull: '#ffd24a',
    detail: '#fff3c4',
    trail: '255, 210, 74',
    flame: 'rgba(255, 170, 0, 0.9)',
    flameX: -9,
    flameHalf: 4,
    flameMin: 6,
    flameMax: 14,
    hullPath() {
      // Flecha ancha con cola bifurcada
      ctx.beginPath();
      ctx.moveTo(18, 0);     // nariz
      ctx.lineTo(-6, -12);   // ala izquierda
      ctx.lineTo(-4, -3);    // interior
      ctx.lineTo(-12, -6);   // punta superior de la cola
      ctx.lineTo(-9, 0);     // muesca de la cola
      ctx.lineTo(-12, 6);    // punta inferior de la cola
      ctx.lineTo(-4, 3);     // interior
      ctx.lineTo(-6, 12);    // ala derecha
      ctx.closePath();
    },
    detailPath() {
      // Línea central
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-4, 0);
    },
  },
  {
    id: 'carmesi',
    name: 'Carmesí',
    hull: '#ff5470',
    detail: '#ffb3c1',
    trail: '255, 84, 112',
    flame: 'rgba(255, 80, 60, 0.9)',
    flameX: -6,
    flameHalf: 3,
    flameMin: 6,
    flameMax: 14,
    hullPath() {
      // Interceptor angular con aletas dobles
      ctx.beginPath();
      ctx.moveTo(20, 0);    // nariz
      ctx.lineTo(0, -5);    // flanco superior
      ctx.lineTo(-3, -11);  // aleta superior
      ctx.lineTo(-8, -5);   // interior
      ctx.lineTo(-6, 0);    // muesca trasera
      ctx.lineTo(-8, 5);    // interior
      ctx.lineTo(-3, 11);   // aleta inferior
      ctx.lineTo(0, 5);     // flanco inferior
      ctx.closePath();
    },
    detailPath() {
      // Cabina triangular
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(4, -2);
      ctx.lineTo(4, 2);
      ctx.closePath();
    },
  },
];

function getSkin() {
  return SKINS[skinIndex] || SKINS[0];
}

function loadSkinIndex() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const id = localStorage.getItem(SKIN_KEY);
    const i = SKINS.findIndex(s => s.id === id);
    return i >= 0 ? i : 0;
  } catch {
    return 0;
  }
}

function saveSkinIndex() {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SKIN_KEY, getSkin().id);
  } catch {
    // Sin almacenamiento disponible: la skin sigue valiendo en memoria
  }
}

function cycleSkin() {
  skinIndex = (skinIndex + 1) % SKINS.length;
  saveSkinIndex();
  skinNotice = SKIN_NOTICE_DURATION;
}

let skinIndex = loadSkinIndex();
let skinNotice = 0;

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.color = '#fff';
    this.isShootingStar = false;
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
// Asteroide especial: mucho más rápido que los normales, aparece desde un
// borde y desaparece sola a los pocos segundos. No bloquea el fin de nivel.
const STAR_MIN_LEVEL = 1;
const STAR_CHANCE    = 0.60;  // probabilidad de aparición por nivel
const STAR_TTL       = 7;     // s que permanece en pantalla
const STAR_SPEED     = 210;   // px/s (los asteroides normales van a 32–85)
const STAR_POINTS    = 200;

class ShootingStar extends Asteroid {
  constructor(x, y, angle) {
    super(x, y, 2);
    const speed = STAR_SPEED + rand(-20, 20);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl = STAR_TTL;
    this.points = STAR_POINTS;
    this.color = '#ffd24a';
    this.isShootingStar = true;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() {
    return [
      new Asteroid(this.x, this.y, 1),
      new Asteroid(this.x, this.y, 1),
    ];
  }

  draw() {
    // Parpadea en los últimos 2 s y se desvanece en el último segundo y medio
    if (this.ttl < 2 && Math.floor(this.ttl * 10) % 2 === 0) return;
    const alpha = this.ttl < 1.5 ? Math.max(0.15, this.ttl / 1.5) : 1;

    ctx.save();

    // Estela tras la estrella, alineada con su velocidad. Se omite si la
    // cola quedaría fuera del campo (el mundo es toroidal y se vería cortada)
    const mag = Math.hypot(this.vx, this.vy) || 1;
    const tx = this.x - (this.vx / mag) * 70;
    const ty = this.y - (this.vy / mag) * 70;
    if (tx >= 0 && tx <= W && ty >= 0 && ty <= H) {
      ctx.strokeStyle = `rgba(255, 210, 74, ${(0.55 * alpha).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    ctx.globalAlpha = alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.color;
    ctx.fillStyle = 'rgba(255, 210, 74, 0.25)';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
    this.trail         = [];   // últimas posiciones cuando rige "Velocidad"
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260;  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    // "Velocidad": el doble de propulsión mientras dura el efecto (5 s)
    const boost = speedTimer > 0 ? 2 : 1;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * boost * dt;
      this.vy += Math.sin(this.angle) * THRUST * boost * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);

    // Estela tras la nave mientras el efecto está activo
    if (boost > 1) {
      this.trail.unshift({ x: this.x, y: this.y, angle: this.angle });
      if (this.trail.length > 8) this.trail.pop();
    } else if (this.trail.length > 0) {
      this.trail.pop();
    }
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    // "Triple disparo": abanico de 3 balas (±8°) que viajan en línea recta
    if (tripleTimer > 0) {
      return [this.angle - TRIPLE_SPREAD, this.angle, this.angle + TRIPLE_SPREAD]
        .map(a => new Bullet(ox, oy, a));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  // Dibuja la silueta de la skin activa (usa la transformación actual)
  // (compatibilidad: delega en la skin activa)
  drawHull() {
    getSkin().hullPath();
    ctx.stroke();
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = getSkin();

    // Estela/fantasmas mientras rige "Velocidad"
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const alpha = 0.28 * (1 - i / Math.max(this.trail.length, 1));
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.strokeStyle = `rgba(${skin.trail}, ${alpha.toFixed(2)})`;
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      skin.hullPath();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = skin.hull;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    skin.hullPath();
    ctx.stroke();

    if (skin.detailPath) {
      ctx.strokeStyle = skin.detail;
      ctx.lineWidth   = 1;
      skin.detailPath();
      ctx.stroke();
    }

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(skin.flameX, -skin.flameHalf);
      ctx.lineTo(skin.flameX - rand(skin.flameMin, skin.flameMax), 0);
      ctx.lineTo(skin.flameX,  skin.flameHalf);
      ctx.strokeStyle = skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Power-ups ───────────────────────────────────────────────────────────────────
const SPEED_DURATION  = 5;     // s que dura el efecto
const SPEED_DROP_CHANCE = 0.12; // probabilidad de caída al destruir un asteroide
const SPEED_MAX_ON_FIELD = 2;  // máximo compartido de pickups de Velocidad y Triple disparo
const TRIPLE_DURATION    = 5;     // s que dura el efecto
const TRIPLE_DROP_CHANCE = 0.12;  // probabilidad de caída al destruir un asteroide
const TRIPLE_SPREAD      = 0.14;  // apertura del abanico en radianes (~8°)
const SHIELD_DURATION = 6;     // s que dura el efecto
const SHIELD_DROP_CHANCE = 0.08; // probabilidad de caída al destruir un asteroide
const SHIELD_MAX_ON_FIELD = 1; // pickups simultáneos como máximo
const SHIELD_RADIUS = 24;      // px del anillo protector
const SHIELD_FLASH  = 0.2;     // s de destello al interceptar
const POWERUP_TTL   = 12;      // s en el campo antes de desaparecer

class PowerUp {
  constructor(x, y, kind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.radius = 10;
    this.ttl = POWERUP_TTL;
    this.rot = 0;
    this.dead = false;
    this.color = '#fff';
  }

  update(dt) {
    this.rot += dt * 1.5;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  drawIcon() {}

  draw() {
    // Parpadea en los últimos 3 s a modo de aviso
    if (this.ttl < 3 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.rot) * 0.25);
    // Pulso suave de tamaño
    const s = 1 + Math.sin(this.rot * 2) * 0.12;
    ctx.scale(s, s);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    this.drawIcon();
    ctx.restore();
  }
}

class SpeedPowerUp extends PowerUp {
  constructor(x, y) {
    super(x, y, 'speed');
    this.color = '#4fe3ff';
  }

  drawIcon() {
    ctx.fillStyle = 'rgba(79, 227, 255, 0.25)';
    // Rayo vectorial
    ctx.beginPath();
    ctx.moveTo( 3, -11);
    ctx.lineTo(-5,   1);
    ctx.lineTo(-1,   1);
    ctx.lineTo(-3,  11);
    ctx.lineTo( 5,  -1);
    ctx.lineTo( 1,  -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

class ShieldPowerUp extends PowerUp {
  constructor(x, y) {
    super(x, y, 'shield');
    this.color = '#5cff8a';
  }

  drawIcon() {
    ctx.fillStyle = 'rgba(92, 255, 138, 0.25)';
    // Escudo vectorial
    ctx.beginPath();
    ctx.moveTo( 0, -10);
    ctx.lineTo( 8,  -6);
    ctx.lineTo( 7,   3);
    ctx.lineTo( 0,  10);
    ctx.lineTo(-7,   3);
    ctx.lineTo(-8,  -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

class TripleShotPowerUp extends PowerUp {
  constructor(x, y) {
    super(x, y, 'triple');
    this.color = '#ff5fd2';
  }

  drawIcon() {
    ctx.fillStyle = 'rgba(255, 95, 210, 0.35)';
    ctx.lineCap = 'round';
    // Tres trayectorias en abanico: líneas desde la base con punta rellena
    const tips = [[-6, -8], [0, -10], [6, -8]];
    for (const [tx, ty] of tips) {
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let speedTimer = 0;    // tiempo restante del power-up "Velocidad" (0 = inactivo)
let tripleTimer = 0;   // tiempo restante del power-up "Triple disparo" (0 = inactivo)
let shieldTimer = 0;   // tiempo restante del power-up "Escudo" (0 = inactivo)
let shieldFlash = 0;   // destello restante al interceptar un asteroide

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnShootingStar() {
  if (level < STAR_MIN_LEVEL) return;
  if (asteroids.some(a => a.isShootingStar)) return;
  if (Math.random() >= STAR_CHANCE) return;

  // Entra por un borde al azar y se dirige hacia el interior con un
  // ligero desvío respecto al centro (nunca hacia afuera)
  let x, y;
  switch (randInt(0, 3)) {
    case 0:  x = rand(0, W); y = 0; break;
    case 1:  x = W; y = rand(0, H); break;
    case 2:  x = rand(0, W); y = H; break;
    default: x = 0; y = rand(0, H);
  }
  const angle = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.55, 0.55);
  asteroids.push(new ShootingStar(x, y, angle));
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps    = [];
  speedTimer  = 0;
  tripleTimer = 0;
  shieldTimer = 0;
  shieldFlash = 0;
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
  spawnShootingStar();
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  // speedTimer, tripleTimer y shieldTimer se conservan: los efectos siguen entre niveles
  ship.reset();
  asteroids = [];   // descarta una estrella fugaz solitaria al cerrar el nivel
  spawnAsteroids(3 + level);
  spawnShootingStar();
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function countPowerUps(kind) {
  return powerUps.filter(p => !p.dead && p.kind === kind).length;
}

function maybeDropPowerUp(x, y) {
  // Velocidad y Triple disparo comparten una tirada excluyente y un máximo de 2 en campo
  if (countPowerUps('speed') + countPowerUps('triple') < SPEED_MAX_ON_FIELD) {
    const roll = Math.random();
    if (roll < SPEED_DROP_CHANCE)
      powerUps.push(new SpeedPowerUp(x, y));
    else if (roll < SPEED_DROP_CHANCE + TRIPLE_DROP_CHANCE)
      powerUps.push(new TripleShotPowerUp(x, y));
  }
  // El Escudo tiene tirada independiente y máximo 1 en campo
  if (countPowerUps('shield') < SHIELD_MAX_ON_FIELD && Math.random() < SHIELD_DROP_CHANCE)
    powerUps.push(new ShieldPowerUp(x, y));
}

function destroyAsteroid(a) {
  if (a.dead) return [];
  a.dead = true;
  score += a.points;
  explode(a.x, a.y, a.size * 5);
  maybeDropPowerUp(a.x, a.y);
  return a.split();
}

function killShip() {
  explode(ship.x, ship.y, 14);
  speedTimer = 0;    // "Velocidad" se pierde al morir
  tripleTimer = 0;   // "Triple disparo" se pierde al morir
  shieldTimer = 0;   // "Escudo" se pierde al morir
  shieldFlash = 0;
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (skinNotice > 0) skinNotice = Math.max(0, skinNotice - dt);
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  if (speedTimer > 0) speedTimer = Math.max(0, speedTimer - dt);
  if (tripleTimer > 0) tripleTimer = Math.max(0, tripleTimer - dt);
  if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
  if (shieldFlash > 0) shieldFlash = Math.max(0, shieldFlash - dt);

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(p => !p.dead);

  // Nave vs power-ups: recogerlos (re)inicia el efecto correspondiente
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.kind === 'shield') {
        shieldTimer = SHIELD_DURATION;
        shieldFlash = SHIELD_FLASH;
      } else if (p.kind === 'triple') {
        tripleTimer = TRIPLE_DURATION;
      } else {
        speedTimer = SPEED_DURATION;
      }
      explode(p.x, p.y, 6);
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        newAsteroids.push(...destroyAsteroid(a));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Escudo vs asteroide: el anillo intercepta aunque haya invencibilidad.
  // Los fragmentos se añaden tras comprobar la nave para que no maten el mismo frame.
  let shieldFragments = [];
  let shieldHit = false;
  if (shieldTimer > 0 && !ship.dead) {
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < SHIELD_RADIUS + a.radius * 0.82) {
        shieldFragments.push(...destroyAsteroid(a));
        shieldFlash = SHIELD_FLASH;
        shieldHit = true;
      }
    }
    if (shieldHit)
      asteroids = asteroids.filter(a => !a.dead);
  }

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  if (shieldHit)
    asteroids = asteroids.concat(shieldFragments);

  // Nivel completado (la estrella fugaz sola no bloquea el avance)
  if (!asteroids.some(a => !a.isShootingStar)) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = getSkin();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.45, 0.45);
  ctx.strokeStyle = skin.hull;
  ctx.lineWidth   = 2.6;
  ctx.lineJoin    = 'round';
  skin.hullPath();
  ctx.stroke();
  ctx.restore();
}

function drawShield() {
  if (shieldTimer <= 0 || ship.dead) return;
  const pulse = 1 + Math.sin(shieldTimer * 6) * 0.04;
  const radius = SHIELD_RADIUS * pulse;
  let alpha = 0.9;
  if (shieldTimer < 1.5 && Math.floor(shieldTimer * 8) % 2 === 0) alpha = 0.25;
  if (shieldFlash > 0) alpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.strokeStyle = `rgba(92, 255, 138, ${alpha.toFixed(2)})`;
  ctx.fillStyle = `rgba(92, 255, 138, ${(0.08 * alpha).toFixed(2)})`;
  ctx.lineWidth = shieldFlash > 0 ? 3 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  let hudY = 46;
  if (speedTimer > 0) {
    ctx.fillStyle = '#4fe3ff';
    ctx.fillText(`VELOCIDAD  ${speedTimer.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }

  if (tripleTimer > 0) {
    ctx.fillStyle = '#ff5fd2';
    ctx.fillText(`TRIPLE DISPARO  ${tripleTimer.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }

  if (shieldTimer > 0) {
    ctx.fillStyle = '#5cff8a';
    ctx.fillText(`ESCUDO  ${shieldTimer.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }

  if (skinNotice > 0) {
    const skin = getSkin();
    ctx.fillStyle = skin.hull;
    ctx.fillText(`ASPECTO  ${skin.name.toUpperCase()}`, 14, hudY);
  }
  ctx.fillStyle = '#fff';

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();
  drawShield();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
