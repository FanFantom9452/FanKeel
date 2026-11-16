---
label: station
title: 總覽｜等鄰座沒顯示
description: 現在：session 跑 wait.js --for 等另一個 session 時，只寫在自己條目的 waitingFor，站頁總覽與任務卡都看不到誰在等誰。 缺什麼：總覽上「A 在等 B（原因、從幾點開始）」的標示，等待者與被等的一方兩邊都要有。 不補會怎樣：使用者只看到一個 session 停著不動，不知道它在等鄰座，以為卡死或還要自己去催。
state: done
link: lib/registry.js
done:
  at: 2026-11-16
  sha: 28e66b1a7
  disposition: done
  session: 930c6db1-aaba-4641-ba88-02d4b5eaa784
---

來源：2026-11-16 分支管理任務（task-20261115T170642）land 時，套件被鄰座 All Code Is Slop 任務（27982090）的 build 提交弄紅，這邊跑 wait.js --for 等它；使用者問「某個 session 正在等待某個 session 也在 overview 顯示吧？」。
現況：scripts/wait.js 寫 waitingFor: { session, why, since, pid }，lib/registry.js 的 waitersOn 讀出誰在等；目前只有 hooks/inject.js、task.js land、task.js down 用它，lib/station.js 與站頁沒有讀。
要做成：站頁總覽的 session 列，等待者顯示「等 <對方任務名>（<why>，<since> 起）」，被等的一方顯示「有 N 個 session 在等你」；點了跳到對方那列。手機頁同樣顯示。
完成條件：一個測試在 registry 放兩個活 session，其中一個帶 waitingFor 指向另一個，站頁總覽的輸出兩列各自帶上等待與被等的標示；waitingFor 清掉後兩個標示都消失。

## 完成紀錄

docs/90-agent/records/2026-11.md#r-2026-11-16-930c6db1

- commit 28e66b1a7
- commit f9022b9d8
