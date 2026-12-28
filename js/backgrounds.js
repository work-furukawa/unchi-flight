// 背景。障害物より目立たないよう、線は描かず面だけで表す。
const TAU = Math.PI * 2;

/** 0〜1 の、番号ごとに決まった値 */
const hash = (i, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** 横に無限に続く並び。speed はスクロールに対する流れる速さ。 */
function repeat(w, scroll, speed, spacing, margin, draw) {
  const offset = scroll * speed;
  const last = Math.floor((offset + w + margin) / spacing);
  for (let i = Math.floor((offset - margin) / spacing); i <= last; i++) draw(i * spacing - offset, i);
}

function gradient(c, w, h, stops) {
  const g = c.createLinearGradient(0, 0, 0, h);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

const disc = (c, x, y, r, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};

function cloud(c, x, y, s, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, r] of [[-46, 4, 22], [-18, -12, 30], [18, -6, 26], [46, 6, 20]]) {
    c.moveTo(x + (dx + r) * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  c.roundRect(x - 66 * s, y + 2 * s, 130 * s, 24 * s, 12 * s);
  c.fill();
}

function clouds(c, w, h, scroll, { speed, spacing, size, top, range, color, salt }) {
  repeat(w, scroll, speed, spacing, 140 * size, (x, i) => {
    cloud(c, x + hash(i, salt) * spacing * 0.5, h * (top + hash(i, salt + 1) * range), size * (0.7 + hash(i, salt + 2) * 0.6), color);
  });
}

/** 波打つ稜線を下まで塗る */
function ridge(c, w, h, offset, y, waves, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 12; x += 12) {
    c.lineTo(x, waves.reduce((sum, [amp, len]) => sum + amp * Math.sin((x + offset) / len), y));
  }
  c.lineTo(w + 12, h);
  c.fill();
}

function sky(c, w, h, scroll) {
  gradient(c, w, h, [[0, '#2a9fe8'], [0.65, '#8fd8fb'], [1, '#d9f4ff']]);
  disc(c, w * 0.8, h * 0.16, 62, '#ffe98a');
  disc(c, w * 0.8, h * 0.16, 46, '#ffd83d');
  clouds(c, w, h, scroll, { speed: 0.12, spacing: 230, size: 0.6, top: 0.08, range: 0.6, color: '#c3e9fd', salt: 1 });
  clouds(c, w, h, scroll, { speed: 0.3, spacing: 380, size: 1.1, top: 0.12, range: 0.65, color: '#ecf9ff', salt: 5 });
  clouds(c, w, h, scroll, { speed: 0.55, spacing: 170, size: 1.5, top: 0.97, range: 0.05, color: '#ffffff', salt: 9 });
}

function sea(c, w, h, scroll, t) {
  const line = h - Math.min(h * 0.27, 210);
  gradient(c, w, line, [[0, '#1fa3d8'], [0.7, '#9be4ee'], [1, '#fff0c2']]);
  disc(c, w * 0.74, line - 70, 40, '#ffc94a');
  clouds(c, w, line, scroll, { speed: 0.1, spacing: 330, size: 0.8, top: 0.1, range: 0.4, color: '#e6fafd', salt: 3 });
  // 島
  repeat(w, scroll, 0.16, 760, 160, (x, i) => {
    const px = x + hash(i, 4) * 300;
    c.fillStyle = '#58b98a';
    c.beginPath(); c.ellipse(px, line + 4, 120, 46 + hash(i, 5) * 34, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#7fd0a0';
    c.beginPath(); c.ellipse(px + 80, line + 4, 70, 26, 0, Math.PI, TAU); c.fill();
  });
  c.fillStyle = '#1f8fc4';
  c.fillRect(0, line, w, h - line);
  // 帆船
  repeat(w, scroll, 0.3, 940, 100, (x, i) => {
    const px = x + 420 + hash(i, 7) * 260;
    const py = line + 22 + Math.sin(t * 1.4 + i) * 3;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(px, py - 62); c.lineTo(px + 34, py - 10); c.lineTo(px, py - 10); c.fill();
    c.fillStyle = '#ffd6c2';
    c.beginPath(); c.moveTo(px - 5, py - 50); c.lineTo(px - 28, py - 10); c.lineTo(px - 5, py - 10); c.fill();
    c.fillStyle = '#b5563a';
    c.beginPath(); c.moveTo(px - 36, py - 5); c.lineTo(px + 42, py - 5); c.lineTo(px + 26, py + 14); c.lineTo(px - 24, py + 14); c.fill();
  });
  const depth = h - line;
  ridge(c, w, h, scroll * 0.4 + t * 12, line + depth * 0.26, [[5, 26]], '#2aa5d6');
  ridge(c, w, h, scroll * 0.65 - t * 14, line + depth * 0.52, [[7, 34]], '#1a83bd');
  ridge(c, w, h, scroll + t * 16, line + depth * 0.8, [[9, 42]], '#126a9f');
}

function trees(c, w, h, scroll, { speed, spacing, size, base, dark, light, salt }) {
  repeat(w, scroll, speed, spacing, 90 * size, (x, i) => {
    const s = size * (0.75 + hash(i, salt) * 0.6);
    const px = x + hash(i, salt + 1) * spacing * 0.4;
    if (hash(i, salt + 2) < 0.6) {
      for (const [k, color] of [[0, dark], [1, light], [2, dark]]) {
        const y = base - k * 30 * s;
        const half = (40 - k * 9) * s;
        c.fillStyle = color;
        c.beginPath(); c.moveTo(px - half, y); c.lineTo(px, y - 58 * s); c.lineTo(px + half, y); c.fill();
      }
    } else {
      disc(c, px, base - 44 * s, 38 * s, dark);
      disc(c, px - 8 * s, base - 54 * s, 24 * s, light);
    }
  });
}

function forest(c, w, h, scroll) {
  const g = Math.min(h * 0.24, 200);
  gradient(c, w, h, [[0, '#4bb3d9'], [0.6, '#c9efd9'], [1, '#e8f7c8']]);
  disc(c, w * 0.22, h * 0.15, 38, '#fff3b0');
  clouds(c, w, h, scroll, { speed: 0.12, spacing: 360, size: 0.8, top: 0.08, range: 0.35, color: '#f1fbf8', salt: 11 });
  ridge(c, w, h, scroll * 0.15, h - g * 1.25, [[34, 120], [16, 47]], '#a3d9b8');
  ridge(c, w, h, scroll * 0.28, h - g * 0.9, [[24, 95], [10, 38]], '#74bf8e');
  ridge(c, w, h, scroll * 0.5, h - g * 0.5, [[8, 70]], '#3f9a63');
  trees(c, w, h, scroll, { speed: 0.5, spacing: 62, size: 0.75, base: h - g * 0.42, dark: '#348a57', light: '#4aa66c', salt: 21 });
  ridge(c, w, h, scroll * 0.85, h - g * 0.2, [[6, 60]], '#1f6b45');
  trees(c, w, h, scroll, { speed: 0.85, spacing: 84, size: 1.05, base: h - g * 0.08, dark: '#1b6040', light: '#2b7d52', salt: 31 });
}

function space(c, w, h, scroll, t) {
  gradient(c, w, h, [[0, '#17123f'], [0.6, '#38237a'], [1, '#6a3a9c']]);
  for (const [speed, spacing, r, salt] of [[0.04, 17, 1.4, 41], [0.1, 43, 2.4, 51]]) {
    repeat(w, scroll, speed, spacing, 10, (x, i) => {
      c.globalAlpha = 0.55 + 0.4 * Math.sin(t * 2 + i * 2.1);
      disc(c, x, hash(i, salt) * h, r, i % 5 ? '#ffffff' : '#ffe98a');
    });
  }
  c.globalAlpha = 1;
  // 惑星
  repeat(w, scroll, 0.14, 620, 120, (x, i) => {
    const px = x + hash(i, 61) * 260;
    const py = h * (0.12 + hash(i, 62) * 0.5);
    const r = 26 + hash(i, 63) * 30;
    const [base, shade] = [['#5b62c9', '#4a4fb0'], ['#8a4fb8', '#743f9f'], ['#3f7fb5', '#336b9b']][Math.floor(hash(i, 64) * 3)];
    disc(c, px, py, r, base);
    c.save();
    c.beginPath(); c.arc(px, py, r, 0, TAU); c.clip();
    c.fillStyle = shade;
    c.fillRect(px - r, py - r * 0.1, r * 2, r * 0.3);
    c.fillRect(px - r, py + r * 0.45, r * 2, r * 0.2);
    c.restore();
    if (i % 2) {
      c.strokeStyle = '#a98fe0';
      c.lineWidth = 6;
      c.beginPath(); c.ellipse(px, py, r * 1.7, r * 0.45, -0.3, -0.35, Math.PI + 0.35); c.stroke();
    }
  });
  // 月面
  const g = Math.min(h * 0.13, 95);
  ridge(c, w, h, scroll * 0.7, h - g, [[12, 130], [5, 41]], '#8d80bd');
  repeat(w, scroll, 0.7, 210, 60, (x, i) => {
    c.fillStyle = '#7568a6';
    c.beginPath(); c.ellipse(x + hash(i, 71) * 90, h - g * 0.42, 24 + hash(i, 72) * 22, 9, 0, 0, TAU); c.fill();
  });
}

const DRAW = { sky, sea, forest, space };

export function drawBackground(ctx, id, width, height, scroll, time) {
  DRAW[id](ctx, width, height, scroll, time);
}
