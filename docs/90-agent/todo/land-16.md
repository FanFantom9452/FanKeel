---
label: land
title: 收尾｜worktree 新順序沒走過
description: 現在：任務在獨立工作目錄（worktree）裡做完後的收尾（land）順序，文件已改寫並補上漏掉的兩步，但只靠閱讀和鎖住文字的測試驗過。 缺什麼：一個 fk/<id8> 分支的任務照新順序完整收尾，並留下 `task.js land`（記錄任務已收尾的指令）的紀錄。 不補會怎樣：文件和腳本實際的要求若對不上，要等真的收尾、某一步被腳本拒絕時才會發現。
state: done
link: skills/fankeel-land/SKILL.md
timing: if: 下一個 bounded 以上的任務進到 land
done:
  at: 2026-11-14
  sha: 8e9037a53
  disposition: done
  session: 27ffc78a-d0f9-4068-8502-5acb1d0995ea
---

來源：2026-11-07 task-20261106T192215 改了 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md 的 worktree 順序（worktree 裡 suite → land.js merge → main 上 2a → task.js land → npm test → land.js clean），但這個任務本身沒開 worktree，順序只靠閱讀與 unbumped 的測試驗過。
要做：下一個 bounded 任務 land 時照文件一步一步做，記下哪一步被腳本拒絕或文件沒寫到（特別是 clean 之後 task.js land 的 blocker、主 checkout 跑 npm test 留不留紀錄）。
完成條件：一個 fk/<id8> 任務照文件順序收尾成功，task.js land 有記錄，文件與實際一致；不一致的地方已修正。

2026-11-13 TODO 全表盤點：對照 605f7e5a 的 worktree land（merge a15381dfe）與 1cc1b6fac，文件漏了兩件事，已補進 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md：main 先合進 fk/<id8> 再跑 suite；整個順序要在 record 還 active 時跑，否則 task.js land 拒絕（No active entry for this session）。tests/worktree-land-order.test.js 鎖住這兩句。還沒有一個 fk/<id8> 任務照新順序完整收尾並留下 task.js land 紀錄，所以這條不關。`.fankeel/worktrees/605f7e5a` 與 `48f63efa` 兩個殘留目錄是誰留的還沒查。

2026-11-14 TODO 全表盤點：對照 task-20261113T134726（fk/3e073ad0，merge 2d445bcb3）。實際順序是 worktree 裡完整 suite（8444 通過 @ f45720ebc）→ land.js merge → main 上 chore: 0.220.0（3849cb825）→ task.js land（record 還 active，有 land 紀錄）→ land.js clean（worktree 與分支都已清掉，clean 重寫了 task card eb8e6c7fb），和文件一致。不一致的一處：main 在分叉後多了 12 個 commit，這次沒有先把 main 合進 fk/3e073ad0，land.js merge 和 task.js land 都沒擋，suite 紀錄只代表分支頂端；已在 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md 寫明沒有腳本檢查這一步，tests/worktree-land-order.test.js 鎖住。main 上的 npm test 有沒有跑，repo 裡沒有紀錄可查。完成條件已滿足，以這次文件修正的 commit 關閉。605f7e5a、48f63efa 兩個殘留目錄不屬於本條。

## 驗收證據

2026-11-30 實跑輸出（land-16.txt，47 行，末 40 行）：

```text
  ...
# Subtest: land.js merge does not check that main was merged into the branch
ok 2 - land.js merge does not check that main was merged into the branch
  ---
  duration_ms: 0.2844
  type: 'test'
  ...
# Subtest: land skill: main is merged into fk/<id8> before the worktree suite, and the order runs while the record is active
ok 3 - land skill: main is merged into fk/<id8> before the worktree suite, and the order runs while the record is active
  ---
  duration_ms: 2.678
  type: 'test'
  ...
# Subtest: development guide says the same two things, and that nothing checks the merge
ok 4 - development guide says the same two things, and that nothing checks the merge
  ---
  duration_ms: 0.9472
  type: 'test'
  ...
# Subtest: users.md names station v2 at /v2 and the versions station-ui/package.json pins
ok 5 - users.md names station v2 at /v2 and the versions station-ui/package.json pins
  ---
  duration_ms: 0.7425
  type: 'test'
  ...
# Subtest: land skill: a red or cut-off land resumes from land.js resume, which runs nothing
ok 6 - land skill: a red or cut-off land resumes from land.js resume, which runs nothing
  ---
  duration_ms: 0.484
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 80.5773
```

## 完成紀錄

land skill 與開發指南的失敗段改成先跑 land.js resume，照它印的下一步續跑。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-14-27ffc78a)

- commit 8e9037a53
- commit 6a6daf4fb
