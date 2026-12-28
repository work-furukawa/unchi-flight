// 音はすべてその場で合成する。音声ファイルは使わない。
const BPM = 132;
const STEP = 60 / BPM / 2; // 八分音符
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// 8小節のくり返し。0 は休み。
const MELODY = [
  72, 0, 76, 79, 0, 76, 79, 0, 81, 0, 79, 76, 0, 72, 74, 0,
  77, 0, 81, 84, 0, 81, 77, 0, 79, 0, 76, 72, 74, 0, 0, 0,
  72, 0, 76, 79, 0, 76, 79, 0, 81, 0, 84, 81, 0, 79, 76, 0,
  77, 76, 74, 0, 79, 77, 74, 0, 72, 0, 67, 0, 72, 0, 0, 0,
];
const BASS = [48, 45, 41, 48, 48, 45, 43, 48];

let ctx = null;
let master = null;
let music = null;
let noise = null;
let enabled = true;
let timer = 0;
let step = 0;
let nextAt = 0;

/** ブラウザの制限により、音はユーザーの操作の中で初めて鳴らせるようになる。 */
export function unlockAudio() {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.8 : 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
}

export function setSound(on) {
  enabled = on;
  if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.02);
}

export function setSuspended(hidden) {
  if (ctx) (hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
}

function tone({ type = 'square', from, to = from, at = ctx.currentTime, dur, vol, out = master, attack = 0.008 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(vol, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function hiss({ at = ctx.currentTime, dur, vol, freq, type = 'bandpass', out = master }) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noise;
  filter.type = type;
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(gain).connect(out);
  src.start(at, Math.random() * 0.4, dur);
}

export const sfx = {
  flap() {
    if (!ctx) return;
    tone({ type: 'sine', from: 260, to: 560, dur: 0.15, vol: 0.3 });
    hiss({ dur: 0.13, vol: 0.12, freq: 900 });
  },
  count() {
    if (ctx) tone({ type: 'triangle', from: hz(72), dur: 0.22, vol: 0.45 });
  },
  start() {
    if (!ctx) return;
    [72, 76, 84].forEach((n) => tone({ from: hz(n), dur: 0.5, vol: 0.11 }));
  },
  miss() {
    if (!ctx) return;
    const t = ctx.currentTime;
    hiss({ dur: 0.18, vol: 0.5, freq: 500, type: 'lowpass' });
    tone({ from: 620, to: 90, dur: 0.6, vol: 0.16, at: t + 0.05 });
    // 最後に「ぷぅ」
    tone({ type: 'sawtooth', from: 105, to: 62, dur: 0.4, vol: 0.3, at: t + 0.68, attack: 0.03 });
  },
  record() {
    if (!ctx) return;
    [72, 76, 79, 84].forEach((n, i) => tone({ from: hz(n), dur: 0.28, vol: 0.12, at: ctx.currentTime + i * 0.1 }));
  },
};

function schedule() {
  // 裏に回るなどで大きく遅れたら、たまった分を一気に鳴らさず仕切り直す
  if (nextAt < ctx.currentTime - 0.2) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.15) {
    const i = step % MELODY.length;
    const root = BASS[Math.floor(i / 8)];
    if (MELODY[i]) tone({ from: hz(MELODY[i]), dur: STEP * 1.5, vol: 0.055, at: nextAt, out: music });
    if (i % 2 === 0) tone({ type: 'triangle', from: hz(root + (i % 4 ? 7 : 0)), dur: STEP * 1.3, vol: 0.2, at: nextAt, out: music });
    else hiss({ dur: 0.04, vol: 0.05, freq: 7000, type: 'highpass', at: nextAt, out: music });
    nextAt += STEP;
    step++;
  }
}

export function startMusic() {
  if (!ctx) return;
  stopMusic();
  music = ctx.createGain();
  music.connect(master);
  step = 0;
  nextAt = ctx.currentTime + 0.05;
  timer = setInterval(schedule, 40);
  schedule();
}

export function stopMusic() {
  clearInterval(timer);
  if (music) music.disconnect();
  music = null;
}
