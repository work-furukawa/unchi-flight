// 難しさと手触りの調整はこのファイルだけで行えます。
// 長さの単位は「ゲーム内の長さ」。横画面では画面の高さが 600 です。

/** startAt: 共通の難易度曲線を何秒目から始めるか */
export const DIFFICULTIES = {
  easy: { startAt: 0 },
  normal: { startAt: 30 },
  hard: { startAt: 60 },
  super: { startAt: 90 },
  hell: { startAt: 120 },
};

/** スクロールの速さ（毎秒）: base + perSec × 秒。max で頭打ち */
export const SPEED = { base: 190, perSec: 1.7, max: 540 };

/** 障害物の出る間隔（秒）: base から decay 秒ごとに約 1/2.7 になる。min で頭打ち */
export const SPAWN = {
  base: 1.6,
  decay: 135,
  min: 0.42,
  firstDelay: 1, // 開始から最初の障害物が出るまで
  aimed: 0.35, // うんちの高さを狙って出る割合
  minGap: 170, // 同時に来る障害物の間に必ず残す隙間
  minNotice: 1.9, // 出現からうんちに届くまでの最短秒数
};

export const PLAYER = {
  radius: 20, // 当たり判定。見た目より少し小さい
  gravity: 820,
  flapBase: 290, // 1回のタップで上がる勢い
  flapCarry: 0.4, // 連打したとき、上向きの勢いを引き継ぐ割合
  maxRise: 460,
  maxFall: 520,
};

/**
 * speed: スクロールに対する倍率 / amp, freq: 上下の揺れ幅と毎秒の回数
 * hits: 当たり判定の円 [x, y, 半径]
 */
export const OBSTACLES = {
  paper: { label: 'トイレット\u200bペーパー', speed: 1, amp: 0, freq: 0, hits: [[0, 0, 25]] },
  bird: { label: '鳥', speed: 1.15, amp: 30, freq: 0.9, hits: [[-6, 2, 19], [12, 4, 15]] },
  missile: { label: 'ミサイル', speed: 1.65, amp: 0, freq: 0, hits: [[-26, 0, 12], [-6, 0, 14], [14, 0, 14]] },
  ufo: { label: 'UFO', speed: 0.9, amp: 75, freq: 0.32, hits: [[-24, 6, 13], [0, 0, 23], [24, 6, 13]] },
};

/** 操作するうんち。違うのは見た目だけで、動きと当たり判定は同じ */
export const CHARACTERS = {
  unchi: { label: 'うんち' },
  angel: { label: '天使' },
  devil: { label: '悪魔' },
  balloon: { label: '風船' },
};

export const BACKGROUNDS = {
  sky: { label: '空' },
  sea: { label: '海の上' },
  forest: { label: '森の上' },
  space: { label: '宇宙' },
};

/** 何単位で 1m とするか */
export const UNITS_PER_METER = 20;

/** 画面: 高さの基準と、縦画面でも確保する横幅、横長画面での上限 */
export const VIEW = { height: 600, minWidth: 520, maxWidth: 1500 };

/** 画面外の障害物を、うんちに届く何秒前から警告するか */
export const WARN_SECONDS = 1.7;
