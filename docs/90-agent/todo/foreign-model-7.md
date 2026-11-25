---
label: foreign-model
title: 連線被改道｜沒有檢查
description: 現在：fankeel 完全不看 ANTHROPIC_BASE_URL、HTTPS_PROXY、NODE_EXTRA_CA_CERTS。 缺什麼：`scripts/task.js` 的 awayPreflight 旁一個新檢查，settings.json 的 env 或 process.env 帶任一個時說一聲：額度、花費與模型釘選可能不再描述 Anthropic。 不補會怎樣：裝了類似 model-relay 的工具後，station 的數字悄悄失真。
state: done
link: scripts/task.js
group: 外部模型實驗
done:
  at: 2026-11-26
  sha: 3c08672cd
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：判決 2026-11-25-model-relay-adopt-risk.md 借鏡候選第 2 條（資安的出口盤點）。2026-11-25-other-model-experiment.md 說它順便當外部模型實驗的絆線。

要做：scripts/task.js 的 awayPreflight 旁加新函式，輸出接在 `.concat(servers)`。不能寫進 awayPreflight 裡面，因為它在沒有 render.json 時提早 return。約十行。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

完成條件：三個變數任一個存在時 preflight 多一行說明，都不存在時沒有輸出，測試兩邊都覆蓋，node --test 全綠。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-model-relay-adopt-risk.md:27、2026-11-25-model-relay-adopt-risk.md:28、2026-11-25-model-relay-adopt-risk.md:34、2026-11-25-model-relay-adopt-risk.md:83、2026-11-25-model-relay-adopt-risk.md:84、2026-11-25-model-relay-adopt-risk.md:92、2026-11-25-model-relay-adopt-risk.md:95、2026-11-25-model-relay-adopt-risk.md:96、2026-11-25-model-relay-adopt-risk.md:97、2026-11-25-model-relay-adopt-risk.md:98、2026-11-25-model-relay-adopt-risk.md:99、2026-11-25-model-relay-adopt-risk.md:100、2026-11-25-model-relay-adopt-risk.md:101、2026-11-25-model-relay-adopt-risk.md:102、2026-11-25-model-relay-adopt-risk.md:108、2026-11-25-model-relay-adopt-risk.md:110、2026-11-25-model-relay-adopt-risk.md:122、2026-11-25-model-relay-adopt-risk.md:123、2026-11-25-model-relay-adopt-risk.md:125、2026-11-25-model-relay-adopt-risk.md:135、2026-11-25-model-relay-adopt-risk.md:136、2026-11-25-model-relay-adopt-risk.md:143、2026-11-25-model-relay-adopt-risk.md:145、2026-11-25-model-relay-adopt-risk.md:146、2026-11-25-model-relay-adopt-risk.md:149、2026-11-25-model-relay-adopt-risk.md:159、2026-11-25-model-relay-adopt-risk.md:170、2026-11-25-model-relay-adopt-risk.md:178、2026-11-25-model-relay-adopt-risk.md:205。

2026-11-25 判決：[2026-11-25-model-relay-adopt-risk](../judgements/2026-11-25-model-relay-adopt-risk.md)

2026-11-25 冷讀補充（2026-11-25）： - 提早 return 在 scripts/task.js:2341，awayPreflight 在 :2339，輸出接在 :2332（model-relay-adopt-risk.md:168）。 - 自家證據偏弱：「fankeel 完全不看這些變數」是判決的 reader 查的（:169）。但這是第二個會改寫 user-level env 的同類工具，上一個見 2026-10-18-tencentdb-agent-memory.md:91。 - 第一件借鏡「週額度快滿先提醒」在 foreign-model-6。判決的其他部分（不安裝的理由、限定安裝的選項、翻盤條件、借鏡 3 和 4）留在判決裡，不是這張要做的；使用者對 ask human 的回答走了追問，後續判決是 2026-11-25-other-model-experiment.md。

## 完成紀錄

改道變數任一個存在時，away 預檢多一行說明；都不存在時沒有輸出，兩邊都有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 3c08672cd
