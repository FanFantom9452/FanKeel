---
label: foreign
title: 別專案試跑｜Trovara 試跑中
description: 現在：2026-11-19 起本機的 Trovara 一週內的任務都走 fankeel，數崩壞的量具 `scripts/sessions.js` --breakdowns 已經有了，會數 verify 退回 build、沒到 land 就停下、hook 拒絕的操作、hook 逾時或出錯各幾次。 缺什麼：要等 11-26 一週跑滿，跑一次 --breakdowns，把四個數字寫成報告。 不補會怎樣：不知道這套設計在別的 repo 上會崩幾次、哪一種最多，fankeel 好不好用的證據仍幾乎全來自這一個 repo。
state: done
link: scripts/sessions.js
group: 在別的專案跑一週
timing: on: 11-26
stamp: 2026-11-19
done:
  at: 2026-11-26
  sha: 91b132221
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：2026-10-09 工作流評審第六條（docs/90-agent/reports/2026-10-09-workflow-review.md）與同日 design 第 6 節。量具已在：node scripts/sessions.js --breakdowns --project <slug> --since <date> 數 verify 退回 build、沒到 land 就 stood down、fankeel hook 拒絕的 tool call、hook 逾時或出錯，每筆附時間。要做的：挑一個本機已有 .fankeel 的非 fankeel 專案，一週內的任務都走 fankeel；一週後跑上面那行，refused 已於 2026-10-09 對本機 transcript 核對過，正規式現在兩種形狀都吃；這一週還要核對的是 hookErrors 陣列裡一項長什麼樣，目前只見過空陣列。完成條件：docs/90-agent/reports/2026-11-26-trovara-trial.md 寫出四個數字與每筆的 session id，結論一句：這套設計在別的 repo 上崩了幾次、哪一種最多。

2026-10-25 盤點：使用者選定 Trovara（F:/ymlab/SBIR/ProjectWorkspace/Trovara）作為跑一週的專案，條目維持 Blocked，等那一週跑完。

2026-11-01 教授談話（語音 261101_151532.txt L1022–L1051）：跑一週的專案由 Trovara 改為 RH，也就是教授的專案。要先 clone，裝好 Lumos X 與 Remote X，照它的 README 設好 Datapath，並從 NAS 同步資料，才跑得起來。談話另提到德隆是設計文件超過一個 context 的案例（L687–L797），那是同事試的，不是這位開發者。條目維持 blocked，等 RH 環境備妥並跑滿一週。

2026-11-18 TODO 全表盤點 survey：RH 只有 AGENTS.md 與 CLAUDE.md，環境一直沒備妥。使用者說 RH 那個先刪、先拿本地 Trovara 測試，所以跑一週的專案改回本機的 Trovara（F:/ymlab/SBIR/ProjectWorkspace/Trovara），RH 的 clone、Lumos X、Remote X、Datapath 與 NAS 同步不再是開始的條件，條目改為 ready。做法與完成條件照第一段：一週內 Trovara 的任務都走 fankeel，一週後跑 --breakdowns，寫出四個數字的報告。

2026-11-19 TODO 全表盤點（第二輪）survey：使用者選了「今天開始」，一週試跑從 2026-11-19 起算，條目由 ready 改為 blocked，等到 11-26。那天在這個 repo 跑 node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace --since 2026-11-19（--project 是 .claude/projects 底下的資料夾名），把 verify 退回 build、沒到 land 就停下、hook 拒絕、hook 逾時或出錯四個數字與每筆的 session id 寫進 docs/90-agent/reports/2026-11-26-trovara-trial.md，再看 hookErrors 陣列裡一項長什麼樣。

完成條件：docs/90-agent/reports/2026-11-26-trovara-trial.md 寫出四個數字與每筆的 session id，結論一句說這套設計在 Trovara 上崩了幾次、哪一種最多。

2026-11-26 TODO 全表盤點 plan：Trovara 的 transcript 在 `projects/F--ymlab-SBIR-ProjectWorkspace`（session 的 cwd 是 ProjectWorkspace，不是 Trovara 子目錄），上面的 `--project` 已改；報告檔名改為 2026-11-26-trovara-trial.md。

## 完成紀錄

Trovara 一週 14 個 session 的四個數字寫成報告：hook 拒絕 84 次最多，20 筆 hook 錯誤全是 fankeel 自己的 Stop 提醒；計數問題另立 sessions-5。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 91b132221
- commit 835688c83
