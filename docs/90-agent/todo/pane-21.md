---
label: pane
title: Pane｜Desktop 實機沒點過
description: 現在：四處註解與去重鍵的瑕疵已在 task-20261115T061851 修掉，hit 層也開始送滑過與放開。 缺什麼：在真 Desktop 點過六個 tab、滑過看 hover、不同縮放下格寬對齊與長清單。 不補會怎樣：單元測試只證了訊息與畫法，實機上 move 是否送到透明 hit 層、tab 是否點了就換仍沒人看過。
state: watch
link: hooks/pane.ts
group: Remote Control 等官方支援
timing: if: Claude 官方支援從外部開啟目前 session 的 Remote Control
stamp: 2026-11-26
accept: 691d77a61e1a110d83ae518e7b3c6852e1fd449cb57d026985a34cefb406fe2d
---

來源：task-20261114T160107 的 verify 報告 .fankeel/build/task-20261114T160107/verify.md，對手找到四個輕微問題，另加沒驗過的 Desktop 實機行為。task-20261115T061851 的 B 組 plan（docs/99-archive/2026-11-15-todo-sweep-b-pane-input.md）修掉前四點：
1. 已修：hooks/pane.ts 的 ui.message 核對 e.element 是 `hit-<id>`，別的 Client 的 post 往下傳；註解改成 post 只有本 plugin 看得到。
2. 已修：hooks/pane-tabs.ts 的 down 只收左鍵（button === 'left'），另送 hover 與 up。
3. 已修：ui.message 的註解改寫，x、y 都有用到。
4. 已修：沒有 Client 的警告改用 paneClient 鍵，Svg 錯誤留在 paneSvg，不再互相蓋掉。
5. 還沒驗：真實 Desktop 裡按 tab 後畫面是否換掉、滑過時 hover 是否出現（引擎會不會把 move 送到透明 hit 層）、Open station 按下是否顯示開啟中…、不同縮放下 Client 格寬是否對齊、9 個 agent 或 38 個 tasks 的長清單要不要捲動。

2026-11-26 2026-11-26 TODO 全表盤點：和遠端 chip 是同一個點擊，跟 pane-30 一起改成 Watch。

## 要做的
- hooks/pane.ts — 在真 Desktop 點過六個 tab、滑過 hover、按 Open station、換縮放、開長清單；實機上 move 沒送到透明 hit 層、tab 點了不換或 Open station 沒顯示開啟中…時，修 ui.message 的處理
- hooks/pane-tabs.ts — 實機上 hover、down、up 對不上時修這裡；格寬在不同縮放下不對齊、9 個 agent 或 38 個 tasks 的長清單需要捲動時一併處理
- docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md — verify 親手驗過之後跑 `node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` 歸檔（task-20261119T031644 的 l-bundle Task 3 就是這一步）

## 驗收
- user: docs/90-agent/todo/pane-21.md 「Desktop 實機點過六個 tab 都切換正確，滑過看得到 hover，由 verify 親手做過」

## 不算完成
- skip: tests/pane.test.js
- skip: tests/pane-remote-press.test.js

驗收改過：2026-11-29 改成三段驗收
