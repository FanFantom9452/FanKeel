---
label: mockup tune
title: 問問題時 mockup 修改沒人收
description: While AskUserQuestion is open, tune requests sent from the mockup toolbar are never seen by the model; tune.js wait also returns other pages' stale requests.
state: done
stamp: 16ccc5ea
done:
  at: 2026-11-07
  sha: 5c7568e11
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

起因：2026-11-04 task「station 加 token 組成圖」design 站：session 在 AskUserQuestion 等答案時，使用者在 mockup 工具列送出 r-0076（session-head 超出版面、tab-overview hover 與帳號改名），佇列 .fankeel/build/tune/queue.jsonl 停在 queued；使用者答完題後 model 沒察覺，直到使用者在對話提醒才發現。使用者原話：「這個也是個問題 記錄到 TODO 如果今天遇到 MODEL 先 ASK 使用者 使用者去 MOCKUP 畫面 送出修改通知 這邊會沒收到 就算使用者後續回答題目 MODEL 也沒有注意到」。另外 tune.js wait 依檔案順序回傳，先吐出了別的頁面的舊請求 r-0075（2026-11-01-project-diagrams），被標成 taken。相關：docs/90-agent/judgements/2026-10-22-tune-queue-unreceived.md（session 不跑 wait 的一般情況），docs/90-agent/todo/mockup-wait-1.md（只把逾時拉到 3600s）。

要做的事：在每次使用者送出 prompt 與 AskUserQuestion 被回答之後觸發的 hook（hooks/inject.js 與 post-AskUserQuestion hook），透過 lib/tune.js 的 queueState 讀 queue.jsonl，為目前 task 的 mockup 頁面注入「N 個 tune 請求待處理：<id> <page> <note 前 60 字>」；tune.js wait 只回傳目前 task 服務之頁面的請求（或依 at 由舊到新），絕不回傳別頁的。

完成條件：一支測試先排入請求、開啟 gate 問題、回答後，注入區塊點名待處理的請求 id；另一支測試在存在較舊的他頁請求時，證明 wait 回傳的是本頁的請求。

## 完成紀錄

tune wait 只回本頁的請求，問答期間也注入待處理的 tune 請求. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 76c584a2c
- commit 5c7568e11
