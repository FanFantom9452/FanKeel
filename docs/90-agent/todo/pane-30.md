---
label: pane
title: Pane｜遠端 chip 沒反應
description: 現在：按 Pane 的遠端 chip，Remote Control 沒有打開，畫面也沒說原因。缺什麼：$.command.run 在 session 跑 turn 時可能被拒，被拒只寫 log。不補會怎樣：使用者以為按鈕壞了，只能自己打 /remote-control。
state: watch
group: Remote Control 等官方支援
timing: if: Claude 官方支援從外部開啟目前 session 的 Remote Control
stamp: 2026-11-26
---

來源：2026-11-19 TODO 全表盤點的 build 期間，使用者回報按 Pane 的 REMOTE CONTROL 沒有用；交棒下排進收工清單，land 時記下。對象：`hooks/pane.ts:755` 的 pressRemote 與 `hooks/pane.ts:771` 的 logOnce；同一種拒絕在 title-3 的實測已見過（command.run 從 tool.call hook 被 host 拒）。
完成條件：在 Desktop 上分別於 session 閒置與跑 turn 時按 chip，各記一次結果與 debug log；被拒時 chip 顯示原因（例如「session 在跑，等它停下或打 /remote-control」），並有測試鎖住。

2026-11-26 2026-11-26 TODO 全表盤點：使用者說遠端 chip 點下去只有訊息，乾脆先不要；改成 Watch，等 Claude 官方能從外部開啟目前 session 的 RC。
