// 難易度の確認用。少し先を読んで避ける自動操縦。
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/game.js';
import { DIFFICULTIES, OBSTACLES } from '../js/config.js';

/** 全難易度で、4通りの配置のうちどれかを60秒避け続けられることを確かめる。 */
export function testSurvivable(width, height) {
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    test(`${width}x${height} ${difficulty}: 60秒避け続けられる`, () => {
      let best = 0;
      for (let seed = 1; seed <= 4 && best < 60; seed++) {
        const world = new World({ difficulty, obstacles: Object.keys(OBSTACLES), width, height, rng: seededRng(seed) });
        best = Math.max(best, autopilot(world, 60));
      }
      assert.ok(best >= 60, `${best.toFixed(1)}秒`);
    });
  }
}

export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DT = 1 / 60;
const TICKS = 7; // 約0.12秒ごとに1回判断する

/** 生き残った秒数を返す。 */
export function autopilot(world, limit, horizon = 11, beam = 24) {
  while (!world.over && world.elapsed < limit) {
    if (plan(world, horizon, beam)) world.flap();
    for (let i = 0; i < TICKS && !world.over; i++) world.step(DT);
  }
  return world.elapsed;
}

function plan(world, horizon, beam) {
  let nodes = [{ w: world.clone(), first: null }];
  let fallback = false;
  for (let d = 0; d < horizon; d++) {
    const next = [];
    for (const n of nodes) {
      for (const tap of [false, true]) {
        const w = n.w.clone();
        if (tap) w.flap();
        for (let i = 0; i < TICKS && !w.over; i++) w.step(DT);
        if (!w.over) next.push({ w, first: n.first ?? tap });
      }
    }
    if (!next.length) return fallback;
    const seen = new Set();
    next.sort((a, b) => Math.abs(a.w.player.y - a.w.height / 2) - Math.abs(b.w.player.y - b.w.height / 2));
    const unique = next.filter(({ w }) => {
      const key = `${Math.round(w.player.y / 14)}:${Math.round(w.player.vy / 90)}`;
      return !seen.has(key) && seen.add(key);
    });
    const stride = Math.max(1, unique.length / beam);
    nodes = Array.from({ length: Math.min(beam, unique.length) }, (_, i) => unique[Math.floor(i * stride)]);
    fallback = nodes[0].first;
  }
  return nodes[0].first;
}
