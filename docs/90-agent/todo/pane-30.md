---
label: pane
title: Pane｜遠端 chip 沒反應
description: 現在：按 Pane 的遠端 chip，Remote Control 沒有打開，畫面也沒說原因。缺什麼：$.command.run 在 session 跑 turn 時可能被拒，被拒只寫 log。不補會怎樣：使用者以為按鈕壞了，只能自己打 /remote-control。
state: watch
group: Remote Control 等官方支援
timing: if: Claude 官方支援從外部開啟目前 session 的 Remote Control
stamp: 2026-11-26
accept: 0aa41413f60627b42526ba93064ae978a71cb3cc96472c03a478f155826a2dd4
---

來源：2026-11-19 TODO 全表盤點的 build 期間，使用者回報按 Pane 的 REMOTE CONTROL 沒有用；交棒下排進收工清單，land 時記下。對象：`hooks/pane.ts:755` 的 pressRemote 與 `hooks/pane.ts:771` 的 logOnce；同一種拒絕在 title-3 的實測已見過（command.run 從 tool.call hook 被 host 拒）。

2026-11-26 2026-11-26 TODO 全表盤點：使用者說遠端 chip 點下去只有訊息，乾脆先不要；改成 Watch，等 Claude 官方能從外部開啟目前 session 的 RC。

## 要做的
- hooks/pane.ts — pressRemote 被 host 拒時，把原因交給遠端 chip 顯示，不只寫 debug log；在 Desktop 上分別於 session 閒置與跑 turn 時按 chip，各記一次結果與 debug log。
- hooks/pane-lang.ts — 加 chip 被拒時的原因字串（例如「session 在跑，等它停下或打 /remote-control」），中英各一。
- tests/pane-remote-press.test.js — 加一例：host 拒絕 command.run 時 chip 顯示原因，鎖住被拒時的畫面。

## 驗收
- measure: count-matches 等它停下 hooks/pane-lang.ts >= 1
- user: hooks/pane.ts 「Desktop 上 session 閒置與跑 turn 時各按一次遠端 chip，打開 Remote Control，或 chip 說出沒打開的原因」

## 不算完成
- skip: tests/pane-remote-press.test.js

驗收改過：2026-11-29 改成三段驗收
