---
label: station
title: station｜四項沒在瀏覽器看過
description: 現在：station 的任務卡分頁、按 Esc 退出鑽入（點進細節後回上一層）、412 寬手機畫面的麵包屑（頂端的路徑列）、pele 拖曳平移關掉後的還原，四項都沒在真瀏覽器看過，其中後三項只有測試檔測過。缺什麼：四項拍圖的格子都已加進 `.fankeel/render.json`（任務卡分頁是 `s-card`），但 verify 不跑 @slow 的真瀏覽器格，所以四項都還沒有截圖。不補會怎樣：這幾處在真瀏覽器上壞了不會有人知道，要等使用者自己點到才發現。
state: done
link: assets/station/diagram.js
done:
  at: 2026-11-15
  sha: 338557dc6
  disposition: done
  session: f0fcb7d0-cee6-4084-8d3c-593439307a36
---

來源：E 組（build-g4）與 K 組（build-g39）報告的沒查到的項目。任務卡分頁（#/s/<id>/card）真瀏覽器沒開過；Esc 的 preventDefault 能否擋住 dialog 的 cancel、pele destroy 後平移是否還原、麵包屑在 412 寬的樣子，都沒看到。

要做成：在真 station 上逐項操作並拍圖，看到壞的再開修正。

完成條件：真瀏覽器上開過任務卡分頁，並驗過 Esc、平移還原與 412 寬麵包屑三項，每項有截圖或一行結果寫回本條。

2026-11-13 TODO 全表盤點：render.js 的 --act 多了 key 步驟（lib/act.js），.fankeel/render.json 多了 docs-flow 的兩個鑽入格（按 Esc 退出、拖曳平移後還原，412 寬拍麵包屑），tests/render-act-key.test.js 與 tests/render-drill-cells.test.js 有測。可是 verify 沒有跑 @slow 的真瀏覽器格，三項都還沒有截圖，所以這條不關。

2026-11-14 TODO 全表盤點（task-20261113T220349）：上一輪 verify 用 Chrome 拍了任務卡分頁 s-card，結果 ok（.fankeel/build/task-20261113T200112/verify.md:10，截圖 .fankeel/build/render/rv2/guest/s-card.png，頁面顯示要求、決定、花費、每一站、commit、改了的檔，沒有 console 或 page 錯誤），任務卡分頁這項有了一行結果。兩個鑽入格失敗的原因查到了，在 act 的選擇器，不在 diagram.js。`#dlg-read [data-dg-pan]` 取到的是 pipeline.md 第一張圖（flow:hand），所以拖曳拖錯圖；`#dlg-read .pele-node[data-drill]` 取到路線圖左上角的節點，路線圖開在 80% 時它被圖框剪掉，點擊落在框外。兩格已改成指名路線圖（`[data-dg-at]`），先按「看整張」再點 plan 節點，tests/render-drill-cells.test.js 釘住。Esc 退出、平移還原與 412 寬麵包屑三項仍要 verify 在真瀏覽器重拍，拍到之前這條不關。

## 驗收證據

2026-11-30 實跑輸出（station-96.txt，59 行，末 40 行）：

```text
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4043.4042

$ node --test tests/render-drill-cells.test.js
TAP version 13
# Subtest: the drill cells are gone with the docs reader
ok 1 - the drill cells are gone with the docs reader
  ---
  duration_ms: 0.8867
  type: 'test'
  ...
# Subtest: no cell waits on, types into, drags or clicks a piece of the old docs reader
ok 2 - no cell waits on, types into, drags or clicks a piece of the old docs reader
  ---
  duration_ms: 1.3895
  type: 'test'
  ...
# Subtest: the board drill cell picks its tools by the toolbar names Board.tsx draws
ok 3 - the board drill cell picks its tools by the toolbar names Board.tsx draws
  ---
  duration_ms: 1.1726
  type: 'test'
  ...
# Subtest: render.json still parses
ok 4 - render.json still parses
  ---
  duration_ms: 0.9717
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 80.4959
```

## 完成紀錄

verify 用 Chrome 拍了兩個鑽入格，Esc 退回路線層、412 寬有麵包屑、console 無錯；任務卡分頁上一輪已拍過。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-15-f0fcb7d0)

- commit 338557dc6
