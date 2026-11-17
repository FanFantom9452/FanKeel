---
label: quota
title: 額度｜站 agent 新設定待驗收
description: 現在：2026-11-11 因為額度燒得快，`stage.agents`（哪些階段交給獨立 agent 跑）改成 survey、plan、build、verify、audit，判官維持 fable。 缺什麼：一份量測結果，比對 plan 和 audit 站的花費、主對話回合數是否達到改前訂好的門檻，例如 plan 站中位總花費不超過 $3.9。 不補會怎樣：不知道新設定是真的省還是更貴，該留著還是退回 survey、build、verify 沒有依據。
state: done
link: .fankeel/profile.json
group: 額度與站 agent
timing: if: 2026-11-18 之後，或 plan／audit 交出去的任務累積到 plan 10 筆、audit 4 筆
stamp: 2026-11-11
done:
  at: 2026-11-18
  sha: aea379a12
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-11 使用者覺得額度燒很快，連問三位判官：docs/90-agent/judgements/2026-11-11-recent-quota-burn.md（變快約 12%，主因判官 fable 被叫 3.5 倍；使用者選維持 fable）、2026-11-11-stage-agents-all.md（只加 plan、audit，land 留主對話）、2026-11-11-design-stage-agent-redesign.md（design 留主對話，mockup agent 佔 design 站帳單 73%）。量法：.fankeel/sessions/*.json 的 spend[stage]（own＝主對話、subagents）與 profile['stage.agents'] 快照，美元用 fankeel-dist/lib/prices.js 的 costOf；大改版任務看 C:/Users/user/.claude/fankeel/station/cache/<id>.json。驗收（改之前的值在括號）：plan 站中位總花費 ≤ $3.9（$3.54，高於即退回）；plan 主對話花費中位 ≤ $1.0（$2.08）；plan 主對話回合中位 ≤ 16（26）；主對話在 plan 站的前綴增量 ≤ 25K（32–44K，沒降即退回）；build 開頭前綴減任務起點 ≤ 80K（97K）；audit 中位總花費 ≤ $1.2（$1.74–1.87，看兩週）；audit 主對話回合 ≤ 10（22）；mockup 派工 ≥2 次的任務，主對話佔 design 站帳單 ≤ 35%（20%，>50% 重判），每輪修改中位 ≤ $1.0（>$1.5 重判）；對照組 survey 中位總花費／回合 $2.74／27，變動超過 20% 時上列門檻同比例調整；護欄 plan 站耗時中位不高於改前 1.2 倍。另一個沒判的大頭：大改版每次微調都新開一個 opus mockup agent，每次 $1–3，可另開一題判官（續用同一個 mockup agent 或微調改便宜模型）。完成條件：一份量測結果寫進本條或新判決，決定 stage.agents 留現值或退回 survey,build,verify。

2026-11-17 S5 量（.fankeel/sessions，stage.agents 含 plan：plan 52 筆、audit 23 筆、survey 78 筆；costOf 取自 fankeel-dist/lib/prices.js）：plan 總 $6.26（≤$2.70，未過）、plan 主 $0.73（≤$0.69，未過）、plan 回合（requests） 15（≤11，未過）、audit 總 $0.58（≤$0.83，過）、audit 回合（requests） 6（≤7，過）；survey 對照 $1.90／19 回合，變動超過 20%，門檻已同比例調整（金額 ×0.69、回合 ×0.70）；未定價模型：<synthetic>；前綴增量、build 開頭前綴、design 站主對話佔比、plan 站耗時 sessions 檔沒有，未量；結論：plan 總花費超過門檻，建議退回 survey,build,verify（改 profile 由使用者決定）。

## 完成紀錄

你選把站 agent 的設定退回 survey、build、verify 三站，這條因此關閉；改動還留在工作樹，沒有提交。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit aea379a12
