# うんち飛行

タップでふわっと浮いて、障害物を避けながらどこまで飛べるかに挑む一人用の web ゲームです。

**▶ 遊ぶ: https://work-furukawa.github.io/unchi-flight/**

| <img src="assets/icon-pc.svg" width="72" alt=""> | <img src="assets/icon-phone.svg" width="72" alt=""> |
|:---:|:---:|
| PC | スマホ |

PCでもスマホでも、ブラウザだけで遊べます。インストールは不要です。

## 遊び方

- 操作: タップ / クリック / スペースキー（一時停止は P か Esc）
- 記録と設定は、遊んでいるブラウザの中に保存されます

## 手元で動かす

```sh
npm start   # http://localhost:8000
npm test
```

ビルドは不要で、このフォルダをそのまま配信できます。

## 難しさの調整

速さ、障害物の数、浮き方などの数値は `js/config.js` にまとめています。
変更後に `npm test` を実行すると、全難易度が避け続けられる難しさかを自動操縦で確かめます。

## 使用素材

- フォント: [Potta One](https://github.com/go108go/Potta)（SIL Open Font License 1.1、`assets/potta-one-OFL.txt`）。使う文字だけを抜き出しています。画面の文言を増やしたときは、フォントにない文字が標準の書体で表示されます
