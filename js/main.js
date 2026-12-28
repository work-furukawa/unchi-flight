import { BACKGROUNDS, CHARACTERS, DIFFICULTIES, OBSTACLES, VIEW, WARN_SECONDS } from './config.js';
import { World } from './game.js';
import { createStore } from './storage.js';
import { drawBackground } from './backgrounds.js';
import { drawObstacle, drawSprite } from './sprites.js';
import { setSound, setSuspended, sfx, startMusic, stopMusic, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const STEP = 1 / 120;
const COUNT_MS = 750;
const MISS_SECONDS = 1.25;
const BUTTON_GUARD_MS = 450; // 連打の勢いで結果画面のボタンを押さないための待ち時間

let backend = null;
try { backend = window.localStorage; } catch { /* 保存できない環境 */ }
const store = createStore(backend);
setSound(store.settings.sound);

// 'title' | 'countdown' | 'playing' | 'paused' | 'miss' | 'result'
let state = 'title';
let world = null;
let view = { width: 1, height: 1, scale: 1 };
let clock = 0; // 絵の動き用の時計
let idleScroll = 0;
let flapAge = 9;
let missAge = 0;
let puffs = [];
let countTimer = 0;
let missedAt = null;

// ---------- 画面サイズ ----------

function fit() {
  const w = innerWidth || 1;
  const h = innerHeight || 1;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const ratio = w / h;
  let height = VIEW.height;
  let width = height * ratio;
  if (width < VIEW.minWidth) { width = VIEW.minWidth; height = width / ratio; }
  if (width > VIEW.maxWidth) { width = VIEW.maxWidth; height = width / ratio; }

  const turned = Math.abs(width / height / (view.width / view.height) - 1) > 0.2;
  view = { width, height, scale: (w * dpr) / width };
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (world) world.resize(width, height);
  if (turned) pause();
}

// ---------- 画面の切り替え ----------

function show(next) {
  state = next;
  $('title').hidden = next !== 'title';
  $('paused').hidden = next !== 'paused';
  $('result').hidden = next !== 'result';
  $('hud').hidden = !['countdown', 'playing', 'miss'].includes(next);
  $('pause').hidden = next !== 'playing';
}

function toTitle() {
  clearTimeout(countTimer);
  stopMusic();
  world = null;
  puffs = [];
  $('count').hidden = true;
  renderLevels();
  show('title');
}

function start(difficulty) {
  unlockAudio();
  world = new World({ difficulty, obstacles: store.settings.obstacles, ...view });
  puffs = [];
  missedAt = null;
  updateHud();
  countdown();
}

function countdown() {
  document.activeElement?.blur();
  show('countdown');
  const label = $('count');
  const say = (text) => {
    label.hidden = false;
    label.textContent = text;
    label.classList.remove('pop');
    void label.offsetWidth; // アニメーションを最初からやり直す
    label.classList.add('pop');
  };
  const tick = (n) => {
    if (n > 0) {
      say(n);
      sfx.count();
      countTimer = setTimeout(tick, COUNT_MS, n - 1);
      return;
    }
    say('Start!');
    sfx.start();
    startMusic();
    show('playing');
    countTimer = setTimeout(() => { label.hidden = true; }, 600);
  };
  clearTimeout(countTimer);
  tick(3);
}

function pause() {
  if (state !== 'playing' && state !== 'countdown') return;
  clearTimeout(countTimer);
  $('count').hidden = true;
  stopMusic();
  show('paused');
  $('resume').focus({ preventScroll: true });
}

function miss() {
  missAge = 0;
  missedAt = { ...world.player };
  stopMusic();
  sfx.miss();
  show('miss');
}

function showResult() {
  const { difficulty, distance, over } = world;
  const previous = store.best(difficulty);
  const isRecord = store.submitScore(difficulty, distance);
  $('cause').textContent = over === 'fall' ? '落下！' : '衝突！';
  $('score').textContent = distance;
  $('record').textContent = isRecord ? '自己記録を更新！' : `${difficulty} の自己記録は ${previous}m`;
  $('record').classList.toggle('new', isRecord);
  if (isRecord) sfx.record();
  $('result').inert = true;
  show('result');
  setTimeout(() => {
    $('result').inert = false;
    if (state === 'result') $('retry').focus({ preventScroll: true });
  }, BUTTON_GUARD_MS);
}

function updateHud() {
  const best = store.best(world.difficulty);
  $('distance').textContent = world.distance;
  const text = !best ? world.difficulty
    : world.distance > best ? '自己記録を更新中'
    : `${world.difficulty} の自己記録 ${best}m`;
  if ($('hud-best').textContent !== text) $('hud-best').textContent = text;
}

// ---------- 操作 ----------

function flap() {
  if (state !== 'playing') return;
  unlockAudio();
  world.flap();
  sfx.flap();
  flapAge = 0;
  const { x, y } = world.player;
  for (let i = 0; i < 3; i++) {
    puffs.push({ x: x - 16 + i * 9, y: y + 24, vx: -50 - Math.random() * 60, vy: 60 + Math.random() * 60, age: 0, r: 7 + Math.random() * 6 });
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  flap();
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (state === 'playing' || state === 'countdown' || state === 'miss') {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) flap();
    } else if (e.code === 'Escape' || e.code === 'KeyP') pause();
  }
});
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  setSuspended(document.hidden);
});
// iOS では中断された音を、次の操作で復帰させる必要がある
addEventListener('pointerup', () => { if (state !== 'title') unlockAudio(); });
addEventListener('resize', fit);

