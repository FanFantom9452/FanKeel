---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 — plan 索引

**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

這輪做七條 TODO：設計檔裡的 land 步驟紀錄、land 鎖、audit 被拒紀錄三段，加上 survey 定好範圍的監控站頁鍵（station-100）、鑽入格查修再拍（station-96）、跨專案查（why-2）、worktree 收尾對文件（land-16）。超過一份 plan 三個 task 的上限，所以照 fankeel-plan 的拆組規則切成五組，各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。沒有設計段落的組，範圍就是 survey 報告 `.fankeel/build/task-20261113T220349/survey.md` 的那一條和它連到的 TODO 條目。

整套量速（test-19）不在任何一組：使用者在 survey gate 定了它在 verify 單獨跑三次、沒有 implementer 同時在跑，所以由 verify 執行並寫回 docs/90-agent/todo/test-19.md。

設計檔的未驗證點已在排 plan 時查清：scripts/docs-audit.js 自己會產生候選，`sweep()` 的第 2 節（:588，成對頁面，即 merge 候選）、第 3 節（:668，已落地的 plan，即 move 候選）、第 5 節（:739，沒人指到的頁，即 cut 候選）。所以略過 rejected 落在 docs-audit.js 的 sweep；程式碼刪減由 reviewer 提出，那一半落在 skills/fankeel-audit/SKILL.md 給 reviewer 的 brief。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `scripts/land.js` | A | E | `resume` 動詞：`node <plugin>/scripts/land.js resume --session <id>`，exit 0，不執行任何步驟；每步一行 `<step> <done\|begun\|pending>[ <data>]`，順序 `merge`、`version`、`record`、`card`，data 是 merge 的 sha、version 的 `<from> -> <to>`、record 的 anchor；最後一行 `next: <該跑的指令>`，四步都 done 時 `next: none`；task 沒有 land-log 時只印一行 `no land-log for task-<started>` |
| `skills/fankeel-land/SKILL.md` | E | A | A 組不改這頁；E 組把失敗段（現 :386-388）改成先跑上面的 `land.js resume --session <id>`，照它印的 `next:` 接著做 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A land 紀錄與鎖 | [2026-11-14-todo-sweep-a-land.md](2026-11-14-todo-sweep-a-land.md) | §1 land 步驟紀錄（除 SKILL 失敗段那一條）、§2 land 鎖、成功條件前兩條 | `lib/landlog.js`, `scripts/land.js`, `scripts/version.js`, `scripts/record.js`, `tests/landlog.test.js`, `tests/land.test.js`, `docs/90-agent/todo/land-17.md` | 650 | `land.js resume` | none |
| B audit 被拒紀錄 | [2026-11-14-todo-sweep-b-audit.md](2026-11-14-todo-sweep-b-audit.md) | §3 audit 被拒紀錄、成功條件第三條 | `scripts/docs-audit.js`, `tests/docs-audit.test.js`, `skills/fankeel-audit/SKILL.md`, `docs/90-agent/todo/audit-13.md`, `docs/90-agent/todo/retro-2.md`（新條目：slimmer、retro 的被拒提議） | 300 | none | none |
| C 監控站 | [2026-11-14-todo-sweep-c-station.md](2026-11-14-todo-sweep-c-station.md) | survey：station-100、station-96 | `lib/station.js`（1505 行，Modify 必須寫行範圍）, `assets/station/diagram.js`, `.fankeel/render.json`, `tests/station-list-pkey.test.js`, `tests/render-drill-cells.test.js`, `docs/90-agent/todo/station-100.md`, `docs/90-agent/todo/station-96.md` | 250 | none | none |
| D 跨專案查 | [2026-11-14-todo-sweep-d-why.md](2026-11-14-todo-sweep-d-why.md) | survey：why-2 | `scripts/why.js`, `tests/why.test.js`, `docs/90-agent/todo/why-2.md` | 200 | none | none |
| E land 文件 | [2026-11-14-todo-sweep-e-landdoc.md](2026-11-14-todo-sweep-e-landdoc.md) | §1 SKILL 失敗段那一條；survey：land-16 | `skills/fankeel-land/SKILL.md`, `docs/01-guide/development.md`, `tests/worktree-land-order.test.js`, `docs/90-agent/todo/land-16.md` | 150 | `skills/fankeel-land/SKILL.md` | A |

build order: A, B, C, D 同時；E 等 A。
