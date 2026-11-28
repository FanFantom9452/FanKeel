---
label: chartroom
title: chartroom｜改動還沒補回上游
description: 現在：fankeel 裡的 chartroom（排節點與連線版面的程式）副本已經比上游 Chartroom repo（77bef70）新，多了置中、lane、fork 等改動；使用者決定外部 repo 先不動，等這份用好再獨立拉出去。 缺什麼：要把 12 個檔的改動移植回上游，並改上游測試的 12 處預期、補一個 lane-fork 測試。 不補會怎樣：兩份程式一直對不上，日後把 chartroom 獨立拉出去時，上游少了這些改動，也沒有測試保護。
state: blocked
link: lib/chartroom/README.md
group: 本輪 board 改動
timing: after: fankeel 這份 chartroom 用下來確認好用，要獨立拉出去時
stamp: 2026-11-26
accept: 06a0a39d1bd74d318645d48608d5cd04f9d740b9d3fb1bee034c97742ad2d9ba
---

來源：task-20261107T230812（TODO 全表盤點 11-08 (2)）的 survey。`lib/chartroom/README.md` 寫的是從 _ext/chartroom 的 47506de 原樣複製、不可修改，但 repo 裡這份已經比上游 F:/ymlab/Latex/production/Chartroom（HEAD 77bef70）新：`lib/chartroom/core/util.js`、`lib/chartroom/geometry/lanes.js`、`lib/chartroom/geometry/measure.js` 的 BADGE_ROOM（節點兩側留給鑽入標記的寬度）、`lib/chartroom/geometry/layout.js` 的 TB 每列依最寬一列置中，以及本輪 board 的 to／lane／fork 改動，上游都沒有。使用者在 survey 定案：直接改 fankeel 這份，README 改為以這份為準，補回上游另記一條，就是這條。應成為：把上述改動移植回 Chartroom 的 src/core 與 src/geometry，讓兩份再次一致。

2026-11-09 使用者決定：外部 repo 不動，先把 fankeel 這份做好，好用才獨立拉出去。盤點時比對過：lib/chartroom 是上游 77bef70 的超集，要帶回 12 個檔（10 改、新增 core/util.js 與 geometry/lanes.js），上游測試要改 12 處預期並加 test/lane-fork.test.js。

2026-11-19 第二輪盤點：上游 Chartroom 的 HEAD 仍是 77bef70，使用者還沒說要把 chartroom 獨立拉出去；重蓋日期。

2026-11-24 第五輪盤點：上游 Chartroom 的 HEAD 仍是 77bef70（2026-10-08），使用者還沒說要把 chartroom 獨立拉出去；條件沒變，重蓋日期。

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變，重新蓋日期。

## 要做的
- lib/chartroom/README.md — 上游 Chartroom 帶著 12 個檔的改動、改好 12 處測試預期並加上 test/lane-fork.test.js，自己的 npm test（vitest run）全綠之後，這裡寫明上游對應的 commit。

## 驗收
- user: docs/90-agent/todo/chartroom-1.md 「chartroom｜改動還沒補回上游」

## 不算完成
- touch: lib/chartroom/core/util.js
- touch: lib/chartroom/geometry/lanes.js
- touch: lib/chartroom/geometry/layout.js
- skip: tests/chartroom-vendor.test.js

驗收改過：2026-11-29 改成三段驗收
