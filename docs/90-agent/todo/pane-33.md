---
label: pane
title: Pane TODO｜其餘畫面沒畫
description: 現在：pane-todo 頁只有清單、打開一條、讀取中、讀檔展開、分組五格，讀檔那列的計數在標題下面。缺什麼：mockup 的 extreme、手機 412、空狀態、tasks 分頁底下的 notes 沒有截圖；沒有 --act 檔照著按一條與 Esc；讀檔摺疊標題沒有點線；survey-reads 沒引理由。不補會怎樣：render reviewer 只看得到五格，這些狀態壞了沒人發現。
state: ready
---

來源：build task-20261125T080438 的 A2 task 3，render reviewer 第三輪 ship 時列為 polish 與 missing，.fankeel/render.json 的 pane-todo 頁沒有 states 鍵
要做成：render.json 加 pane-todo 的 states 與 act 步驟，頁面補 extreme、412、空狀態與 tasks 底下 notes 四格，讀檔摺疊標題畫點線（計數搬上標題要改既有測試）
完成條件：render.js --config 對 pane-todo 截出這四格與一個按下第一條再按 Esc 的步驟，render reviewer 回 ship

2026-11-26 2026-11-26 TODO 全表盤點：pane-todo 與 pane-todo-412 的四格與 Esc 都拍到了，但 render reviewer 回 fix：305 寬側捲、終端列按鈕 328x16 不到 44、stress 時 overflow pane-todo x。原因都是固定 328 寬的 terminal-pane SVG；要縮放或寫成豁免，見 docs/90-agent/reports/2026-11-26-patrol-shots.md。條目不關。
