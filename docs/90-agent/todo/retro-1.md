---
label: retro
title: cache 重寫倍數進 retro
description: pane 的 ♻×N（cache 寫入 ÷ context 峰值，≥1.5 才顯示）只在畫面上，retro 與分析都不讀，偏高的 agent 沒人追原因
state: done
link: hooks/pane-agents.ts:183
done:
  at: 2026-11-13
  sha: 07d86299b
  disposition: done
---

來源：2026-11-12 使用者在 pane 看到 agent 的 ♻×N，問 retro 與分析會不會注意到；查過 agents/fankeel-retro.md、scripts/conversation.js、lib/usage.js 都不讀 cache_creation_input_tokens 的倍數，只有 hooks/pane-agents.ts:183-192 的 spendLabel 計算並顯示。
要做：(1) 從 transcript 每輪 usage 算每個 agent 的重寫倍數（同 REWRITE_AT=1.5 門檻），並定位每次整段重寫的那一輪；(2) 對每次重寫抓前一輪的工具呼叫與間隔時間，歸因（等子 agent、等背景指令、等使用者答關卡、其他），對照 cache TTL；(3) fankeel-retro 報告列出倍數 ≥1.5 的 agent 與每次重寫的原因，fankeel-retro-all 跨任務統計反覆出現的原因。
完成條件：對一個已知有 ♻×≥1.5 的 session 跑 retro，報告列出該 agent、倍數與每次重寫的輪次、間隔與歸因；倍數算法與 pane 的 spendLabel 一致並有測試。
