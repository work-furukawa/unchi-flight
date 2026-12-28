import { DIFFICULTIES, OBSTACLES, PLAYER, SPAWN, SPEED, UNITS_PER_METER } from './config.js';

export const speedAt = (sec) => Math.min(SPEED.max, SPEED.base + SPEED.perSec * sec);
export const spawnIntervalAt = (sec) => Math.max(SPAWN.min, SPAWN.base * Math.exp(-sec / SPAWN.decay));

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const playerX = (width) => clamp(width * 0.2, 100, 220);
const verticalReach = (type) => {
  const { amp, hits } = OBSTACLES[type];
  return amp + Math.max(...hits.map(([, y, r]) => Math.abs(y) + r));
};

/** 1プレイ分の状態。画面や音には触らない。 */
export class World {
  constructor({ difficulty, obstacles, width, height, rng = Math.random }) {
    this.difficulty = difficulty;
    this.types = obstacles;
    this.width = width;
    this.height = height;
    this.rng = rng;
    this.elapsed = 0;
    this.scroll = 0;
    this.spawnTimer = SPAWN.firstDelay;
    this.obstacles = [];
    this.over = null; // null | 'hit' | 'fall'
    this.player = { x: playerX(width), y: height * 0.45, vy: -200 };
  }

  get curveTime() { return DIFFICULTIES[this.difficulty].startAt + this.elapsed; }
  get speed() { return speedAt(this.curveTime); }
  get distance() { return Math.floor(this.scroll / UNITS_PER_METER); }

  flap() {
    if (this.over) return;
    const p = this.player;
    p.vy = Math.max(-PLAYER.maxRise, Math.min(p.vy, 0) * PLAYER.flapCarry - PLAYER.flapBase);
  }

  step(dt) {
    if (this.over) return;
    this.elapsed += dt;
    const { speed, player: p } = this;
    this.scroll += speed * dt;

    p.vy = Math.min(PLAYER.maxFall, p.vy + PLAYER.gravity * dt);
    p.y += p.vy * dt;
    if (p.y < PLAYER.radius) {
      p.y = PLAYER.radius;
      p.vy = Math.max(0, p.vy);
    }

    for (const o of this.obstacles) {
      const def = OBSTACLES[o.type];
      o.age += dt;
      o.x -= speed * def.speed * dt;
      o.y = o.baseY + def.amp * Math.sin(o.phase + o.age * def.freq * Math.PI * 2);
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -80);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawn();
      // 縦に長い画面では、混み具合が同じになるように数を増やす
      const interval = spawnIntervalAt(this.curveTime) * (600 / this.height);
      this.spawnTimer += interval * (0.75 + this.rng() * 0.5);
    }

    if (p.y > this.height - PLAYER.radius) this.over = 'fall';
    else if (this.obstacles.some((o) => this.touches(o))) this.over = 'hit';
  }

  touches(o) {
    const { x, y } = this.player;
    return OBSTACLES[o.type].hits.some(([hx, hy, r]) => Math.hypot(o.x + hx - x, o.y + hy - y) < r + PLAYER.radius);
  }

  /** 障害物がうんちに届くまでの秒数 */
  timeToPlayer(o) {
    return (o.x - this.player.x) / (this.speed * OBSTACLES[o.type].speed);
  }

  addObstacle(type, y, x) {
    const o = { type, x, y, baseY: y, age: 0, phase: this.rng() * Math.PI * 2 };
    this.obstacles.push(o);
    return o;
  }

  spawn() {
    const type = this.types[Math.floor(this.rng() * this.types.length)];
    const x = Math.max(this.width + 80, this.player.x + this.speed * OBSTACLES[type].speed * SPAWN.minNotice);
    const reach = verticalReach(type);
    const lo = reach;
    const hi = this.height - reach;
    for (let tries = 0; tries < 8; tries++) {
      const y = this.rng() < SPAWN.aimed
        ? clamp(this.player.y + (this.rng() - 0.5) * 80, lo, hi)
        : lo + this.rng() * (hi - lo);
      if (this.leavesGap(type, x, y)) {
        this.addObstacle(type, y, x);
        return;
      }
    }
  }

  /** ほぼ同時に届く障害物と合わせても、通れる隙間が残るか */
  leavesGap(type, x, y) {
    const eta = this.timeToPlayer({ type, x });
    const blocked = this.obstacles
      .filter((o) => Math.abs(this.timeToPlayer(o) - eta) < 0.45)
      .concat({ type, baseY: y })
      .map((o) => [o.baseY - verticalReach(o.type), o.baseY + verticalReach(o.type)])
      .sort((a, b) => a[0] - b[0]);
    let edge = 0;
    for (const [top, bottom] of blocked) {
      if (top - edge >= SPAWN.minGap) return true;
      edge = Math.max(edge, bottom);
    }
    return this.height - edge >= SPAWN.minGap;
  }

  resize(width, height) {
    const dx = playerX(width) - this.player.x;
    const ky = height / this.height;
    this.width = width;
    this.height = height;
    this.player.x += dx;
    this.player.y *= ky;
    for (const o of this.obstacles) {
      o.x += dx;
      o.baseY *= ky;
      o.y = o.baseY + OBSTACLES[o.type].amp * Math.sin(o.phase + o.age * OBSTACLES[o.type].freq * Math.PI * 2);
    }
  }

  /** 先読み用の複製。新しい障害物は出さない。 */
  clone() {
    const w = Object.create(World.prototype);
    Object.assign(w, this, {
      player: { ...this.player },
      obstacles: this.obstacles.map((o) => ({ ...o })),
      spawnTimer: Infinity,
    });
    return w;
  }
}
