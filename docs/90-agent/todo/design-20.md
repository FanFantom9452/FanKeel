---
label: design
title: design-2｜F1 F2 寫錯分頁
description: 現在：design-2 的 F1、F2 步驟寫「切到 tasks 分頁」。缺什麼：實作與 §2 把 survey 塊放在 TODO 分頁。不補會怎樣：照步驟走查的 render reviewer 會走到錯的分頁。
state: done
done:
  at: 2026-11-26
  sha: afa0d2e35
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：build 全枝 review，docs/90-agent/records/task-20261125T080438/design-2.md:29-30
要做成：兩列步驟改成「切到 TODO 分頁」
完成條件：design-2.md 的 F1、F2 都寫 TODO 分頁，ledger.js lint 仍不報入口行

## 完成紀錄

design-2 的 F1、F2 都改寫成 TODO 分頁，ledger lint 仍然沒有報入口行。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit afa0d2e35
