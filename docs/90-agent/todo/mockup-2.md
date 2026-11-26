---
label: mockup
title: mockup 比對｜沒有 script
description: 現在：mockup 和真畫面只靠 agent 看截圖比。 缺什麼：逐塊比可點元素的 script。 不補會怎樣：點不開這種錯又會過 verify。
state: done
done:
  at: 2026-11-26
  sha: 1078e57c3
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：plan stage, task-20261125T124742, agents/fankeel-render-reviewer.md:72-104。2026-11-25 design-2 的 Pane mockup 每個本輪 TODO 列都能開（每列 data-open），真 Pane 卻有 25 of 30 列按不開（pane-35），verify 照過，因為它拍的是餵 fixture 資料的產生頁。render reviewer 只靠 agent 用眼睛填 data-block × role 表，比的是區塊在不在，不比每列做什麼。使用者在 plan stage 問「我們要怎麼驗證 MOCKUP 和 最後結果是一樣的」，並選定這輪就做 Pane 與 station。
要做成：新增 scripts/mockup-match.js，讀 mockup html 每個 data-block 與其中可按的元素（data-action、data-open）；用真資料畫真畫面（Pane 用真 survey.md 經 parseSurvey 與 Pane 列建構器；station 頁用 render.js 的 live DOM），逐塊比對，不符時印 <block> row <n>: mockup pressable, real not 並非零結束。verify 與 render reviewer 的 brief 都要跑它。
完成條件：拿 design-2 的 mockup 和這次 task-20261125T124742 的真 survey.md 跑 mockup-match，修 pane-35 前印出缺 press 的列並非零結束，修後零結束；station gate 頁同樣跑一次。

## 完成紀錄

mockup 比對有 script，早已落地，這輪盤點確認後關檔。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 1078e57c3
