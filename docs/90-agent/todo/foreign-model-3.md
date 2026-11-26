---
label: foreign-model
title: 外部模型量測｜只認 Claude
description: 現在：bench 的 arm 寫死 Claude 模型名，沒有 transcript 的執行算錯誤。 缺什麼：一條不靠 transcript 的 runner 分支，讓自架模型在固定題庫上跑，照 n/n 規則判乾淨。 不補會怎樣：沒辦法用證據決定哪件工作可以從 shadow 升到 on。
state: done
link: lib/bench.js
group: 外部模型實驗
done:
  at: 2026-11-27
  sha: 41e0dfed2
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：判決 2026-11-25-other-model-experiment.md 第 3 節「怎麼量」，2026-11-25-other-cli-subscription.md 第 5 節改成 runner 分支。使用者 2026-11-25 說：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」。

要做：scripts/bench.js 的 runJob 加「有 runner 就直接呼叫、把文字寫進 result.txt、照跑 check.sh」的分支；lib/bench.js 的 ROLE_ARMS 與判定那一行、`--arms` 的檢查一併改。第一件量的是安全初篩，用埋雷題庫：每條埋的都要出現在候選裡、每行都過格式、5 輪全中。線上 shadow 連續 10 次真實 verify 零漏報才升 on（10 是判決自己提的數字）。這台還沒裝 ollama，要先裝好自架模型才跑得起來。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

完成條件：bench 能用一個自架模型 arm 跑完安全初篩題庫並印出 n/n，測試用假 runner 覆蓋那條分支，node --test 全綠。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-other-model-experiment.md:25、2026-11-25-other-model-experiment.md:35、2026-11-25-other-model-experiment.md:41、2026-11-25-other-model-experiment.md:45、2026-11-25-other-model-experiment.md:61、2026-11-25-other-model-experiment.md:70、2026-11-25-other-model-experiment.md:77、2026-11-25-other-model-experiment.md:78、2026-11-25-other-model-experiment.md:80、2026-11-25-other-model-experiment.md:85、2026-11-25-other-model-experiment.md:89、2026-11-25-other-model-experiment.md:90、2026-11-25-other-model-experiment.md:94、2026-11-25-other-model-experiment.md:115、2026-11-25-other-model-experiment.md:132、2026-11-25-other-model-experiment.md:133、2026-11-25-other-model-experiment.md:139、2026-11-25-other-model-experiment.md:141、2026-11-25-other-model-experiment.md:146、2026-11-25-other-model-experiment.md:159、2026-11-25-other-model-experiment.md:164、2026-11-25-other-model-experiment.md:165、2026-11-25-other-model-experiment.md:166、2026-11-25-other-model-experiment.md:175、2026-11-25-other-model-experiment.md:189、2026-11-25-other-model-experiment.md:209、2026-11-25-other-model-experiment.md:210、2026-11-25-other-model-experiment.md:215、2026-11-25-other-model-experiment.md:223、2026-11-25-other-cli-subscription.md:25、2026-11-25-other-cli-subscription.md:42、2026-11-25-other-cli-subscription.md:67、2026-11-25-other-cli-subscription.md:83、2026-11-25-other-cli-subscription.md:87、2026-11-25-other-cli-subscription.md:89、2026-11-25-other-cli-subscription.md:96、2026-11-25-other-cli-subscription.md:112、2026-11-25-other-cli-subscription.md:121、2026-11-25-other-cli-subscription.md:122、2026-11-25-other-cli-subscription.md:153、2026-11-25-other-cli-subscription.md:156、2026-11-25-other-cli-subscription.md:159、2026-11-25-other-cli-subscription.md:165、2026-11-25-other-cli-subscription.md:166、2026-11-25-other-cli-subscription.md:177、2026-11-25-other-cli-subscription.md:182、2026-11-25-other-cli-subscription.md:189、2026-11-25-other-cli-subscription.md:202、2026-11-25-other-cli-subscription.md:204、2026-11-25-other-cli-subscription.md:213、2026-11-25-other-cli-subscription.md:217、2026-11-25-other-cli-subscription.md:236、2026-11-25-other-cli-subscription.md:239、2026-11-25-other-cli-subscription.md:243、2026-11-25-other-cli-subscription.md:249、2026-11-25-other-cli-subscription.md:260、2026-11-25-other-cli-subscription.md:286。

2026-11-25 判決：[2026-11-25-other-model-experiment](../judgements/2026-11-25-other-model-experiment.md)、[2026-11-25-other-cli-subscription](../judgements/2026-11-25-other-cli-subscription.md) 使用者原話（2026-11-25）：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」

2026-11-25 冷讀補充（2026-11-25）： - 改哪幾行：lib/bench.js:537 的 ROLE_ARMS、:743 的判定、scripts/bench.js:416 的 --arms 檢查、:255-257 沒 transcript 就記錯的那段（other-cli-subscription.md:209）。這種 arm 沒有金額。判決原寫 foreign arm 走 ctx.env（other-model-experiment.md:171），後一份判決改成 runner 分支，以後者為準。 - 三件候選工作都要題庫：安全初篩先量，TODO 重複初查、規則段落成對判斷之後（other-model-experiment.md:154）。bench/review-planted 也許能沿用，還沒開過（:171）。reader 12 題乘 5 輪的那 60 次是給「另一個 Claude 帳號」的，已取消。 - shadow 做法：外部模型照跑、輸出存起來，事後和 reviewer 確認的結果比，漏一條記一筆（:172）。foreign.tasks 的名字要過了這裡才加進名單（:149）。 - 翻盤條件：27B 模型在每件候選工作都過不了 n/n，就只留開關與傳輸層，不放行任何工作（:76）。 - 依序一題一題跑、被額度擋下算無效不算失敗，那是 Codex arm 的規則（other-cli-subscription.md:210），Codex 觀望中，見 foreign-model-4。

## 完成紀錄

bench 的 security-screen 有埋好答案的題庫給外部模型那一臂。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 41e0dfed2
