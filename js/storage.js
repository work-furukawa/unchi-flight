import { BACKGROUNDS, CHARACTERS, DIFFICULTIES, OBSTACLES } from './config.js';

const KEY = 'unchi-flight';

/** backend: localStorage と同じ形のもの。使えない場合はメモリ上だけで動く。 */
export function createStore(backend) {
  let raw = null;
  try { raw = JSON.parse(backend.getItem(KEY)); } catch { /* 読めなければ初期値を使う */ }

  const s = raw?.settings;
  const obstacles = Object.keys(OBSTACLES).filter((id) => Array.isArray(s?.obstacles) && s.obstacles.includes(id));
  const state = {
    settings: {
      character: Object.hasOwn(CHARACTERS, s?.character) ? s.character : 'unchi',
      background: Object.hasOwn(BACKGROUNDS, s?.background) ? s.background : 'sky',
      obstacles: obstacles.length ? obstacles : Object.keys(OBSTACLES),
      sound: typeof s?.sound === 'boolean' ? s.sound : true,
    },
    best: {},
  };
  for (const id of Object.keys(DIFFICULTIES)) {
    const v = raw?.best?.[id];
    state.best[id] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }

  const save = () => {
    try { backend.setItem(KEY, JSON.stringify(state)); } catch { /* 保存できなくても遊べる */ }
  };

  return {
    get settings() { return state.settings; },
    saveSettings(next) { state.settings = { ...state.settings, ...next }; save(); },
    best: (difficulty) => state.best[difficulty],
    /** 記録を更新したら true */
    submitScore(difficulty, distance) {
      if (distance <= state.best[difficulty]) return false;
      state.best[difficulty] = distance;
      save();
      return true;
    },
  };
}
