// ゲーム内の絵。すべて「茶色の太い線 + 白いフチ」のシール風で、どの背景でも見分けられるようにする。
const INK = '#3b1d0f';
const TAU = Math.PI * 2;

const shape = (c, fill, draw, line = 4) => {
  c.beginPath();
  draw(c);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
};
const curve = (c, width, draw, color = INK) => {
  c.beginPath();
  draw(c);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
};
const oval = (x, y, rx, ry = rx, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU);

/** うんち本体。mood は 'fly' / 'flap' / 'miss' */
function body(c, mood, { fill, shine, eye = INK }) {
  shape(c, fill, (c) => {
    c.moveTo(-4, -34);
    c.bezierCurveTo(12, -34, 17, -22, 11, -15);
    c.bezierCurveTo(25, -14, 27, -1, 19, 4);
    c.bezierCurveTo(36, 6, 36, 27, 19, 27);
    c.lineTo(-19, 27);
    c.bezierCurveTo(-36, 27, -36, 6, -19, 4);
    c.bezierCurveTo(-27, -2, -24, -14, -11, -15);
    c.bezierCurveTo(-3, -17, 0, -25, -4, -34);
  });
  // 巻きの段と、つや
  curve(c, 3, (c) => { c.moveTo(-9, -14); c.quadraticCurveTo(0, -10, 10, -15); });
  curve(c, 5, (c) => { c.moveTo(-24, 15); c.quadraticCurveTo(-23, 11, -18, 10); }, shine);
  curve(c, 4, (c) => { c.moveTo(-17, -4); c.quadraticCurveTo(-15, -8, -11, -9); }, shine);

  if (mood === 'miss') {
    for (const x of [-6, 13]) {
      curve(c, 3.5, (c) => { c.moveTo(x - 4, 1); c.lineTo(x + 4, 9); c.moveTo(x + 4, 1); c.lineTo(x - 4, 9); });
    }
    curve(c, 3.5, (c) => { c.moveTo(-3, 19); c.quadraticCurveTo(0, 14, 3, 18); c.quadraticCurveTo(6, 21, 10, 17); });
    return;
  }
  for (const x of [-6, 13]) {
    shape(c, '#fff', oval(x, 4, 6.5, 8), 2.5);
    shape(c, eye, oval(x + 2, mood === 'flap' ? 1.5 : 5, 3, 4), 0);
  }
  if (mood === 'flap') shape(c, '#e4483f', oval(4, 18, 4, 5), 2.5);
  else curve(c, 3.5, (c) => { c.moveTo(-2, 16); c.quadraticCurveTo(4, 22, 10, 16); });
}

const unchi = (c, mood) => body(c, mood, { fill: '#9a5527', shine: '#d99a5e' });

/** 左右対称に描く */
const mirrored = (c, draw) => {
  for (const side of [1, -1]) { c.save(); c.scale(side, 1); draw(c); c.restore(); }
};

function angel(c, mood) {
  mirrored(c, (c) => {
    c.translate(20, 6);
    c.rotate(mood === 'flap' ? 0.5 : -0.25); // 浮くときに羽ばたく
    shape(c, '#ffffff', (c) => {
      c.moveTo(0, -6);
      c.bezierCurveTo(8, -26, 28, -30, 42, -24);
      c.quadraticCurveTo(44, -12, 34, -8);
      c.quadraticCurveTo(36, 2, 25, 4);
      c.quadraticCurveTo(24, 12, 0, 10);
    });
    curve(c, 2.5, (c) => { c.moveTo(34, -8); c.lineTo(23, -10); c.moveTo(25, 4); c.lineTo(15, 0); }, '#9fb8cf');
  });
  body(c, mood, { fill: '#c98a55', shine: '#f3cfa2' });
  curve(c, 10, oval(-1, -46, 17, 5));
  curve(c, 4.5, oval(-1, -46, 17, 5), '#ffd83d');
}

