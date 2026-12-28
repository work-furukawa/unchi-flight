import test from 'node:test';
import assert from 'node:assert/strict';
import { World, speedAt, spawnIntervalAt } from '../js/game.js';
import { DIFFICULTIES, OBSTACLES, SPEED, PLAYER } from '../js/config.js';
import { seededRng } from './autopilot.js';

const DT = 1 / 120;
const ALL = Object.keys(OBSTACLES);
const world = (o = {}) =>
  new World({ difficulty: 'easy', obstacles: ALL, width: 1000, height: 600, rng: seededRng(1), ...o });
const run = (w, sec) => { for (let i = 0; i < sec / DT && !w.over; i++) w.step(DT); };

test('各難易度は1つ下の難易度の30秒後の速さで始まる', () => {
  const ids = Object.keys(DIFFICULTIES);
  assert.deepEqual(ids, ['easy', 'normal', 'hard', 'super', 'hell']);
  for (let i = 1; i < ids.length; i++) {
    const lower = world({ difficulty: ids[i - 1] });
    lower.elapsed = 30;
    assert.equal(world({ difficulty: ids[i] }).speed, lower.speed);
  }
});

test('速さと障害物の数は時間とともに増え、上限で止まる', () => {
  assert.ok(speedAt(60) > speedAt(0));
  assert.ok(spawnIntervalAt(60) < spawnIntervalAt(0));
  assert.equal(speedAt(1e6), SPEED.max);
  assert.ok(spawnIntervalAt(1e6) > 0);
});

test('何もしないと落下してミスになる', () => {
  const w = world();
  run(w, 5);
  assert.equal(w.over, 'fall');
});

test('タップで浮き、連打するほど高く上がる', () => {
  const rise = (taps) => {
    const w = world();
    w.player.vy = 0;
    const y0 = w.player.y;
    let top = y0;
    for (let i = 0; i < 100; i++) {
      if (i % 12 === 0 && i / 12 < taps) w.flap();
      w.step(DT);
      top = Math.min(top, w.player.y);
    }
    return y0 - top;
  };
  assert.ok(rise(1) > 30);
  assert.ok(rise(3) > rise(1) + 30);
});

test('画面上端では止まるだけでミスにならない', () => {
  const w = world({ obstacles: ['paper'] });
  w.spawnTimer = 1e9;
  for (let i = 0; i < 400; i++) { if (i % 6 === 0) w.flap(); w.step(DT); }
  assert.equal(w.over, null);
  assert.ok(w.player.y >= PLAYER.radius);
});

test('障害物に当たるとミスになり、以後は進まない', () => {
  const w = world();
  w.addObstacle('paper', w.player.y, w.player.x + 20);
  w.step(DT);
  assert.equal(w.over, 'hit');
  const d = w.distance;
  w.step(DT);
  assert.equal(w.distance, d);
});

test('選んだ障害物だけが出る', () => {
  const w = world({ obstacles: ['bird'], difficulty: 'hell' });
  const seen = new Set();
  for (let i = 0; i < 20 / DT; i++) {
    w.player.y = 300; w.player.vy = 0; w.over = null;
    w.step(DT);
    w.obstacles.forEach((o) => seen.add(o.type));
  }
  assert.deepEqual([...seen], ['bird']);
});

test('画面サイズが変わっても、うんちと障害物の位置関係を保つ', () => {
  const w = world();
  w.addObstacle('paper', 300, w.player.x + 400);
  w.resize(520, 1100);
  assert.ok(Math.abs(w.obstacles[0].x - w.player.x - 400) < 1e-9);
  assert.ok(Math.abs(w.player.y / 1100 - w.obstacles[0].baseY / 1100) < 0.2);
  assert.equal(w.over, null);
});
