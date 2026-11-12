---
label: record
title: 完結任務卡與可重開歷程
description: 收工時把每站報告、關卡回答、判決、攔截、花費、commit 與檔案樹合成一張提交進專案的任務卡，station 可逐站重開，之後的 agent 從固定路徑讀
state: done
done:
  at: 2026-11-12
  sha: 326a05379
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：判決 docs/90-agent/judgements/2026-11-11-task-closing-card.md；使用者在 task-20261111T131810 design 關卡的原話：「我希望可以還原整個流程…收工的時候產生…簡單版本的任務卡…類似 PR 的感覺…我離開回來後還有地方可以 REVIEW…之後任務的 AGENT 也可以回來看」。

前置：「離開後自動工作流不被誤攔截」那個任務先收工（卡片的攔截欄讀它新增的攔截日誌，日誌每行帶 task 欄）。

現況：換站時 task.js stage 已把上一站報告遮罩後提交到 docs/90-agent/records/task-<started>/（scripts/task.js:1043）；關卡回答檔、land 報告、context 沒提交；現有小卡（lib/taskcard.js）是本機快取、只給 14 天、沒有逐站連結、每站花費、commit、檔案樹、攔截。station 的 page 路由（lib/gatepage.js）不放行 records 底下的檔。

要做（判決 Summary 第 6 節）：留存（換站時多提交回答檔，收工補 land.md 與 context.md）、合成（task.js land 之後寫 card.md 並提交，card.html 放 build 目錄）、station 入口（This session 頁小卡擴成整張、逐站可重開、手機完成分頁連過去、右側 Pane 連結）、讀法（固定路徑、record.js show 印卡片路徑、月紀錄加連結）。

要問使用者：提交的卡要不要寫幾點幾分（docs/03-decisions/2026-10-30-weekly-facets.md:23 曾不希望公開工作時段）。

完成條件：一個從 survey 走到 land 的任務收工後，docs/90-agent/records/task-<started>/ 底下有 card.md、每一站的報告與回答；卡片列出要求、決定、拆出的任務數、每站耗時與 token、commit、檔案樹、本任務的攔截彙總，每一欄各有一條測試；station 的 This session 頁能從卡片點開每一站當時的關卡畫面，transcript 被刪掉的任務也打得開；record.js show 印出卡片路徑。

## 完成紀錄

收工時留任務卡，station 的 session 頁多一個卡片分頁可重開歷程。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit 42e284339
- commit 1f442b9e3
- commit 7608722e8
- commit d5dd7a977
- commit 0716dd6c5
- commit 326a05379
