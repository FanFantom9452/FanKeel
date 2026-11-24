# plan — worktree gc

docs/90-agent/plans/2026-11-24-worktree-gc-index.md — 10 tasks in 4 groups (fk/c0702a43 ac3542f48)

A core — docs/90-agent/plans/2026-11-24-worktree-gc-a-core.md
1. `removeWorktree` 共用移除 — lib/worktree.js, tests/worktree-remove.test.js
2. sweep 認得 fk、暫存樹、孤兒目錄，並以作者身分判已落地 — scripts/residue.js, tests/residue-sweep-gc.test.js
3. 閒置數、待確認的 `claude/*`、`worktreeLine` 與 `--dry-run` — scripts/residue.js, tests/residue-sweep-gc.test.js

C surface — docs/90-agent/plans/2026-11-24-worktree-gc-c-surface.md
4. `worktree.limit` 鍵與它的兩份文件 — lib/profile.js, docs/01-guide/profile.md, docs/90-agent/reference/profile-keys.md
5. start 前 sweep、adopt 不抄已不在的 worktree — scripts/task.js, tests/adopt-worktree-gone.test.js
6. orient 與 land 的 `worktrees:` 行、land gate 退回 — scripts/orient.js, scripts/task.js, hooks/gate.js, tests/worktree-limit.test.js

B callers — docs/90-agent/plans/2026-11-24-worktree-gc-b-callers.md
7. land.js clean 改用 removeWorktree 並確認目錄不在 — scripts/land.js, tests/land-worktree-remove.test.js
8. commit.js 的 worktree 區塊改用 removeWorktree — scripts/commit.js, tests/land-worktree-remove.test.js

D docs — docs/90-agent/plans/2026-11-24-worktree-gc-d-docs.md
9. land skill 的 claude/* 提問 — skills/fankeel-land/SKILL.md
10. scanners.md 的 residue 一節 — docs/01-guide/scanners.md

build order: A → C → B 與 D 同時（B 的測試跑 `task.js start`，要等 C 改完）
constraints: 38 lines, from map.md
lint: index clean; a-core, c-surface clean; b-callers 16, d-docs 10 — all other-group promises
reviewer: 4 reviewers, 14 gaps — 12 fixed, 1 rejected (Modify on a new file is the plan skill's rule), 1 accepted as narrowing (orient prints nothing when only live worktrees exist; spec reworded)
intends: 20 paths, no neighbour
Delete: none

```json gate
{
  "plain": {
    "done": "我把 spec 拆成 4 組 10 個 task，派 4 個 planner 寫、4 個 reviewer 審，修掉 12 個缺口。",
    "result": "index 和四份計畫的 lint 只剩別組的承諾；順序是 A 先，C 第二，B 和 D 最後一起跑，因為 B 的測試會跑 C 改過的 task.js start。",
    "decide": "要不要進 build，以及交棒讓之後每站都走 Recommended，還是每站照問。",
    "risk": "計畫裡的程式碼都還沒跑過；junction 測試在 Windows 上會不會先紅，要等 build 才知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : worktree gc，照 4 組 10 個 task 進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 worktree-gc-index.md 的 10 個 task，A→C→B＋D；之後每站自動走 Recommended，push、合併等列收工清單。不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份計畫，但 verify、audit、land 的 gate 仍逐站問你。" },
        { "label": "Stay in Plan", "description": "計畫還要改：例如順序、task 拆法，或某組的範圍。" },
        { "label": "暫停 Plan", "description": "先停在 plan；next 設為「plan 待核准：worktree gc 4 組 10 task」。" }
      ]
    }
  ],
  "next": "plan 待核准：worktree gc 4 組 10 task"
}
```
