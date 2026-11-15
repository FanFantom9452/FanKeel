---
label: foreign
title: Trovara 分支｜待讀
description: 現在：Trovara 是經歷最多版 fankeel 變化的實際大專案，99 條分支、3492 個 commit，目前在 feat/role-workbench。 缺什麼：還沒回頭讀它的分支，看各版 fankeel 在它上面留下什麼痕跡。 不補會怎樣：fankeel 的改動只用本 repo 驗證，看不到大專案上的真實磨損。
state: done
link: F:/ymlab/SBIR/ProjectWorkspace/Trovara
done:
  at: 2026-11-15
  sha: 40a43f28d
  disposition: done
  session: f0fcb7d0-cee6-4084-8d3c-593439307a36
---

來源：2026-11-15 卡頓取證任務收工後，使用者說「之後去看 TROVARA 的 BRANCH，他是一個經歷過最多版本 FANKEEL 變化的實際大專案」。Trovara 在 F:/ymlab/SBIR/ProjectWorkspace/Trovara，最早的 commit 是 2026-03-19，現有 99 條分支（feat/、archive/、docs/ 等），目前分支 feat/role-workbench，有 .fankeel/。要做的：讀它的分支與各分支上的 fankeel 痕跡（任務紀錄、build 報告、commit 形狀、被 hook 拒絕或退回的次數），對照 fankeel 的版號，找出在大專案上反覆出現的問題。可搭配 foreign-1 的 scripts/sessions.js --breakdowns --project Trovara。
完成條件：docs/90-agent/reports/<date>-trovara-branches.md 列出讀過的分支、每條反覆出現的問題附證據（分支、commit 或紀錄路徑），以及哪些該開成 fankeel 的 TODO。

## 完成紀錄

讀完 Trovara 的分支，報告在 docs/90-agent/reports/2026-11-15-trovara-branches.md，列出反覆出現的問題與證據，並開了 land-18、await-25。

- commit 40a43f28d
