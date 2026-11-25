---
label: audit
title: audit 技能｜沒提 sweep
description: 現在：`skills/fankeel-audit/SKILL.md` 的 residue 段把 residue.js 寫成掃描器，沒提 --sweep（刪用完的 worktree、分支、孤兒 agent 目錄、舊暫存樹，由 land 執行）和 --dry-run。 缺什麼：一句話點出這兩個旗標並連到 scanners.md。 不補會怎樣：讀 audit 技能的人不知道 residue.js 會刪東西。
state: done
done:
  at: 2026-11-25
  sha: 6d9008736
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：audit, task-20261124T070856, skills/fankeel-audit/SKILL.md:88-92
要做成：residue 段加一句，點名 --sweep 與 --dry-run，並連到 docs/01-guide/scanners.md 的 residue 段。
完成條件：該段含 --sweep 與 --dry-run 與 scanners.md 連結，且檔案仍在位元組預算內（跑 todo-check 與預算測試）。

## 完成紀錄

audit skill 提到殘留 sweep，測試釘住. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 6d9008736
- commit 2fd64bcfa
- commit f7d0c191f
