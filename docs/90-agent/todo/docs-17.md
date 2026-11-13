---
label: docs
title: 工作區模式｜沒寫成一種選擇
description: 現在：docs/01-guide/ 沒有這一節，設計只在 lib/registry.js:77-80。缺什麼：沒寫成一種選擇，兩本登記簿也沒有提醒。不補會怎樣：使用者不知道有這種起點，也不知道兩邊 session 互相看不到。
state: ready
group: home-repo
stamp: 2026-11-14
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五

使用者的限制：multi-repo 是選用，「不一定適合所有人」，預設行為不可改變。docs/01-guide/ 目前沒有這一節；設計見 lib/registry.js:77-80。

完成條件：guide 有一節並列兩種起點——預設「進專案資料夾開」與選用「在幾個專案共用的上層資料夾放一本登記簿」——各寫何時用、怎麼開始、怎麼退回，並寫明上層資料夾不必是 git repo；`task.js start` 在任務的 project 解析到一個自己有 `.fankeel/sessions` 的資料夾、而目前登記簿是它的上層時，印一行點名兩本登記簿與「兩邊的 session 互相看不到」，有測試；登記簿就在專案資料夾時不印，有測試。

## 為什麼還開著

尚未動工。重複檢查無；開之前先 grep docs/01-guide/。
