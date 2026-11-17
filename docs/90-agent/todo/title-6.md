---
label: title
title: title 鉤子｜派工送兩次
description: 現在：hooks/title.js 改寫 Agent 輸入加上前綴後，auto 模式判定器回 no verdict，同一個派工要再送一次。 缺什麼：描述已帶前綴時不改寫，或不改輸入也能交出標題。 不補會怎樣：ec953041 一個 session 白送 23 次，判官的每個 reader 都多一趟。
state: done
link: hooks/title.js
done:
  at: 2026-11-18
  sha: f90ba86f7
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：ec953041（main 3、判官 8、build 兩個 brain 各 4、build close 3、verify 1）、d206b0e7（main 6、判官每個 reader）。
要做成：hooks/title.js、lib/title.js 改成描述已有算好的前綴就不動輸入。
完成條件：auto 模式下派一個已帶前綴的 Agent，transcript 裡只有一次呼叫、沒有 no verdict。

## 完成紀錄

你選接受現況：auto 模式不加標題，這條關閉。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit f90ba86f7
