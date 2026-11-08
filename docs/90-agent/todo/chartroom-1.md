---
label: chartroom
title: chartroom 改動補回上游
description: fankeel 的 lib/chartroom 比上游 Chartroom（77bef70）新，要補回去讓兩份一致
state: blocked
link: lib/chartroom/README.md
group: 本輪 board 改動
timing: after: 本輪 board 改動 land
stamp: 2026-11-08
---

來源：task-20261107T230812（TODO 全表盤點 11-08 (2)）的 survey。`lib/chartroom/README.md` 寫的是從 _ext/chartroom 的 47506de 原樣複製、不可修改，但 repo 裡這份已經比上游 F:/ymlab/Latex/production/Chartroom（HEAD 77bef70）新：`lib/chartroom/core/util.js`、`lib/chartroom/geometry/lanes.js`、`lib/chartroom/geometry/measure.js` 的 BADGE_ROOM（節點兩側留給鑽入標記的寬度）、`lib/chartroom/geometry/layout.js` 的 TB 每列依最寬一列置中，以及本輪 board 的 to／lane／fork 改動，上游都沒有。使用者在 survey 定案：直接改 fankeel 這份，README 改為以這份為準，補回上游另記一條，就是這條。應成為：把上述改動移植回 Chartroom 的 src/core 與 src/geometry，讓兩份再次一致。完成：Chartroom 自己的 npm test（vitest run）帶著這些改動全綠，且 `lib/chartroom/README.md` 寫明上游對應的 commit。
