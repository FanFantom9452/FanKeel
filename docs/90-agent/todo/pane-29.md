---
label: pane
title: Pane｜main 列多餘
description: 現在：Pane 的 main 列顯示 main · Opus 5.5 · 長度 · ctx · 費用。缺什麼：Claude Desktop 聊天已顯示 model，Pane 不必再寫。不補會怎樣：Pane 多佔一行、與桌面重複。
state: ready
---

來源：build 期間使用者新指示，PANE 顯示的 MAIN . OPUS 5.5 不用寫，因為 CLAUDE DESKTOP CHAT 會顯示。對象：`hooks/pane-status.ts:340` 起的 main 列與 pane 測試斷言，沒有任何群組擁有 hooks/pane*。
完成條件：Pane 不再顯示 main 列的 model 名稱，相關測試更新並通過。

（2026-11-19 session 9ee11437 的 TODO 全表盤點 build 中提出；這輪的計畫沒有一組擁有 Pane 的程式，所以只記不做。）
