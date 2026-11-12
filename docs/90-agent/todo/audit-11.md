---
label: audit
title: serve.test 偶發紅
description: serve 的 fingerprint 重啟測試偶發紅
state: done
link: tests/serve.test.js
group: serve 偶發紅
timing: if: 這段測試再紅一次
stamp: 2026-11-12
done:
  at: 2026-11-12
  sha: aa1883b39
  disposition: abandoned
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a），verify 標出 serve.test.js 第 377 到 411 行偶發紅。要做：再紅一次時查競態並修。
完成條件：連跑 20 次全綠，或找出競態並修正後連跑 20 次全綠。

## 完成紀錄

與「serve.test 377-411 不穩」重複，那條保留。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit aa1883b39
