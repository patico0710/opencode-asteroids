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
// Distancia por el camino más corto en el espacio toroidal
const wrapDist = (a, b) => {
  const dx = wrap(a.x - b.x + W / 2, W) - W / 2;
  const dy = wrap(a.y - b.y + H / 2, H) - H / 2;
  return Math.hypot(dx, dy);
};
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins de la nave ──────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids.skin';

const SHIP_SKINS = [
  {
    id: 'clasica',
    name: 'Clásica',
    thrusters: [{ x: -8, y: 0, size: 1 }],
    draw(ctx) {
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
    }
  },
  {
    id: 'interceptor',
    name: 'Interceptor',
    thrusters: [
      { x: -9, y: -4, size: 0.65 },
      { x: -9, y:  4, size: 0.65 },
    ],
    draw(ctx) {
      ctx.strokeStyle = '#7dffb2';
      ctx.beginPath();
      ctx.moveTo( 20,   0);
      ctx.lineTo(  0,  -4);
      ctx.lineTo(-11, -11);
      ctx.lineTo( -8,  -2);
      ctx.lineTo(-14,   0);
      ctx.lineTo( -8,   2);
      ctx.lineTo(-11,  11);
      ctx.lineTo(  0,   4);
      ctx.closePath();
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.lineWidth *= 0.7;
      ctx.beginPath();
      ctx.moveTo( 11, 0);
      ctx.lineTo( -3, 0);
      ctx.stroke();
      ctx.restore();
    }
  },
  {
    id: 'cometa',
    name: 'Cometa',
    thrusters: [
      { x: -12, y: -5, size: 0.55 },
      { x: -12, y:  5, size: 0.55 },
    ],
    draw(ctx) {
      ctx.strokeStyle = '#ff9de2';
      ctx.beginPath();
      ctx.moveTo( 20,   0);
      ctx.lineTo( -3,  -4);
      ctx.lineTo( -9, -12);
      ctx.lineTo( -6,  -3);
      ctx.lineTo(-14,  -5);
      ctx.lineTo(-10,   0);
      ctx.lineTo(-14,   5);
      ctx.lineTo( -6,   3);
      ctx.lineTo( -9,  12);
      ctx.lineTo( -3,   4);
      ctx.closePath();
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.lineWidth *= 0.7;
      ctx.beginPath();
      ctx.moveTo( 7,  0);
      ctx.lineTo( 2, -2);
      ctx.lineTo(-1,  0);
      ctx.lineTo( 2,  2);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  },
  {
    // Nave morada: el doble de grande que la clásica y otorga el doble de puntos.
    id: 'morada',
    name: 'Morada',
    scale: 2,
    scoreMultiplier: 2,
    thrusters: [{ x: -8, y: 0, size: 1 }],
    draw(ctx) {
      ctx.strokeStyle = '#b56bff';
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
    }
  },
];

let currentSkinIndex = 0;
let currentSkin = SHIP_SKINS[0];

function currentSkinScale() {
  return currentSkin.scale || 1;
}

function currentScoreMultiplier() {
  return currentSkin.scoreMultiplier || 1;
}

function drawSkinShape(skin, scale = 1, lineWidth = 1.5) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineWidth = lineWidth / scale;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  skin.draw(ctx);
  ctx.restore();
}

function drawThrusters(skin, boosting, scale = 1) {
  ctx.save();
  ctx.strokeStyle = boosting ? 'rgba(0,255,255,0.9)' : 'rgba(255,130,0,0.85)';
  ctx.lineWidth = 1.5 * scale;
  ctx.lineCap = 'round';
  for (const t of skin.thrusters) {
    const tx = t.x * scale;
    const ty = t.y * scale;
    const ts = t.size * scale;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 4 * ts);
    ctx.lineTo(tx - rand(6, 14) * ts, ty);
    ctx.lineTo(tx, ty + 4 * ts);
    ctx.stroke();
  }
  ctx.restore();
}

