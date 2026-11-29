---
label: station-ui
title: 盤點五頁面｜render 沒到 ship
description: 現在：手機與 gate 頁四組 task 已落地，render 審查卻是 recapture。缺什麼：補齊缺口後重審到 ship、記 ledger。不補會怎樣：三條頁面 TODO 關不掉，plan 也封存不了。
state: blocked
group: station 重啟後重拍
timing: after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍
stamp: 2026-11-26
accept: 4750eb75217327db4399e4df73bce17645275a299f5eac1a29c929bc2c01d196
---

來源：TODO 全表盤點第五輪（task-20261124T130719，session 12404e2d）在 land 時留下。報告在 `docs/90-agent/reports/2026-11-25-todo-patrol-5.md`，verify 證據在 `docs/90-agent/records/task-20261124T130719/verify-3.md`。

沒記完成的頁面 task（功能已落地、測試通過，但 render 審查最後是 recapture，不是 ship）：
- `docs/90-agent/plans/2026-11-24-todo-patrol-5-h-mobile.md` Task 3：麥克風在沒裝 JUSSAY 時灰掉，☰ 寫出已裝或還沒裝。
- `docs/90-agent/plans/2026-11-24-todo-patrol-5-h2-mobile-states.md` Task 1：gate 面板的三格狀態（答完了、讀取中、讀不到）。
- `docs/90-agent/plans/2026-11-24-todo-patrol-5-j-gate-todos.md` Task 2、Task 3：gate 頁的 TODO 清單，點一列開 TodoPanel。完成後關「盤點 gate｜只給 md 無頁」。
- `docs/90-agent/plans/2026-11-24-todo-patrol-5-l-bundle-shoot.md` Task 1、Task 2：重建 `assets/station-v2/`，重拍並關「手機 /m 離開列｜305 寬破版」與「station 新 bundle｜沒重拍」。

verify 第三輪留下的缺口：
- 1024 寬時 f-gate-survey 還有 7 個 tap-spacing，adversary 認定是真的間距問題，但還沒判斷該改頁面還是 probe。
- 對照組不乾淨：比對用的 fankeel-dist `lib/probes/a11y.js` 少了更早的兩個過濾，所以 11 降到 0 不能全算在 `clipped()` 上。
- m-ask-multi、m-ask-flip 在 stress 下的 `m-phone` 溢出沒有基準圖，只比過名稱、沒比尺寸。
- F3 的 off 狀態（沒裝 JUSSAY 時的安裝說明）沒有實際操作過。
- `station-ui/src/components/Mobile.tsx` 的 `ScopeChip` 裡的 `<b>` 在 stress 下會被切字卻沒有 title，是舊問題。
- 正式 station（28888）的 TODO 頁一次都沒驗過。對它拍唯讀 render 被權限擋下，要使用者批准。


2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變。

2026-11-26 TODO 全表盤點（task-20261126T144538）：這條是匯總，等 station-ui-12 與 station-ui-26 收完後的同一次重拍，從 Ready 移到 Blocked。

## 要做的
- docs/90-agent/plans/2026-11-24-todo-patrol-5-h-mobile.md — f-gate-survey、m-gate-sheet、m-ask、m-ask-multi、m-session 重拍到 render reviewer 回 disposition: ship 後，Task 3 的 ledger 記完成。
- docs/90-agent/plans/2026-11-24-todo-patrol-5-h2-mobile-states.md — Task 1 的 ledger 記完成。
- docs/90-agent/plans/2026-11-24-todo-patrol-5-j-gate-todos.md — Task 2、Task 3 的 ledger 記完成。
- docs/90-agent/plans/2026-11-24-todo-patrol-5-l-bundle-shoot.md — Task 1、Task 2 的 ledger 記完成。
- station-ui/src/components/Mobile.tsx — ScopeChip 裡在 stress 下被切字的 <b> 補 title。
- lib/probes/a11y.js — 判 1024 寬 f-gate-survey 的 7 個 tap-spacing 該改頁面還是 probe；比對組補回 fankeel-dist 少的兩個過濾再比一次。
- scripts/archive.js — 上面三條（survey-8「盤點 gate｜只給 md 無頁」、station-ui-10「手機 /m 離開列｜305 寬破版」、station-ui-12「station 新 bundle｜沒重拍」）與五條 TODO（ask-4「ask 截圖｜事後查不回」、pane-21「Pane｜Desktop 實機沒點過」、pane-30「Pane｜遠端 chip 沒反應」、station-ui-21「k-ready 計畫｜第三項沒做」、station-103「station｜等版面重新設計任務」）都關掉後，跑 node scripts/archive.js docs/90-agent/plans/2026-11-24-todo-patrol-5-*.md，把這一輪剩下的 plan、notes、design 與 index 一起封存。

## 驗收
- user: docs/90-agent/todo/station-ui-24.md 「盤點五頁面｜render 沒到 ship」

## 不算完成
- skip: tests/render-a11y.test.js
- skip: tests/probe-a11y-name.test.js

驗收改過：2026-11-29 改成三段驗收

驗收改過：2026-11-29 封存那項寫出要先關掉的三條與五條 TODO 的 id 與標題
