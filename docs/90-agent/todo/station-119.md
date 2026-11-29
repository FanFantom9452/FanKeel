---
label: station
title: v3 卡片端點｜blocks 沒測
description: 現在：`tests/station-v3-card.test.js:562-578` 只直接呼叫 cardOf 驗 blocks。缺什麼：沒有測試真的請求 `/station/v3/s/<id>/card`（`scripts/station.js:987`，外包 try/catch 回 500）看 200 回應有 blocks。不補會怎樣：端點不再傳出 blocks 的選項時，測試仍全綠。
state: done
done:
  at: 2026-11-29
  sha: 982fbb7e2
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build, task-20261127T172551, scripts/station.js:987 與 tests/station-v3-card.test.js:562-578
要做成：加一個測試對 /station/v3/s/<id>/card 發真請求，斷言 HTTP 200 的 body 含 blocks。
完成條件：把 scripts/station.js 該分支的 blocks 選項拿掉，這個測試轉紅；放回後轉綠。

## 完成紀錄

/card 端點本身有測試釘住 blocks. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 982fbb7e2