$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', () => { unlockAudio(); countdown(); });
$('retry').addEventListener('click', () => start(world.difficulty));
document.querySelectorAll('.to-title').forEach((b) => b.addEventListener('click', toTitle));

function renderLevels() {
  $('levels').replaceChildren(...Object.keys(DIFFICULTIES).map((id) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level';
    button.dataset.id = id;
    const best = document.createElement('small');
    best.textContent = store.best(id) ? `${store.best(id)}m` : '記録なし';
    button.append(id, best);
    button.addEventListener('click', () => start(id));
    return button;
  }));
}

// ---------- 設定 ----------

function choice(type, name, id, label, paint) {
  const el = document.createElement('label');
  el.className = 'choice';
  const input = Object.assign(document.createElement('input'), { type, name, value: id });
  const thumb = Object.assign(document.createElement('canvas'), { width: 240, height: 180 });
  paint(thumb.getContext('2d'));
  const tick = document.createElement('span');
  tick.className = 'tick';
  tick.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
  const text = document.createElement('span');
  text.textContent = label;
  el.append(input, thumb, tick, text);
  return el;
}

function buildSettings() {
  $('characters').append(...Object.entries(CHARACTERS).map(([id, { label }]) =>
    choice('radio', 'character', id, label, (c) => {
      c.scale(1.35, 1.35);
      drawSprite(c, id, 'fly', 89, 68, { scale: view.scale });
    })));
  $('backgrounds').append(...Object.entries(BACKGROUNDS).map(([id, { label }]) =>
    choice('radio', 'background', id, label, (c) => {
      c.scale(0.4, 0.4);
      drawBackground(c, id, 600, 450, 300, 1);
    })));
  $('obstacles').append(...Object.entries(OBSTACLES).map(([id, { label }]) =>
    choice('checkbox', 'obstacle', id, label, (c) => {
      c.scale(1.7, 1.7);
      drawObstacle(c, { type: id, x: 70, y: 53, phase: 0 }, 0, view.scale);
    })));

  const dialog = $('settings');
  const boxes = [...dialog.querySelectorAll('[name=obstacle]')];
  const note = (text, warn) => {
    $('obstacle-note').textContent = text;
    $('obstacle-note').classList.toggle('warn', warn);
  };

  $('open-settings').addEventListener('click', () => {
    const { character, background, obstacles, sound } = store.settings;
    dialog.querySelectorAll('[name=background]').forEach((r) => { r.checked = r.value === background; });
    dialog.querySelectorAll('[name=character]').forEach((r) => { r.checked = r.value === character; });
    boxes.forEach((b) => { b.checked = obstacles.includes(b.value); });
    $('sound').checked = sound;
    note('いくつでも選べます', false);
    dialog.showModal();
  });

  dialog.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'character') store.saveSettings({ character: t.value });
    if (t.name === 'background') store.saveSettings({ background: t.value });
    if (t.name === 'obstacle') {
      if (!boxes.some((b) => b.checked)) {
        t.checked = true;
        note('障害物は最低1つ必要です', true);
        return;
      }
      note('いくつでも選べます', false);
      store.saveSettings({ obstacles: boxes.filter((b) => b.checked).map((b) => b.value) });
    }
    if (t.id === 'sound') {
      store.saveSettings({ sound: t.checked });
      unlockAudio();
      setSound(t.checked);
      if (t.checked) sfx.flap();
    }
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

