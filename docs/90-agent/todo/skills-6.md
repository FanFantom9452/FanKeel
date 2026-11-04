---
label: skills
title: 主 skill 壓到 30000 詳細設計
description: 主 skill 現為 44043 位元組，30000 目標做不到；詳細設計待討論
state: decision
link: skills/fankeel/SKILL.md
---

來源：使用者說「先這樣 我們之後做詳細設計」。skill-slim 計畫在 tests/skill-size.test.js 把 skills/fankeel/SKILL.md 的上限釘在量到的 44100，而不是原定的 30000。保留清單約 31.4k、Subagents 段約 9.3k，要再往下壓就得刪掉保留下來的規則，所以需要先討論詳細設計：哪些規則可改由程式碼承載、哪些段落能拆出去。

證據：
- F:/ymlab/fankeel/.claude/worktrees/bold-clarke-b6690a/.fankeel/build/task-20261104T121931/build-g7.md
- docs/90-agent/judgements/2026-11-04-slim-core-concepts.md（逐條列出每條規則的程式碼載體）
