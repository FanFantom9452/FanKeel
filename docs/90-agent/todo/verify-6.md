---
label: verify
title: verify 每輪都要派 adversary
description: verify 沒派 adversary 就送出 gate，自己的探針被當成對手
state: done
done:
  at: 2026-11-07
  sha: 06dc5db49
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

出現在 739fa960 turn 51（「adversary: 沒有派。理由是本輪的證據全是套件與 docs-check」）與 7ca77e38 turn 9（「我自己用探測腳本讀方法與邊界，沒有另派 reviewer」），共 2 個 bundle。739fa960 當時已提過一段修改但沒有處置紀錄，verify skill 目前仍無此句。回顧給的修改是在 skills/fankeel-verify/SKILL.md 的 adversary 段加：每輪都派，只有套件與 docs-check 的表也派，自己的探針是證據不是對手，「沒派」是擋 gate 的缺口。

要做成：判官確認這條規則該寫在 skill 還是由 gate-check.js 擋；完成條件是 verify 報告不再出現沒派 adversary 卻推薦前進。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

使用者 2026-11-06 改判：不用 regex 抓「沒派」字樣，改成報告必須有一行寫出派了哪個 adversary、它回了什麼，缺了就擋。

## 完成紀錄

verify 報告必須有一行 adversary:. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 06dc5db49
