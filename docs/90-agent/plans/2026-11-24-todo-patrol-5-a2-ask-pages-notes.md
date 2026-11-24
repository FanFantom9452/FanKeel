# A2 ask-pages — notes for the index

A2 的 plan 需要兩件不在 `## 共用介面` 裡的東西。兩件都已由 index 定案，plan 已照改。

## 1. fankeel-ask 的 skill 大小上限（tests/skill-size.test.js）— resolved

- 定案：index 的 A2 owns 加了 `tests/skill-size.test.js:27`（只改 fankeel-ask 那一行），A2 排在 C 組之後（C 改同檔的 `:20`、`:22`）。
- plan 的做法：Task 2 第 1 步先讀 `:27` 與 `wc -c skills/fankeel-ask/SKILL.md`（bb829ffeb 為 10727）；第 4 步插入兩段（plan 裡的段落量起來 3127 B）；第 5 步再量 `wc -c`、取整到下一個 100（預計 13854 → 13900），同一個 commit 把 `:27` 改成那個數，註解接上 `then the pasted-images step and the image description rule in step 1 (11-24 todo-patrol-5 A2)`。
- 「回報位元組數、不 commit」的退路已刪掉。

## 2. 每張圖的 station 網址（A1 的 `judge.js images` 輸出）— resolved

- 定案：`## 共用介面` 改成每張圖印兩行，`<絕對路徑>` 接著 `url: <stationUrl>`。
- plan 的做法：skill 寫成 `ask` 時在題目上方印每張圖的 `url:` 那一行、不印路徑（判決 108:134）；`tests/judge-page-images.test.js` 加一案斷言這句，並斷言沒有 `print each image's path`。路徑仍列進 brief 的 Paths to read。
