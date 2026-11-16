---
label: cache
title: 閒置 agent｜續派重寫快取
description: 現在：stage agent 等關卡答案或子 agent 超過 5 分鐘後被 SendMessage 續派，整段 context 重新寫進快取。 缺什麼：閒置超過 TTL 的 agent 改成帶交接檔路徑的新派工。 不補會怎樣：bae6cf91 一個 session 就有 10 個 agent 重寫，最高 2.7 倍。
state: decision
link: scripts/await.js
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：rewrite-cause 等子 agent 5/7、等背景指令 3/7、等使用者答關卡 2/7（bae6cf91 ×7 個 agent、5d0f1b0f agent-a27e ×1.8）。
要做成：lib/render.js 主控規則與 scripts/await.js：續派前看閒置時間，過 5 分鐘就新派並給 handoff 路徑。
完成條件：conversation.js --rewrites 在改後的 session 上，等使用者答關卡造成的重寫為 0。
