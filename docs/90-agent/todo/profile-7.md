---
label: profile
title: design｜`design.skill`未注入
description: 現在：`skills/fankeel-design/SKILL.md` 說 mockup 規則會列出 `design.skill` 的每一項，但 lib、hooks、scripts 沒有任何程式讀 `design.skill`。 缺什麼：把那句改成照實說：design 站自己從 task.js profile show 讀 `design.skill`。 不補會怎樣：使用者設了 `design.skill`，design 站等一句永遠不會注入的規則，設定被默默忽略。
state: ready
link: skills/fankeel-design/SKILL.md
---

來源：profile-5 的鍵對規則對照表（docs/90-agent/reference/profile-keys.md 的 design.skill 列，2026-11-18 TODO 全表盤點）。證據：以引號包住的 design.skill 在 lib、hooks、scripts 掃不到任何一行；lib/stages.js 的 design.mockup 規則（約 269、626 行）也沒提到它。判決是改規則：skill 文字照實說怎麼讀，而不是新增一條注入。
要做成：skills/fankeel-design/SKILL.md 約 144 行 the injected mockup rule names them all 改成 read design.skill from task.js profile show and load every entry。
完成條件：那句不再說 injected、改說從 task.js profile show 讀；profile-keys.md 的 design.skill 列判決改成一致，tests/hook-reads-profile.test.js 仍綠。
