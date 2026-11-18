---
label: cache
title: 閒置 agent｜子代理回來仍重寫
description: 現在：關卡答案的續派已改成過 5 分鐘就新派。缺什麼：子 agent 或背景指令回來後的續派、主控規則都沒改。不補會怎樣：量到的重寫有 8 成來自這兩種，快取照樣重寫。
state: ready
link: scripts/await.js
---

來源：TODO 全表盤點（11-18）的 D 組，閒置 agent｜續派重寫快取 只做了等關卡答案那一半（scripts/await.js 的 --resume），見 docs/99-archive/2026-11-18-todo-patrol-d-stages-notes.md 第 4 點。
要做成：子 agent 或背景指令回來時，主控也先看閒置時間，過 5 分鐘就新派並給交接檔路徑；lib/render.js 的主控規則跟著寫。
完成條件：conversation.js --rewrites 在改後的 session 上，等子 agent 與等背景指令造成的重寫都為 0。