// ---------- 進行と描画 ----------

let last = 0;
let rest = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000 || 0, 0.1);
  last = now;
  if (state !== 'paused') update(dt);
  draw();
}

function update(dt) {
  clock += dt;
  flapAge += dt;
  for (const p of puffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  puffs = puffs.filter((p) => p.age < 0.5);

  if (state === 'title') {
    if (!calm.matches) idleScroll += 90 * dt;
  } else if (state === 'playing') {
    for (rest += dt; rest >= STEP && !world.over; rest -= STEP) world.step(STEP);
    updateHud();
    if (world.over) { rest = 0; miss(); }
  } else if (state === 'miss') {
    missAge += dt;
    if (missAge >= MISS_SECONDS) showResult();
  }
}

function draw() {
  const { width, height, scale } = view;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawBackground(ctx, store.settings.background, width, height, idleScroll + (world?.scroll ?? 0), clock);
  if (!world) {
    drawSprite(ctx, store.settings.character, 'fly', width * 0.17, height * 0.86 + (calm.matches ? 0 : Math.sin(clock * 2.6) * 16), {
      rot: calm.matches ? 0 : Math.cos(clock * 2.6) * 0.16,
      sx: 1.3,
      sy: 1.3,
      scale,
    });
    return;
  }
  if (state === 'result') return; // 結果の文字に重ならないよう片付ける

  for (const o of world.obstacles) if (o.x < width + 80) drawObstacle(ctx, o, clock, scale);
  for (const p of puffs) {
    ctx.globalAlpha = 0.85 * (1 - p.age / 0.5);
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 + p.age * 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(scale);
  if (state === 'playing') world.obstacles.forEach(drawWarning);
}

function drawPlayer(scale) {
  if (state === 'miss') {
    // ぶつかったら一度はねてから、回りながら落ちる
    const t = missAge;
    drawSprite(ctx, store.settings.character, 'miss', missedAt.x - 60 * t, missedAt.y - 420 * t + 900 * t * t, { rot: -t * 7, scale });
    return;
  }
  const { x, y, vy } = world.player;
  const bob = state === 'countdown' ? Math.sin(clock * 5) * 6 : 0;
  const squash = Math.max(0, 1 - flapAge / 0.22) * 0.18;
  drawSprite(ctx, store.settings.character, flapAge < 0.2 ? 'flap' : 'fly', x, y + bob, {
    rot: Math.max(-0.3, Math.min(0.45, vy / 1100)),
    sx: 1 - squash,
    sy: 1 + squash,
    scale,
  });
}

/** まだ画面の外にいて、もうすぐ届く障害物の高さを右端に示す */
function drawWarning(o) {
  if (o.x - 40 < view.width || world.timeToPlayer(o) > WARN_SECONDS) return;
  const x = view.width - 30;
  const r = 17 + Math.sin(clock * 18) * 2;
  ctx.beginPath();
  ctx.arc(x, o.y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#d9342b';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, o.y - 8);
  ctx.lineTo(x, o.y + 1);
  ctx.moveTo(x, o.y + 8);
  ctx.lineTo(x, o.y + 8.1);
  ctx.stroke();
}

fit();
buildSettings();
toTitle();
requestAnimationFrame(frame);
