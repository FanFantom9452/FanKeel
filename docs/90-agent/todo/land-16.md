---
label: land
title: 收尾｜worktree 新順序沒走過
description: 現在：任務在獨立工作目錄（worktree）裡做完後的收尾（land）順序，文件已改寫並補上漏掉的兩步，但只靠閱讀和鎖住文字的測試驗過。 缺什麼：一個 fk/<id8> 分支的任務照新順序完整收尾，並留下 `task.js land`（記錄任務已收尾的指令）的紀錄。 不補會怎樣：文件和腳本實際的要求若對不上，要等真的收尾、某一步被腳本拒絕時才會發現。
state: ready
link: skills/fankeel-land/SKILL.md
timing: if: 下一個 bounded 以上的任務進到 land
---

來源：2026-11-07 task-20261106T192215 改了 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md 的 worktree 順序（worktree 裡 suite → land.js merge → main 上 2a → task.js land → npm test → land.js clean），但這個任務本身沒開 worktree，順序只靠閱讀與 unbumped 的測試驗過。
要做：下一個 bounded 任務 land 時照文件一步一步做，記下哪一步被腳本拒絕或文件沒寫到（特別是 clean 之後 task.js land 的 blocker、主 checkout 跑 npm test 留不留紀錄）。
完成條件：一個 fk/<id8> 任務照文件順序收尾成功，task.js land 有記錄，文件與實際一致；不一致的地方已修正。

2026-11-13 TODO 全表盤點：對照 605f7e5a 的 worktree land（merge a15381dfe）與 1cc1b6fac，文件漏了兩件事，已補進 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md：main 先合進 fk/<id8> 再跑 suite；整個順序要在 record 還 active 時跑，否則 task.js land 拒絕（No active entry for this session）。tests/worktree-land-order.test.js 鎖住這兩句。還沒有一個 fk/<id8> 任務照新順序完整收尾並留下 task.js land 紀錄，所以這條不關。`.fankeel/worktrees/605f7e5a` 與 `48f63efa` 兩個殘留目錄是誰留的還沒查。
