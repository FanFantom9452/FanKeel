---
label: handoff
title: build 目錄｜同秒撞名
description: 現在：兩個 fankeel 工作階段（session）在同一秒開始，會拿到同一個 `task-<時間戳>` build 目錄和同一份 land-log，因為 `lib/handoff.js` 的 `dirFor`（由開始時間算出目錄名的函式）只取到秒。 缺什麼：每個工作階段要有不會重複的目錄名；現在只有一個測試夾具靠等過那一秒來躲開。 不補會怎樣：真有兩個工作階段同秒開始，它們的 build 紀錄與 land-log 會互相覆蓋或混在一起，之後查不出哪份屬於誰。
state: done
link: lib/handoff.js
done:
  at: 2026-11-18
  sha: d7548e544
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：handover-land 任務的 build（.fankeel/build/task-20261116T080406/build-g1.md）發現：lib/handoff.js:44-48 的 dirFor 只用 data.started 截到秒當目錄名，同一秒開始的兩個 session 目錄相同。目前只有測試夾具用等過一秒來繞開，產品程式沒有處理。

要變成什麼：讓 dirFor（或 session 開始時）給每個 session 一個唯一的目錄名，例如在時間戳後加上 session id 的一段，同時照顧既有 task-<時間戳> 目錄的讀取。

完成條件：兩個在同一秒開始的 session 得到不同的 build 目錄和 land-log，並有一個測試，在舊程式上會失敗。

## 完成紀錄

同秒開的 build 目錄不再撞名. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit d7548e544
