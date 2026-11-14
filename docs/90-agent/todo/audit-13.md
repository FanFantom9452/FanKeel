---
label: audit
title: audit｜被拒的刪減會重提
description: 現在：審查技能的 SKILL.md 沒有任何被拒提議的紀錄。 缺什麼：使用者拒絕的刪減沒有寫下來，下次 audit 不知道。 不補會怎樣：同一條刪減可能每次 audit 都再提一次；目前沒有證據顯示真的重複發生，優先序低。
state: done
done:
  at: 2026-11-14
  sha: 121d236c2
  disposition: done
---

來源：docs/90-agent/judgements/2026-11-13-video-five-repos.md 看過但不拿第二項；借自 shadcn/improve skills/improve/SKILL.md:68,93。要變成：audit 把被拒絕的提議寫進一份紀錄，下次 audit 先讀它，不再提同一條。優先序低，沒有重複發生的證據。
完成條件：audit 被拒絕的提議寫進一份紀錄，下次 audit 讀它並不再提同一條，有測試或檢查釘住。

## 完成紀錄

docs-audit 多了 --reject，被拒的提議記進 audit.json，下次列候選時略過；audit skill 收尾前對每條被拒提議記一次。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-14-27ffc78a)

- commit 121d236c2
- commit 471ec8cd3
