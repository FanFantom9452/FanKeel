---
label: land
title: land｜站agent沒跑land stay
description: 現在：land 交給站 agent、又停在非基底分支時，規則要問併回或留在分支並跑 task.js land stay，但站 agent 不能直接問人，也沒人在 gate 後補跑。 缺什麼：規則沒寫 gate 答完由誰記錄整合決定。 不補會怎樣：session 檔沒有 land 紀錄，分支距離與「推所有遠端？」都不會出現，未備份的分支被安靜放著。
state: done
link: skills/fankeel-land/SKILL.md
done:
  at: 2026-11-18
  sha: 95813489c
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：skills/fankeel-land/SKILL.md 的「Off the base with no worktree, the profile does not count」一段要求用 AskUserQuestion 問「併回 <base>／留在 <branch>／暫停」，留在就跑 task.js land stay；「Record the choice」一段要求整合定案後跑 task.js land。scripts/task.js 的 cmdLand 會把 integration、branch 與 gap（ahead、behind、days、unpushed）寫進 session 檔，並印 branch: 行與 push: ask 行。Trovara 那次的 land 站 agent 只寫「沒跑 task.js land merge」，沒有跑 stay；session 檔裡沒有 land 欄位。結果分支 feat/role-workbench 領先 main 684 筆、岔出約 9 天，超過 branch.limit 預設 3d,100，而 origin 與 gitea 都沒有這條分支，684 個 commit 只在一台機器上，規則本該問一次「推所有遠端？」，這題沒出現。
要決定：二選一或並用——(a) 站 agent 在 handoff 的 gate 加一題整合選項（併回／留在），主控在 gate 答完後依答案跑 land.js merge 或 task.js land stay；(b) 站 agent 自己在收尾前就跑 task.js land stay（交棒代答時「留在」是 Recommended），並把它印的 branch:／push: 行原樣放進報告與 gate。也要定交棒中 push: ask 那題怎麼處理（照規則 push 會被排進收工清單）。
完成條件：一個測試或 eval：站 agent 跑 land、HEAD 不在基底且沒有 worktree 時，收工後 session 檔有 land.integration（stay 或 merge），報告含 task.js land 印的 branch: 行；距離超過 branch.limit 時 gate 或收工清單出現「推所有遠端？」。

## 完成紀錄

stage agent 的 land 閘門會等 task.js land. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 95813489c
