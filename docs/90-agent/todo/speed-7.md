---
label: speed
title: 唯讀 git 查詢不當成 merge
description: 預答關卡下 git merge-base、git cherry 這類唯讀查詢不歸類為 merge，不再卡住 implementer 等人核准
state: done
done:
  at: 2026-11-12
  sha: 37ba7b6ca
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：docs/90-agent/reports/2026-11-11-build-parallelism.md，session 5d0f1b0f（2026-11-07-patrol）列。
事實：task 9 的 implementer 跑 `git merge-base --is-ancestor e7ad5a323 main; git cherry -v main <branch>; git worktree list; git status --short`，PreToolUse:Bash 回 permissionDecision ask，理由「this task's gates are pre-answered (task.js preanswer), so `merge` waits for a person — land's merge」；這串指令沒有一個會合併，卻等了 94.1 分鐘，build 結尾從 23:06 拖到 00:28。
要改：守門把指令歸類為 merge 時，只認會寫入的合併動作，`merge-base`、`cherry`（不帶 -pick）這類唯讀子命令不算。與 away-9 的判官盤點相關，若判官列表已涵蓋此條，以其結論為準。
完成條件：一個測試把上面那串指令餵給守門的分類，得到不需等人；真的 `git merge <branch>` 仍然等人。

2026-11-12 驗證（task-20261111T232250）：分類本身已由 563a0809c 修好；B 組補的 `tests/guard-readonly-chain.test.js` 把上面那串指令整串餵給 preanswerHit 得 null，`git merge br` 仍得 merge（commit 37ba7b6ca）。完成條件成立。

## 驗收證據

2026-11-30 實跑輸出（speed-7.txt，23 行）：

```text
$ node --test tests/guard-readonly-chain.test.js
TAP version 13
# Subtest: the reported read-only chain hits no pre-answer stop and writes nothing
ok 1 - the reported read-only chain hits no pre-answer stop and writes nothing
  ---
  duration_ms: 4.9128
  type: 'test'
  ...
# Subtest: git merge still stops, alone or after the chain
ok 2 - git merge still stops, alone or after the chain
  ---
  duration_ms: 0.2508
  type: 'test'
  ...
1..2
# tests 2
# suites 0
# pass 2
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 88.6636
```

## 完成紀錄

守門把整串唯讀 git 查詢分成唯讀，不再當成 merge。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit 37ba7b6ca
