---
label: suite
title: suite 對照組｜跳過算通過
description: 現在：對照組沒裝 station-ui 套件時 vitest 測試被跳過。缺什麼：跳過沒有和通過分開。不補會怎樣：main 本來就紅的測試被判成分支造成，land 被擋。
state: decision
accept: a3db08d5415b85b2d24e47f36806a95e56c794bd73e7f3ea61b09838220d079e
---

來源：task-20261126T160536 的 land。suite.js --baseline mine 在暫存的乾淨 checkout 跑，沒有 station-ui/node_modules，tests/station-v2-ui.test.js:13 的 skip 讓 Shell.test.tsx 的紅在對照組變成通過，於是 --check 拒絕 land。
目標：對照組裡跳過的測試標成「base 未跑」而不是通過，或對照組先接上 node_modules 目錄連結。
2026-11-29 補（改寫三段時實查）：commit 039405424「fix: suite names a red test not run at base」已加 tests/suite-not-run-base.test.js（開頭註解寫 suite-11），現在跑是 3 過 0 敗；docs/90-agent/records/2026-11-28-land-test-gaps.md:45 把 suite-11 記成「有」落地，證明是 tests/suite-baseline.test.js 與 tests/suite-not-run-base.test.js。所以寫不出現在紅的驗收，改成 decision，讓使用者決定照這兩支測試結掉，或指出還沒接住的情況。

## 要做的
- scripts/suite.js — 對照組沒裝套件時，一個 main 上也紅的 vitest 測試列成 red at base 或 not run at base，--check 不再把它判成這條分支造成
- tests/suite-not-run-base.test.js — 已在 039405424 落地的測試；使用者要求補的情況加在這裡

## 驗收
- user: docs/90-agent/todo/suite-11.md 「suite 對照組｜跳過算通過」

## 不算完成
- skip: tests/suite-not-run-base.test.js
- skip: tests/suite-baseline.test.js
- touch: tests/station-v2-ui.test.js

驗收改過：2026-11-29 寫不出現在紅的驗收（039405424 已落地），改 decision 讓使用者驗
