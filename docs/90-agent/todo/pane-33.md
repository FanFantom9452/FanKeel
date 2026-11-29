---
label: pane
title: Pane TODO｜其餘畫面沒畫
description: 現在：pane-todo 頁只有清單、打開一條、讀取中、讀檔展開、分組五格，讀檔那列的計數在標題下面。缺什麼：mockup 的 extreme、手機 412、空狀態、tasks 分頁底下的 notes 沒有截圖；沒有 --act 檔照著按一條與 Esc；讀檔摺疊標題沒有點線；survey-reads 沒引理由。不補會怎樣：render reviewer 只看得到五格，這些狀態壞了沒人發現。
state: decision
accept: 9402b31df5e7a92123f9d9d65bc01d6f2b31637fda11a70febc38e627f325205
---

來源：build task-20261125T080438 的 A2 task 3，render reviewer 第三輪 ship 時列為 polish 與 missing，.fankeel/render.json 的 pane-todo 頁沒有 states 鍵
要做成：render.json 加 pane-todo 的 states 與 act 步驟，頁面補 extreme、412、空狀態與 tasks 底下 notes 四格，讀檔摺疊標題畫點線（計數搬上標題要改既有測試）

2026-11-26 2026-11-26 TODO 全表盤點：pane-todo 與 pane-todo-412 的四格與 Esc 都拍到了，但 render reviewer 回 fix：305 寬側捲、終端列按鈕 328x16 不到 44、stress 時 overflow pane-todo x。原因都是固定 328 寬的 terminal-pane SVG；要縮放或寫成豁免，見 docs/90-agent/reports/2026-11-26-patrol-shots.md。條目不關。

2026-11-29 補（改寫三段時核對）：.fankeel/render.json 的 pane-todo 已有 `states.empty` 與按第一條再 Esc 的 `act`，pane-todo-412 也在；tests/pane-todo-press.test.js 寫的頁有 empty、notes、press、extreme 四格。舊完成條件「render.js --config 截出四格與 Esc 步驟」已經成立，剩下「render reviewer 回 ship」卡在 docs/90-agent/reports/2026-11-26-patrol-shots.md:22-25 的 reflow 305、tap-target 328x16、stress overflow，三項同一個原因：固定 328 寬的 terminal-pane SVG。把 SVG 縮放到 44 高的觸控目標，還是在 render.json 記成終端畫面的豁免，是設計選擇；兩條路要的驗收不同，現在寫不出一條兩邊都紅轉綠的指令，所以改 decision，由使用者選。

## 要做的
- tests/pane-todo-press.test.js — 照使用者選的路：縮放就讓頁上 open-todo 按鈕與 SVG 不再固定 328x16；豁免就在頁上註明這幾格是終端畫面
- .fankeel/render.json — 選豁免時，pane-todo 與 pane-todo-412 記下 328 寬終端畫面的豁免與理由
- hooks/pane-svg.ts — 選縮放時，Pane 圖的寬高能跟著容器縮

## 驗收
- user: docs/90-agent/todo/pane-33.md 「Pane TODO｜其餘畫面沒畫」

## 不算完成
- touch: lib/probes/a11y.js
- skip: tests/pane-todo-press.test.js

驗收改過：2026-11-29 改成三段驗收；縮放或豁免是設計選擇，寫不出紅的驗收，改 decision 讓使用者選
