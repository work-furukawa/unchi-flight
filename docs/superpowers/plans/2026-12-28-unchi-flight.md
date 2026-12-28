# うんち飛行 Implementation Plan

> 実行方法: superpowers:executing-plans（このセッションで直接実装）

**Goal:** 自己記録の更新を目指す横スクロールゲーム「うんち飛行」を静的サイトとして作る。

**Architecture:** ゲームの進行は DOM に依存しない `World` にまとめ、node でテストする。描画・音・画面遷移は別モジュールで、`World` を読むだけにする。

**Tech Stack:** HTML / CSS / ES modules / Canvas 2D / Web Audio / `node --test`（実行時の依存なし）

**Spec:** docs/superpowers/specs/2026-12-28-unchi-flight-design.md

## Global Constraints
- ビルド不要、相対パスのみ（GitHub Pages のサブパスで動くこと）
- 開始位置は easy 0 / normal 30 / hard 60 / super 90 / hell 120 秒
- push と公開は依頼があるまでしない

## Review Focus
- localStorage が使えない・壊れている → 初期値で遊べる
- プレイ中にタブを切り替える・画面を回転する → 一時停止し、勝手にミスにならない
- 縦画面で前方が狭い → 画面外の障害物を事前に警告する
- 障害物が壁になる → 必ず通れる隙間を残す
- 連打中にミスする → 結果画面のボタンを誤って押さない

## Tasks
- [x] 1. `js/config.js`, `js/game.js`（`speedAt(t)`, `spawnIntervalAt(t)`, `class World { step(dt); flap(); resize(W,H) }`）と `tests/game.test.js`
- [x] 2. `js/storage.js`（`loadSettings`, `saveSettings`, `loadBest`, `submitScore`）と `tests/storage.test.js`
- [x] 3. `js/sprites.js`, `js/backgrounds.js`（うんち、障害物4種、背景4種）
- [x] 4. `js/audio.js`（BGM、カウントダウン、ミス、浮く音）
- [x] 5. `index.html`, `css/style.css`, `js/main.js`（タイトル、設定、カウントダウン、プレイ、一時停止、結果）
- [x] 6. ブラウザで PC・スマホ縦・スマホ横を確認し、難易度を自動操縦で調整
