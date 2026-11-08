---
label: station
title: .board 很難用，要調整
description: 用 .board 畫 design.md 七段流程時發現難用，需調整可用性
state: done
stamp: 2026-11-06
done:
  at: 2026-11-08
  sha: 0fee1d169
  disposition: done
  session: a14cabe8-4598-4d7a-a2dd-b32479f93a46
---

來源：同一次 gate 回答（task-20261105T235415），使用者說「這個 BOARD 真的很難用 要調整」，涵蓋 .board 與 Chartroom。樣本：.fankeel/build/task-20261105T235415/design-flow.board（9 個 view、91 個 node、95 條 edge，board.js check 結束碼 0，但 init_e4 有 label 重疊警告）。可行性發現記在 .fankeel/build/task-20261105T235415/build.md：菱形、虛線回圈與 detail 下鑽都可用，但沒有迴圈樣式、沒有泳道，平行分支只能用多條 edge 表達，icon 分類偏主觀，實際渲染外觀尚未檢查。應成為在 station 裡容易撰寫也容易閱讀的 board。完成標準：使用者重畫該樣本並覺得好用。

## 完成紀錄

下鑽、to、lane、fork 與圖例都已上線. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-a14cabe8)

- commit 0fee1d169
