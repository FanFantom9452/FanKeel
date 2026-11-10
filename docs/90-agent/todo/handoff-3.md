---
label: handoff
title: stage agent 報告寫錯樹
description: 有自己 worktree 的任務，stage agent 把報告寫在 worktree 底下，gate hook 與 await 卻讀主樹，gate 因此被拒
state: done
link: hooks/gate.js
done:
  at: 2026-11-10
  sha: fe8c431a0
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：task-20261109T210324 的 survey（2026-11-10）。任務用 worktree: bounded 開了 .fankeel/worktrees/74139e7c，survey 的 fankeel-brain 把報告寫到 .fankeel/worktrees/74139e7c/.fankeel/build/task-20261109T210324/survey.md；同時 await.js 的 survey.md.await 標記和 hooks/gate.js 都在主樹的 .fankeel/build/task-20261109T210324/ 底下，gate 因此回報檔案不存在而拒絕。這次是請 stage agent 把同一份報告重寫到主樹路徑才過關；build 與 verify 是在派工 prompt 裡寫明主樹路徑才避開。要做成：讓 brain 的 handoff 路徑與 gate、await 的讀取路徑從同一個函式得出（lib/handoff.js 已有 Desktop worktree 的處理，但只認 .claude/worktrees），完成的判準是一個帶 .fankeel/worktrees 的任務在不額外提示路徑時，survey 的 gate 能直接送出，並有測試覆蓋。

## 完成紀錄

worktree 裡的任務寫出較新的 gate 報告時，gate hook 會改讀那一份。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit fe8c431a0
