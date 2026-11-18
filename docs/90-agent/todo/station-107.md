---
label: station
title: 時長 helper｜四處各寫一份
description: 現在：時長格式化在 `station-ui/src/lib/live.ts:32`、`station-ui/src/lib/sessions.ts:212`、`station-ui/src/components/Mobile.tsx:59`、`station-ui/src/components/Projects.tsx:51` 各有一種寫法，median 在 `station-ui/src/components/Projects.tsx:33` 與 `station-ui/src/lib/sessions.ts:149` 重複。 缺什麼：沒有共用的時長與 median helper。 不補會怎樣：同一段時間在不同頁顯示不同格式，改一處漏其他處。
state: done
done:
  at: 2026-11-19
  sha: 03b578eab
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：audit, task-20261118T051205, station-ui/src/lib/live.ts:32 等（見 .fankeel/build/task-20261118T051205/build.md、verify.md）
要做成：抽一個共用時長 helper 與一個 median helper，四處與兩處改用它；顯示格式統一
完成條件：grep 時長與 median 的手寫實作各只剩一處，station-ui 測試全過

## 完成紀錄

dur、median、toneOf 收進 station-ui/src/lib/format.ts，Now、Mobile、Session、Projects 與 live、sessions 都改用它. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit f5eebc409
- commit fd415be22
- commit 3ff0d472b
- commit 8e704165b
- commit c9f285b0a
- commit 03b578eab
- commit 245d69055