function selectSkin(index) {
  if (index < 0 || index >= SHIP_SKINS.length || index === currentSkinIndex) return;
  currentSkinIndex = index;
  currentSkin = SHIP_SKINS[index];
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, currentSkin.id);
  } catch (e) {
    // localStorage puede no estar disponible (file://, modo privado, etc.)
  }
}

function loadSelectedSkin() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    const index = SHIP_SKINS.findIndex(s => s.id === saved);
    if (index !== -1) {
      currentSkinIndex = index;
      currentSkin = SHIP_SKINS[index];
    }
  } catch (e) {
    // Sin persistencia: se usa la skin Clásica.
  }
}

// ── Bullet ────────────────────────────────────────────────────────────────────
const PLAYER_BULLET_SPEED = 520;
const ENEMY_BULLET_SPEED  = 230;
const ENEMY_BULLET_COLOR  = '#ff8a7a';

class Bullet {
  constructor(x, y, angle, owner = 'player') {
    this.x = x;
    this.y = y;
    this.owner = owner;
    const enemy = owner === 'enemy';
    const speed = enemy ? ENEMY_BULLET_SPEED : PLAYER_BULLET_SPEED;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl    = enemy ? 4.5 : 1.1;
    this.radius = enemy ? 3 : 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    if (this.owner === 'enemy') {
      // Halo + núcleo para distinguir el proyectil enemigo
      ctx.fillStyle = 'rgba(255, 138, 122, 0.25)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ENEMY_BULLET_COLOR;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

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
const FUGAZ_SPEED_MULT = 2.5;     // multiplicador de velocidad de la Estrella Fugaz
const FUGAZ_TTL = 6;              // segundos que dura la Estrella Fugaz
const FUGAZ_POINTS = 200;         // puntos al destruir una Estrella Fugaz

class Asteroid {
  constructor(x, y, size = 3, fugaz = false, angle = null) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;
    this.fugaz = fugaz;
    this.ttl = fugaz ? FUGAZ_TTL : Infinity;

    const dir = angle === null ? rand(0, Math.PI * 2) : angle;
    const baseSpeed = SPEEDS[size] + rand(-15, 15);
    const speed = fugaz ? baseSpeed * FUGAZ_SPEED_MULT : baseSpeed;
    this.vx = Math.cos(dir) * speed;
    this.vy = Math.sin(dir) * speed;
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
    if (this.fugaz) {
      this.ttl -= dt;
      if (this.ttl <= 0) this.dead = true;
    }
  }

  split() {
    if (this.fugaz || this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    if (this.fugaz) { this.drawFugaz(); return; }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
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

  drawFugaz() {
    // Parpadeo en el último segundo antes de desaparecer
    if (this.ttl < 1 && Math.floor(this.ttl * 10) % 2 === 0) return;

    const speed = Math.hypot(this.vx, this.vy) || 1;
    const ux = this.vx / speed;
    const uy = this.vy / speed;

    // Estela
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 77, 0.5)';
    ctx.lineWidth   = 3;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - ux * 36, this.y - uy * 36);
    ctx.stroke();
    ctx.restore();

    // Cuerpo irregular amarillo-naranja
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#ffd24d';
    ctx.fillStyle   = 'rgba(255, 210, 77, 0.25)';
    ctx.lineWidth   = 2;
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

// ── OVNI enemigo ─────────────────────────────────────────────────────────────
const ENEMY_RADIUS   = 15;
const ENEMY_POINTS   = 150;
const ENEMY_COLOR    = '#ff8a7a';
const ENEMY_RGB      = '255,138,122';

class Enemy {
  constructor() {
    this.dir     = Math.random() < 0.5 ? 1 : -1;
    this.radius  = ENEMY_RADIUS;
    this.baseY   = rand(80, H - 80);
    this.x       = this.dir === 1 ? -this.radius - 18 : W + this.radius + 18;
    this.y       = this.baseY;
    this.vx      = this.dir * rand(62, 78);
    this.age     = 0;
    this.phase   = rand(0, Math.PI * 2);
    this.fireTimer = rand(0.8, 1.4);
    this.dead    = false;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y = this.baseY + Math.sin(this.age * 1.8 + this.phase) * 22;
    this.fireTimer -= dt;

    const MARGIN = this.radius + 18;
    if ((this.dir === 1 && this.x > W + MARGIN) ||
        (this.dir === -1 && this.x < -MARGIN)) {
      this.dead = true;
    }
  }

  tryShoot(target) {
    if (this.dead || this.fireTimer > 0) return [];
    if (this.x < 0 || this.x > W) return [];

    this.fireTimer = rand(1.4, 2.1);
    // Apunta a la nave por el camino más corto en el espacio toroidal
    const dx = wrap(target.x - this.x + W / 2, W) - W / 2;
    const dy = wrap(target.y - this.y + H / 2, H) - H / 2;
    const angle = Math.atan2(dy, dx) + rand(-0.14, 0.14);
    return [new Bullet(this.x, this.y, angle, 'enemy')];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = ENEMY_COLOR;
    ctx.fillStyle   = 'rgba(255, 138, 122, 0.15)';
    ctx.lineWidth   = 1.8;
    ctx.lineJoin    = 'round';

    // Cúpula
    ctx.beginPath();
    ctx.arc(0, -1, 8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Casco principal
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Luces
    ctx.fillStyle = ENEMY_COLOR;
    for (const lx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.arc(lx, 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ── Escudo ───────────────────────────────────────────────────────────────────
const SHIELD_RADIUS = 26;
const SHIELD_COLOR  = '#7dff6b';

// El escudo escala con el tamaño de la skin activa.
function shieldRadius() {
  return SHIELD_RADIUS * currentSkinScale();
}
const SHIELD_RGB    = '125,255,107';

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  // El radio de colisión escala con el tamaño de la skin activa.
  get radius() { return 12 * currentSkinScale(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;  // segundos restantes de velocidad x2
    this.tripleShot    = 0;  // segundos restantes de triple shot
    this.shield        = 0;  // segundos restantes de escudo
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shield        > 0) this.shield        = Math.max(0, this.shield - dt);

    const ROT   = 3.5;   // rad/s
    const baseThrust = 260;  // px/s²
    const THRUST = baseThrust * (this.speedBoost > 0 ? 2 : 1);
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const scale = currentSkinScale();
    const NOSE = 21 * scale;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      // Ráfaga de 3 balas en la misma línea, escalonadas hacia atrás
      const GAP = 22 * scale;
      return [0, 1, 2].map(i => new Bullet(
        ox - Math.cos(this.angle) * GAP * i,
        oy - Math.sin(this.angle) * GAP * i,
        this.angle
      ));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const boosting = this.speedBoost > 0;
    const triple   = this.tripleShot > 0;
    const scale    = currentSkinScale();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    if (triple) {
      ctx.shadowColor = '#e05cff';
      ctx.shadowBlur = 12 * scale;
    } else if (boosting) {
      ctx.shadowColor = '#0ff';
      ctx.shadowBlur = 12 * scale;
    }
    drawSkinShape(currentSkin, scale, 1.5 * scale);
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      drawThrusters(currentSkin, boosting, scale);
    }

    ctx.restore();
  }

  drawShield() {
    if (this.dead || this.shield <= 0) return;

    // Parpadeo suave durante el último segundo
    const pulse = 1 + Math.sin(Date.now() / 140) * 0.04;
    const alpha = this.shield < 1
      ? 0.4 + 0.5 * Math.abs(Math.sin(this.shield * Math.PI * 6))
      : 0.9;

    const R = shieldRadius();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = SHIELD_COLOR;
    ctx.fillStyle   = 'rgba(125, 255, 107, 0.08)';
    ctx.lineWidth   = 2;

    ctx.beginPath();
    ctx.arc(0, 0, R * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.4;
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R * pulse - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y, rgb = '255,255,255') {
    this.x  = x;
    this.y  = y;
    this.rgb = rgb;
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
    ctx.strokeStyle = `rgba(${this.rgb},${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── PowerUp ─────────────────────────────────────────────────────────────────────
const POWERUP_TYPES = {
  speed:  { color: '#0ff',       duration: 5 }, // cian, dura 5 segundos
  shield: { color: SHIELD_COLOR, duration: 8 }, // verde, dura 8 segundos
  triple: { color: '#e05cff',    duration: 5 }  // magenta, dura 5 segundos
};

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x    = x;
    this.y    = y;
    this.type = type;
    const info = POWERUP_TYPES[type];
    this.color   = info.color;
    this.radius  = 7;
    this.dead    = false;
    this.ttl     = 12; // segundos antes de desaparecer si no se recoge

    const angle = rand(0, Math.PI * 2);
    const speed = rand(25, 50);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rot = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-1.5, 1.5);
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const pulse = 1 + Math.sin(Date.now() / 120) * 0.3;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.color;
    ctx.fillStyle   = this.color;
    ctx.lineWidth   = 2;
    ctx.lineJoin    = 'round';
    ctx.globalAlpha = 0.95;

    // Diamante giratorio
    ctx.beginPath();
    ctx.moveTo(0, -this.radius * pulse);
    ctx.lineTo(this.radius * pulse, 0);
    ctx.lineTo(0, this.radius * pulse);
    ctx.lineTo(-this.radius * pulse, 0);
    ctx.closePath();
    ctx.stroke();

    // Núcleo brillante
    ctx.beginPath();
    ctx.moveTo(0, -this.radius * pulse * 0.45);
    ctx.lineTo(this.radius * pulse * 0.45, 0);
    ctx.lineTo(0, this.radius * pulse * 0.45);
    ctx.lineTo(-this.radius * pulse * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps, enemies;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer, powerUpTimer, fugazTimer, enemyTimer;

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

function spawnPowerUp(type = null) {
  const SAFE_DIST = 100;
  let x, y;
  do {
    x = rand(0, W);
    y = rand(0, H);
  } while (Math.hypot(x - ship.x, y - ship.y) < SAFE_DIST);
  if (type === null) {
    const types = Object.keys(POWERUP_TYPES);
    type = types[randInt(0, types.length - 1)];
  }
  powerUps.push(new PowerUp(x, y, type));
}

function spawnFugaz() {
  // Solo una Estrella Fugaz activa a la vez
  if (asteroids.some(a => a.fugaz)) return;

  const size = randInt(1, 2);
  let x, y, dir;
  do {
    const edge = randInt(0, 3);
    if (edge === 0) {        // borde izquierdo → derecha
      x = 0; y = rand(0, H); dir = rand(-0.6, 0.6);
    } else if (edge === 1) { // borde derecho → izquierda
      x = W; y = rand(0, H); dir = Math.PI + rand(-0.6, 0.6);
    } else if (edge === 2) { // borde superior → abajo
      x = rand(0, W); y = 0; dir = Math.PI / 2 + rand(-0.6, 0.6);
    } else {                 // borde inferior → arriba
      x = rand(0, W); y = H; dir = -Math.PI / 2 + rand(-0.6, 0.6);
    }
  } while (Math.hypot(x - ship.x, y - ship.y) < 120);

  asteroids.push(new Asteroid(x, y, size, true, dir));
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  enemies   = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  powerUpTimer = 8; // primer power-up a los 8 s
  fugazTimer   = rand(10, 16); // primera Estrella Fugaz
  enemyTimer   = rand(8, 12);  // primer OVNI
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  enemies   = [];
  asteroids = asteroids.filter(a => !a.fugaz);
  enemyTimer = rand(10, 16);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8, rgb = '255,255,255') {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y, rgb));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.shield = 0;
  lives--;
  // El OVNI y sus proyectiles desaparecen al morir la nave
  enemies = [];
  bullets = bullets.filter(b => b.owner !== 'enemy');
  enemyTimer = rand(10, 16);
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Cambiar de skin en cualquier estado (jugando, reapareciendo o game over)
  for (let i = 0; i < SHIP_SKINS.length; i++) {
    const topRow = pressed(`Digit${i + 1}`);
    const numpad = pressed(`Numpad${i + 1}`);
    if (topRow || numpad) selectSkin(i);
  }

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

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));
  enemies.forEach(e => e.update(dt));

  // Disparos del OVNI
  for (const e of enemies) {
    if (!e.dead) bullets.push(...e.tryShoot(ship));
  }

  // Aparición periódica de power-ups (Velocidad, Escudo o Triple Shot, al azar)
  powerUpTimer -= dt;
  if (powerUpTimer <= 0) {
    spawnPowerUp();
    powerUpTimer = rand(15, 25);
  }

  // Aparición periódica de la Estrella Fugaz
  fugazTimer -= dt;
  if (fugazTimer <= 0) {
    spawnFugaz();
    fugazTimer = rand(12, 20);
  }

  // Aparición periódica del OVNI (solo uno activo a la vez)
  enemyTimer -= dt;
  if (enemyTimer <= 0 && enemies.length === 0) {
    enemies.push(new Enemy());
    enemyTimer = rand(16, 24);
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(p => !p.dead);
  enemies   = enemies.filter(e => !e.dead);

  // Bala del jugador vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    if (b.owner !== 'player') continue;
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += (a.fugaz ? FUGAZ_POINTS : POINTS[a.size]) * currentScoreMultiplier();
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);

  // Bala del jugador vs OVNI
  for (const b of bullets) {
    if (b.dead || b.owner !== 'player') continue;
    for (const e of enemies) {
      if (!e.dead && dist(b, e) < e.radius + b.radius) {
        b.dead = true;
        e.dead = true;
        score += ENEMY_POINTS * currentScoreMultiplier();
        explode(e.x, e.y, 12, ENEMY_RGB);
        break;
      }
    }
  }
  enemies = enemies.filter(e => !e.dead);

  // Proyectiles enemigos vs escudo / nave
  for (const b of bullets) {
    if (b.dead || b.owner !== 'enemy') continue;
    const d = wrapDist(b, ship);
    if (ship.shield > 0 && d < shieldRadius() + b.radius) {
      b.dead = true;
      explode(b.x, b.y, 5, SHIELD_RGB);
    } else if (!ship.dead && ship.invincible <= 0 && d < ship.radius + b.radius) {
      b.dead = true;
      killShip();
      break;
    }
  }
  bullets = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (!ship.dead && ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  // Nave vs power-up
  if (!ship.dead) {
    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        const info = POWERUP_TYPES[p.type];
        if (p.type === 'speed') ship.speedBoost = info.duration;
        else if (p.type === 'shield') ship.shield = info.duration;
        else if (p.type === 'triple') ship.tripleShot = info.duration;
        explode(p.x, p.y, 6);
      }
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Nivel completado (las Estrellas Fugaces no cuentan)
  if (!ship.dead && asteroids.every(a => a.fugaz)) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  drawSkinShape(currentSkin, 0.48, 1.2);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let hudY = 48;
  if (ship.speedBoost > 0) {
    ctx.fillStyle = '#0ff';
    ctx.textAlign = 'left';
    ctx.fillText(`VELOCIDAD x2  ${Math.max(0, ship.speedBoost).toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship.shield > 0) {
    ctx.fillStyle = SHIELD_COLOR;
    ctx.textAlign = 'left';
    ctx.fillText(`ESCUDO  ${Math.max(0, ship.shield).toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship.tripleShot > 0) {
    ctx.fillStyle = '#e05cff';
    ctx.textAlign = 'left';
    ctx.fillText(`TRIPLE SHOT  ${Math.max(0, ship.tripleShot).toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (currentScoreMultiplier() > 1) {
    ctx.fillStyle = '#b56bff';
    ctx.textAlign = 'left';
    ctx.fillText(`PUNTOS x${currentScoreMultiplier()}`, 14, hudY);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `SKIN ${currentSkinIndex + 1}/${SHIP_SKINS.length} · ${currentSkin.name.toUpperCase()}  [1-${SHIP_SKINS.length}]`,
    14,
    H - 14
  );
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
  enemies.forEach(e => e.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.drawShield();
  ship.draw();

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

loadSelectedSkin();
initGame();
requestAnimationFrame(loop);
