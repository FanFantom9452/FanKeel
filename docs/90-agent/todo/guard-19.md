---
label: guard
title: guard｜`--resume` 判斷過寬
description: 現在：guard 只要命令裡任何地方有 --resume 就放行第二次 await。缺什麼：只在 await.js 那一段命令內才算。不補會怎樣：同一行另帶 --resume 字樣就能繞過重複 await 的阻擋。
state: done
link: hooks/guard.js
done:
  at: 2026-11-18
  sha: 63ec21f1b
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：TODO 全表盤點（11-18）verify 第二輪的 adversary，指在 hooks/guard.js 的 --resume 判斷（verify-2 報告）。只會多放行一次 await，不會漏擋搜尋。
要做成：--resume 只在 await.js 的同一段命令內才放行，補一個「別段帶 --resume」仍被擋的測試。
完成條件：tests/guard-await.test.js 有一個別段帶 --resume 的 await 仍被拒絕的測試，且通過。

## 完成紀錄

--resume 只在 await 指令內放行，別段帶 --resume 的 await 仍被拒絕，測試涵蓋。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit 63ec21f1b
