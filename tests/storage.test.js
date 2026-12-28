import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/storage.js';

const fake = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};
const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };

test('記録は難易度別に、更新したときだけ残る', () => {
  const b = fake();
  const s = createStore(b);
  assert.equal(s.submitScore('easy', 120), true);
  assert.equal(s.submitScore('easy', 80), false);
  assert.equal(s.submitScore('easy', 120), false);
  assert.equal(s.best('hell'), 0);
  assert.equal(createStore(b).best('easy'), 120);
});

test('設定が保存される', () => {
  const b = fake();
  const settings = { character: 'devil', background: 'space', obstacles: ['ufo'], sound: false };
  createStore(b).saveSettings(settings);
  assert.deepEqual(createStore(b).settings, settings);
});

test('壊れた保存データは初期値に戻す', () => {
  for (const v of ['{', 'null', '3', '{"settings":{"character":"x","background":"x","obstacles":[],"sound":"a"},"best":{"easy":"NaN"}}']) {
    const s = createStore(fake({ 'unchi-flight': v }));
    assert.equal(s.settings.character, 'unchi');
    assert.equal(s.settings.background, 'sky');
    assert.equal(s.settings.obstacles.length, 4);
    assert.equal(s.settings.sound, true);
    assert.equal(s.best('easy'), 0);
  }
});

test('うんちを選べるようになる前の保存データも引き継ぐ', () => {
  const old = '{"settings":{"background":"sea","obstacles":["bird"],"sound":false},"best":{"easy":99}}';
  const s = createStore(fake({ 'unchi-flight': old }));
  assert.deepEqual(s.settings, { character: 'unchi', background: 'sea', obstacles: ['bird'], sound: false });
  assert.equal(s.best('easy'), 99);
});

test('保存できない環境でも、その回の間は記録を覚える', () => {
  const s = createStore(broken);
  assert.equal(s.submitScore('easy', 50), true);
  assert.equal(s.best('easy'), 50);
});
