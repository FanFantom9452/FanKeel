---
label: await
title: 測試｜await 閘門頁偶發紅
description: 現在：await 測試檔裡檢查 land（收尾）階段交接時會印出閘門分頁的那條測試，2026-10-25 在全套測試中紅過一次，單獨重跑是綠的，之後連跑 127 次也都綠。 缺什麼：原因不明，當時的錯誤輸出已經被覆蓋，沒有留下可查的訊息。 不補會怎樣：它可能哪天又紅，讓全套結果不可信；再紅時要先存下 suite.tap（全套測試的結果檔）裡的錯誤訊息，再找原因。
state: watch
group: await 偶發紅
timing: if: await 測試檔的閘門頁測試在全套再紅
stamp: 2026-11-07
accept: e300afe918dff8c57cd55d370464f5a02f119d3145bd521fb3b529d2cffe62bb
---

2026-10-25：90be9e53 的全套快速測試中，await 測試檔的「a land-stage handoff from an answering station prints the session's gate tab」紅過一次，單獨重跑通過；之後連跑 127 次（含 6 路並行）都沒再紅，當時的 TAP 已被覆蓋，原因不明。再紅時先存下 suite.tap 的錯誤訊息，再查。完成的標準是找出原因並讓它不再偶發紅，或確認它不會再出現。

## 要做的
- tests/await.test.js — 「a land-stage handoff from an answering station prints the session's gate tab」再紅時先存下 suite.tap 的錯誤訊息，再找原因並修
- scripts/await.js — 原因若在 await 交接時印閘門分頁的那段，修在這裡

## 驗收
- run: node --test tests/await.test.js
- user: docs/90-agent/todo/await-15.md 「閘門頁那條測試的偶發紅找出原因並修好不再偶發紅，或確認它不會再出現」

## 不算完成
- skip: tests/await.test.js

驗收改過：2026-11-29 改成三段驗收
