---
label: land
title: 收工指令｜不只一條
description: 現在：收工時 session 結尾把 `land.js clean`、`git worktree remove` 等多條指令交給使用者自己打，`skills/fankeel-land/SKILL.md` 第 7 步與 `lib/stages.js` 的 land 規則（還剩什麼: 收工清單 verbatim）允許報告列指令。 缺什麼：沒有任何檢查擋下結尾列多條指令；guard 只在刪除經過 guard 時才排進 queued.sh。 不補會怎樣：使用者每次收工要打多條指令，違反收工只跑一條 queued 檔的設計。
state: decision
accept: 48ae17c87314bb0b81fc621eb39bb0c28b9f2228fa8a5f17dd63925d5d0f58eb
---

來源：user 2026-11-30，session ba97e2ca，task-20261130T125112；「為什麼你結尾每次都要留一個 land clean 給我」。

## 要做的
- skills/fankeel-land/SKILL.md 第 7 步改成：結尾最多只提 queued.sh 一個檔並說明裡面有什麼，task.js down 後能自己跑的清理（land.js clean、暫存 worktree）由 session 自己跑。
- lib/stages.js land 規則同步改寫，不再讓報告列指令。
- scripts/record.js 或 scripts/gate.js 加檢查：land 報告若列出多於一條給使用者的指令就拒絕。方案待選。

## 驗收
- user: skills/fankeel-land/SKILL.md 「收工時我最多只跑一條指令，其餘 session 自己做完」

## 不算完成
- touch: hooks/guard.js
