---
label: cache
title: 閒置 agent｜等改版後重量
description: 現在：等關卡答案的續派過 5 分鐘就新派，b0efa8a07 又讓 stage agent 把下一次扇出交給主控，不再自己等子 agent 一個個回來。 缺什麼：還沒在改版後的 session 上用 `scripts/conversation.js` --rewrites（數快取被重寫幾次的指令）重量，不知道兩種重寫是否真的歸零。 不補會怎樣：改了也不知道有沒有用，快取若照樣被重寫，每次等待都多花一整份重讀的錢。
state: done
link: scripts/await.js
group: 快取重寫等重量
timing: after: b0efa8a07 之後跑過扇出的一個 session，用 conversation.js --rewrites 重量
stamp: 2026-11-19
done:
  at: 2026-11-26
  sha: 4e72940ea
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：TODO 全表盤點（11-18）的 D 組，閒置 agent｜續派重寫快取 只做了等關卡答案那一半（scripts/await.js 的 --resume），見 docs/99-archive/2026-11-18-todo-patrol-d-stages-notes.md 第 4 點。
要做成：子 agent 或背景指令回來時，主控也先看閒置時間，過 5 分鐘就新派並給交接檔路徑；lib/render.js 的主控規則跟著寫。
完成條件：conversation.js --rewrites 在改後的 session 上，等子 agent 與等背景指令造成的重寫都為 0。

2026-11-19 TODO 全表盤點（第二輪）survey：子 agent 回來的那一半已由 b0efa8a07（stage agent 把扇出交回主控，`lib/children.js` 的 heldReason 跟著改）落地，剩下的只是量。條目由 ready 改為 blocked，等一個在 b0efa8a07 之後跑過扇出的 session，用 node scripts/conversation.js --session <那個 session> --rewrites 數等子 agent 與等背景指令造成的重寫；為 0 就照完成條件關檔，不為 0 就把數字記在這裡改回 ready。

## 完成紀錄

在 b0efa8a07 之後的 session 69d3790a 重量，36 份 transcript 等子 agent 的整份重寫都是 0。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 4e72940ea
