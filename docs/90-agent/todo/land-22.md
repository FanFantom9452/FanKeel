---
label: land
title: 發版檢查｜漏認 release
description: 現在：發版 commit 只認 chore: 加版號開頭，寫成 chore: release 0.253.0 就被當成沒發版。缺什麼：兩種寫法都認，或 version.js 直接幫忙 commit。不補會怎樣：land 的完整測試被擋，要改 commit 標題重跑。
state: done
done:
  at: 2026-11-26
  sha: e042093e4
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：2026-11-25 TODO 全表盤點第五輪 land（session 12404e2d）。發版 commit 的標題寫成 `chore: release 0.254.0`，完整測試開跑就拒絕：「package.json says 0.254.0 but the last release commit says 0.252.1」。

原因：`scripts/version.js:103` 的 `RELEASE` 只認 chore: 後面直接接版號，`lib/release.js` 也用同一個寫法去抓版號。上一版 f7d0c191f 的標題 `chore: release 0.253.0` 同樣沒被認出來，所以 `version.js --changes` 一路算回 0.252.1。land skill 第 2a 步只說「set the number and commit it」，沒寫標題要長什麼樣子。

要做的：`RELEASE` 與 `lib/release.js` 都接受 `chore: release x.y.z`；或者 `version.js <x.y.z> --commit` 直接用正確的標題 commit；land skill 第 2a 步寫出標題格式。

完成條件：一個標題是 `chore: release 0.9.0` 的 commit 被 `changes()` 認成發版，有測試釘住；而且 land skill 第 2a 步寫明發版 commit 的標題格式。

## 完成紀錄

標題 chore: release 的 commit 現在會被 changes() 認成發版，有測試；land skill 第 2a 步寫明了發版標題的格式。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit e042093e4
- commit 99d31eb88