function devil(c, mood) {
  // しっぽ
  const tail = (c) => { c.moveTo(-22, 22); c.bezierCurveTo(-44, 32, -34, 4, -50, 8); };
  curve(c, 9, tail);
  curve(c, 3, tail, '#d9342b');
  shape(c, '#d9342b', (c) => { c.moveTo(-46, -3); c.lineTo(-62, 8); c.lineTo(-46, 18); }, 3.5);
  mirrored(c, (c) => {
    c.translate(20, 4);
    c.rotate(mood === 'flap' ? 0.5 : -0.2);
    shape(c, '#7a2bbf', (c) => {
      c.moveTo(0, -4);
      c.quadraticCurveTo(14, -26, 38, -30);
      c.quadraticCurveTo(34, -14, 38, 0);
      c.quadraticCurveTo(28, -6, 22, 5);
      c.quadraticCurveTo(12, -1, 0, 8);
    });
  });
  mirrored(c, (c) => shape(c, '#d9342b', (c) => {
    c.moveTo(9, -20); c.quadraticCurveTo(25, -22, 23, -42); c.quadraticCurveTo(34, -22, 17, -10);
  }));
  body(c, mood, { fill: '#6b3040', shine: '#b8677a', eye: '#c01f1f' });
  if (mood === 'miss') return;
  // つり上がった眉と、きば
  curve(c, 4, (c) => { c.moveTo(-15, -8); c.lineTo(-1, -2); c.moveTo(22, -8); c.lineTo(8, -2); });
  if (mood === 'fly') shape(c, '#fff', (c) => { c.moveTo(5, 19); c.lineTo(10, 17); c.lineTo(9, 24); }, 1.5);
}

function balloon(c, mood) {
  // ひもと結び目。本体は少し上げて描く
  const string = (c) => { c.moveTo(0, 28); c.bezierCurveTo(-12, 40, 12, 48, -2, 62); };
  curve(c, 3.5, string);
  c.translate(0, -8);
  shape(c, '#e8609a', (c) => { c.moveTo(0, 28); c.lineTo(9, 40); c.lineTo(-9, 40); });
  body(c, mood, { fill: '#ff8fbd', shine: '#ffd9e8' });
  // ゴムのつや
  shape(c, '#ffffff', oval(5, -25, 3, 5, -0.5), 0);
  shape(c, '#ffffff', oval(-25, 12, 3.5, 6, 0.4), 0);
}

function paper(c) {
  shape(c, '#ffffff', oval(0, 0, 28));
  curve(c, 2, (c) => c.arc(0, 0, 21, 0.4, 5.2), '#b9c6d3');
  curve(c, 2, (c) => c.arc(0, 0, 16, 2.5, 7.2), '#b9c6d3');
  shape(c, '#e3b57c', oval(0, 0, 10));
  shape(c, INK, oval(0, 0, 5), 0);
  // めくれた端
  shape(c, '#ffffff', (c) => { c.moveTo(27, -4); c.quadraticCurveTo(38, 8, 32, 25); c.lineTo(19, 21); });
}

function bird(c, frame) {
  shape(c, '#e23f5b', (c) => { c.moveTo(22, -6); c.lineTo(38, -12); c.lineTo(35, 0); c.lineTo(39, 9); c.lineTo(20, 8); });
  shape(c, '#ff6b81', oval(0, 2, 27, 21));
  shape(c, '#ffe3e0', oval(-7, 11, 14, 9), 0);
  shape(c, '#ffc531', (c) => { c.moveTo(-23, -3); c.lineTo(-42, 4); c.lineTo(-23, 10); });
  shape(c, '#fff', oval(-13, -5, 7.5), 2.5);
  shape(c, INK, oval(-15, -4, 3.5), 0);
  curve(c, 4, (c) => { c.moveTo(-21, -15); c.lineTo(-8, -12); });
  const tip = frame ? 26 : -30;
  shape(c, '#e23f5b', (c) => { c.moveTo(-2, 0); c.quadraticCurveTo(6, tip, 28, tip); c.quadraticCurveTo(26, 2, 14, 4); });
}

