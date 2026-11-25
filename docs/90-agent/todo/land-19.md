---
label: land
title: land claude/*｜刪不乾淨
description: 現在：`skills/fankeel-land/SKILL.md` 第 489 行叫 land agent 對 claude/* 確認行跑 git worktree remove，Windows 上含 junction 的樹被取消註冊但目錄仍在。缺什麼：沒有 CLI 把 claude/* 樹送進 removeWorktree（`scripts/residue.js` 只有 --root、--sweep、--dry-run）。不補會怎樣：claude/* 殘留目錄永遠清不掉。
state: done
done:
  at: 2026-11-25
  sha: c7554d1b8
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：audit, task-20261124T070856, skills/fankeel-land/SKILL.md:489；scripts/residue.js:787
要做成：residue.js 加旗標（如 --remove <path> 呼叫 lib/worktree.js removeWorktree），或改 SKILL.md 措辭；SKILL.md 已達 33400 byte 上限，新增字要等量刪減。
完成條件：claude/* 步驟經 removeWorktree 移除確認的樹，且測試釘住含 junction 的樹移除後不留目錄。

## 完成紀錄

residue 刪 claude/* 分支與 worktree 會清乾淨. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit c7554d1b8
- commit 6a4208895
- commit 865d3d41b
- commit bcf26aaa0
- commit ba8dc0914
- commit af290794d
- commit 8aef32972
