---
label: audit
title: 測試｜serve 重啟測試偶發紅
description: 現在：`tests/serve.test.js` 第 377 到 411 行測的是 station 程式換過版本、fingerprint（程式檔的指紋）對不上時，serve 會把舊的停掉重開；2026-11-12 的 audit 中，verify 標出這段偶爾會紅。 缺什麼：還不知道是哪裡的競態（兩件事搶先後順序）造成的。 不補會怎樣：全套測試偶爾無故變紅，分不清是真壞還是運氣差；下次再紅時要查出原因並修好，修完連跑 20 次全綠才算完成。
state: watch
link: tests/serve.test.js
group: serve 偶發紅
timing: if: 這段測試再紅一次
stamp: 2026-11-12
accept: 82619eb9753839c6e363973cd2474f4ac4f61c27f56d76b088f009c3c10c0829
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a），verify 標出這段測試偶發紅。要做：再紅一次時查競態並修。

## 要做的
- tests/serve.test.js — 第 377 到 411 行 fingerprint 對不上就停舊重開那段，再紅時查出競態並修
- lib/serve.js — 競態若在 serve 停舊開新的先後順序，修在這裡

## 驗收
- run: node --test tests/serve.test.js
- user: docs/90-agent/todo/audit-10.md 「serve 重啟那段連跑 20 次全綠，或找出競態並修正後連跑 20 次全綠」

## 不算完成
- skip: tests/serve.test.js
- skip: tests/serve-fingerprint.test.js

驗收改過：2026-11-29 改成三段驗收
