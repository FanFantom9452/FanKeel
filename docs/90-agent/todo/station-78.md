---
label: station
title: 靜態檔沒有任務卡
description: cardFor 非同步暖身，短命的 hook 行程結束前 git 沒跑完，靜態檔沒有任務卡。
state: done
done:
  at: 2026-11-07
  sha: d1ca91bf6
  disposition: done
---

來源：task-20261106T132155 build-2 的 reviewer 第 1 點，位置 lib/taskcard.js 的 cardFor。hooks/inject.js 與 hooks/leave.js 呼叫 lib/station.js 的 write()，那是短命行程：第一次 cardFor 開始暖身並回 null，行程在 git 跑完前就結束，下一個 hook 又是空的 cards 表，所以只有 serve 的 station 看得到任務卡與時間軸分頁上的卡。要改成：卡的 git 結果能跨行程留住（例如 land 時寫進 registry 的 record，或存一份快取檔），讓靜態檔也有卡。完成的標準：用 write() 寫出的檔，對 14 天內有紀錄的 session 有 card，且 gather 仍不在事件迴圈上同步跑 git；要有一個測試走 write() 而不是 serve。

## 完成紀錄

靜態頁面也會帶上任務卡，不再只有動態頁才看得到。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-5d0f1b0f)

- commit d1ca91bf6
