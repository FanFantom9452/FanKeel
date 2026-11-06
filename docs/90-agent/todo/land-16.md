---
label: land
title: 實走一次 worktree land
description: worktree bounded 的新 land 順序還沒有真實任務走過一次
state: ready
link: skills/fankeel-land/SKILL.md
timing: if: 下一個 bounded 以上的任務進到 land
---

來源：2026-11-07 task-20261106T192215 改了 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md 的 worktree 順序（worktree 裡 suite → land.js merge → main 上 2a → task.js land → npm test → land.js clean），但這個任務本身沒開 worktree，順序只靠閱讀與 unbumped 的測試驗過。
要做：下一個 bounded 任務 land 時照文件一步一步做，記下哪一步被腳本拒絕或文件沒寫到（特別是 clean 之後 task.js land 的 blocker、主 checkout 跑 npm test 留不留紀錄）。
完成條件：一個 fk/<id8> 任務照文件順序收尾成功，task.js land 有記錄，文件與實際一致；不一致的地方已修正。
