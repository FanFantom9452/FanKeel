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

## 驗收證據

2026-11-30 實跑輸出（station-119.txt，269 行，末 40 行）：

```text
  ...
# Subtest: with no gathered row, a live session with a gateAt waits from the tick, and an ended.at on a live one is not its end
ok 39 - with no gathered row, a live session with a gateAt waits from the tick, and an ended.at on a live one is not its end
  ---
  duration_ms: 1117.3209
  type: 'test'
  ...
# Subtest: cardOf is null for an unknown id
ok 40 - cardOf is null for an unknown id
  ---
  duration_ms: 240.1228
  type: 'test'
  ...
# Subtest: cardOf carries the change map of the commits the task made, and [] before it made any
ok 41 - cardOf carries the change map of the commits the task made, and [] before it made any
  ---
  duration_ms: 1515.1978
  type: 'test'
  ...
# Subtest: a commit made only on the fk/ branch refreshes the held change map
ok 42 - a commit made only on the fk/ branch refreshes the held change map
  ---
  duration_ms: 1615.4257
  type: 'test'
  ...
# Subtest: GET /station/v3/s/<id>/card answers 200 with the task's change map in blocks
ok 43 - GET /station/v3/s/<id>/card answers 200 with the task's change map in blocks
  ---
  duration_ms: 1309.0335
  type: 'test'
  ...
1..43
# tests 43
# suites 0
# pass 43
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 30029.3531
```

## 完成紀錄

/card 端點本身有測試釘住 blocks. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 982fbb7e2
