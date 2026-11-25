---
label: foreign-model
title: 週額度快滿｜派工前沒提醒
description: 現在：額度用完只由 `hooks/stop-failure.js` 記一筆並通知，派工前不看 `lib/quota.js` 的 7 天讀數。 缺什麼：dispatch-gate 的 decide() 在 inflight 提早 return 之前，讀最新 7 天讀數，超過門檻就回一行提醒，寫出百分比與重置時間，只提醒不擋。 不補會怎樣：長工作撞到週額度才停，沒有提前收斂的機會。
state: done
link: hooks/dispatch-gate.js
group: 外部模型實驗
done:
  at: 2026-11-26
  sha: 84392ba63
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：判決 2026-11-25-model-relay-adopt-risk.md 借鏡候選第 1 條（SRE 的 load shedding）。2026-11-25-other-model-experiment.md 第 5 節說它變成改用外部模型的時機。

要做：hooks/dispatch-gate.js 的 decide() 在 `if (n <= limit) return null;` 之前加一支；inflight 是 unlimited，所以必須放在那個提早 return 之前。先只做 7 天讀數，因為 11 月沒有 5 小時讀數。動工前先數 StopFailure 的 stuck 紀錄裡有幾筆是 rate_limit。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

完成條件：7 天讀數超過門檻時派工得到一行提醒，低於門檻時沒有輸出，測試兩邊都覆蓋，node --test 全綠。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-model-relay-adopt-risk.md:27、2026-11-25-model-relay-adopt-risk.md:28、2026-11-25-model-relay-adopt-risk.md:34、2026-11-25-model-relay-adopt-risk.md:83、2026-11-25-model-relay-adopt-risk.md:92、2026-11-25-model-relay-adopt-risk.md:95、2026-11-25-model-relay-adopt-risk.md:96、2026-11-25-model-relay-adopt-risk.md:97、2026-11-25-model-relay-adopt-risk.md:98、2026-11-25-model-relay-adopt-risk.md:99、2026-11-25-model-relay-adopt-risk.md:100、2026-11-25-model-relay-adopt-risk.md:101、2026-11-25-model-relay-adopt-risk.md:102、2026-11-25-model-relay-adopt-risk.md:108、2026-11-25-model-relay-adopt-risk.md:110、2026-11-25-model-relay-adopt-risk.md:122、2026-11-25-model-relay-adopt-risk.md:123、2026-11-25-model-relay-adopt-risk.md:125、2026-11-25-model-relay-adopt-risk.md:135、2026-11-25-model-relay-adopt-risk.md:136、2026-11-25-model-relay-adopt-risk.md:143、2026-11-25-model-relay-adopt-risk.md:145、2026-11-25-model-relay-adopt-risk.md:146、2026-11-25-model-relay-adopt-risk.md:149、2026-11-25-model-relay-adopt-risk.md:159、2026-11-25-model-relay-adopt-risk.md:168、2026-11-25-model-relay-adopt-risk.md:170、2026-11-25-model-relay-adopt-risk.md:178、2026-11-25-model-relay-adopt-risk.md:205。

2026-11-25 判決：[2026-11-25-model-relay-adopt-risk](../judgements/2026-11-25-model-relay-adopt-risk.md)

2026-11-25 冷讀補充（2026-11-25）： - 行號：hooks/dispatch-gate.js 的 decide() 在 :158-174，lib/quota.js 的 readings() 在 :18-38（model-relay-adopt-risk.md:162）。只提醒不擋，和 hooks/stop-failure.js「只記錄與通知」的既有選擇一致（:163）。只借有自家證據的，依據 2026-11-08-zed-delta-vs-fankeel.md:68（:164）。dispatch-gate.js:189 之後的輸出形式判決沒查，動工時先看（:165）。 - 第二件借鏡「連線被改道」在 foreign-model-7。判決的其他部分（不安裝的理由、風險表、限定安裝的選項、翻盤條件、借鏡 3 和 4）留在判決裡，不是這張要做的；使用者對 ask human 的回答走了追問，後續判決是 2026-11-25-other-model-experiment.md。

## 完成紀錄

派工時 7 天額度超過門檻會多一行提醒，低於門檻時沒有輸出，兩邊都有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 84392ba63
