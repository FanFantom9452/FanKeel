---
label: verify
title: verify 變異者用 worktree
description: 會改檔的 adversary 與 mutator 現在在共用工作樹上跑，不能並行也有互撞風險；implementer 早已用 worktree 隔離
state: ready
link: docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md
---

來源：docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md §四(2)。缺口：skills/fankeel-verify/SKILL.md:292-293 寫會改動工作樹的 adversary 不能與其他東西並行；mutator 在共用樹改檔、跑測試、還原並以 git diff --stat 證明；implementer 已用 isolation "worktree"（skills/fankeel-build/SKILL.md:258）。第一刀前先查：在 .claude/worktrees/<x> 內 node --test 跑不跑得動（node_modules 不隨 worktree 來），此點未驗。查通後，在 skills/fankeel-verify/SKILL.md 的 adversary／mutator 派出範本加 isolation: "worktree"（照 build:258 寫法），並簡化 agents/fankeel-mutator.md 的還原證明。完成條件：worktree 內 node --test 實測通過的輸出留在完成紀錄；派出範本含 isolation；SKILL.md:292-293 的並行限制改寫成符合新行為。