function missile(c, frame) {
  const len = frame ? 60 : 50;
  shape(c, '#ff7b1f', (c) => { c.moveTo(26, -10); c.quadraticCurveTo(44, -10, len, 0); c.quadraticCurveTo(44, 10, 26, 10); });
  shape(c, '#ffe14d', oval(32, 0, 8, 5), 0);
  shape(c, '#d9342b', (c) => { c.moveTo(12, -12); c.lineTo(32, -25); c.lineTo(28, 0); c.lineTo(32, 25); c.lineTo(12, 12); });
  shape(c, '#dfe8ef', (c) => {
    c.moveTo(28, -14); c.lineTo(-20, -14); c.quadraticCurveTo(-38, -10, -44, 0);
    c.quadraticCurveTo(-38, 10, -20, 14); c.lineTo(28, 14);
  });
  shape(c, '#d9342b', (c) => { c.moveTo(-22, -14); c.quadraticCurveTo(-38, -10, -44, 0); c.quadraticCurveTo(-38, 10, -22, 14); });
  shape(c, '#55c3f2', oval(0, 0, 6), 3);
}

function ufo(c, frame) {
  shape(c, '#b9f3ff', (c) => { c.moveTo(-19, 0); c.bezierCurveTo(-20, -34, 20, -34, 19, 0); });
  shape(c, '#5fd068', oval(0, -8, 9, 10), 3);
  shape(c, INK, oval(-4, -9, 2.5, 3.5), 0);
  shape(c, INK, oval(4, -9, 2.5, 3.5), 0);
  shape(c, '#9b6bff', oval(0, 7, 40, 14));
  curve(c, 3, (c) => c.ellipse(0, 1, 26, 6, 0, 0.3, Math.PI - 0.3));
  [-24, -8, 8, 24].forEach((x, i) => {
    shape(c, (i + frame) % 2 ? '#ffe14d' : '#ff8fc7', oval(x, x % 24 ? 13 : 10, 4), 2);
  });
}

const DRAW = { unchi, angel, devil, balloon, paper, bird, missile, ufo };
const SIZE = 164;
let cache = new Map();
let cacheScale = 0;

/** 絵を1枚の画像にして使い回す。frame は動きのコマ、または 'fly' / 'flap' / 'miss'。 */
export function sprite(name, frame, scale) {
  if (scale !== cacheScale) { cache = new Map(); cacheScale = scale; }
  const key = `${name}:${frame}`;
  if (cache.has(key)) return cache.get(key);

  const px = Math.ceil(SIZE * scale);
  const make = () => Object.assign(document.createElement('canvas'), { width: px, height: px });
  const art = make();
  const c = art.getContext('2d');
  c.setTransform(px / SIZE, 0, 0, px / SIZE, px / 2, px / 2);
  c.lineJoin = c.lineCap = 'round';
  DRAW[name](c, frame);

  const rim = make();
  const r = rim.getContext('2d');
  r.drawImage(art, 0, 0);
  r.globalCompositeOperation = 'source-in';
  r.fillStyle = '#fff';
  r.fillRect(0, 0, px, px);

  const out = make();
  const o = out.getContext('2d');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    o.drawImage(rim, Math.cos(a) * 4 * scale, Math.sin(a) * 4 * scale);
  }
  o.drawImage(art, 0, 0);
  cache.set(key, out);
  return out;
}

export function drawSprite(ctx, name, frame, x, y, { rot = 0, sx = 1, sy = 1, scale }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(sprite(name, frame, scale), -SIZE / 2, -SIZE / 2, SIZE, SIZE);
  ctx.restore();
}

export function drawObstacle(ctx, o, time, scale) {
  const opts = { scale };
  let frame = 0;
  if (o.type === 'paper') opts.rot = -time * 2.4 + o.phase;
  if (o.type === 'bird') frame = Math.floor(time * 7 + o.phase) % 2;
  if (o.type === 'missile') frame = Math.floor(time * 14) % 2;
  if (o.type === 'ufo') { frame = Math.floor(time * 4) % 2; opts.rot = Math.sin(time * 2 + o.phase) * 0.12; }
  drawSprite(ctx, o.type, frame, o.x, o.y, opts);
}
