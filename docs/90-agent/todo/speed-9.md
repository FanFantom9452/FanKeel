---
label: speed
title: Interfaces 字面值不造假相依
description: plantasks 的 ticked 把 Consumes/Produces 散文裡的 `''`、`null`、`git` 當成識別字，兩個無關 task 因此被判相依
state: done
done:
  at: 2026-11-12
  sha: a622d87a5
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：docs/90-agent/reports/2026-11-11-build-parallelism.md，session 5d0f1b0f（docs/99-archive/2026-11-07-patrol.md）列。
事實：task 4 的 Consumes 散文寫「`git` returns `null` ... and `''` for a successful empty answer」，task 5 的 Produces 寫「`''` when absent」；`ticked(text, true)`（lib/plantasks.js:50）取出全部反引號內容，`conflict()`（lib/plantasks.js:164）以 `''` 判兩者 interface 相依。11-06 22:46 的 `ready` 因此沒列出 task 5，task 5 晚了約 23 分（22:27 可派，22:50 才派），讀它檔的 task 6 跟著晚。
要改：比對 Consumes/Produces 時略過不是識別字或路徑的字面值（空字串、`null`、`true`、`false`、單字 shell 指令名），或只比對 Produces 宣告的名字。
完成條件：測試以上面兩段 Interfaces 文字建兩個 task，`conflict()` 回 null；真的共用一個名字（如 `gateErrors`）仍回 interface。

## 完成紀錄

plan 的 Interfaces 字面值不再被當成跨組相依。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit f426f9ee5
- commit fe71a7fa2
- commit a622d87a5
