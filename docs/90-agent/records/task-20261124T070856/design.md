# design — worktree gc

gc 做進現有的 `residue.js --sweep`（判決 1A+2C+3B+4C）：補刪殘殼、自動清 fk／暫存／孤兒三種、`claude/*` 在 land 合成一題讓人確認、閒置數超過 `worktree.limit` 在 orient 與 land 提醒，`task.js start` 前多跑一次 sweep。

| file | change | dispatch |
|---|---|---|
| lib/worktree.js（新） | `removeWorktree(root, dir, { force })`：先不帶 force，成功後殘殼才 `rmSync` | implementer, opus |
| scripts/residue.js | sweep 加 fk/<id8>（清 entry 的 `worktree`）、兩種孤兒、24h 暫存樹、subject 落地、`claude/*` 待確認清單、`dryRun`／`--dry-run` | implementer, opus |
| scripts/commit.js:239、scripts/land.js:350 | 改用 `removeWorktree`，不帶 force | implementer, opus |
| scripts/task.js | start 前跑 sweep（失敗只印）；land 報告印 `worktrees:` 行與 kept 清單 | implementer, opus |
| scripts/orient.js、lib/profile.js、hooks/gate.js | `worktrees:` 一行；新鍵 `worktree.limit`（10）；超限 land gate 缺那行就退回 | implementer, opus |
| skills/fankeel-land/SKILL.md | `claude/*` 合成一題，離開模式列收工清單 | implementer, sonnet |
| tests/residue-sweep-gc.test.js | a–g 七種 fixture，含 junction；不帶 force 被拒的一條 | implementer, opus |
| docs/01-guide/scanners.md、profile.md | 新種類與新鍵 | implementer, sonnet |

proves it done: tests/residue-sweep-gc.test.js — a、c、d、e、f 清掉，b（active）與 g（claude/*）留下，junction 目標檔還在，a 的 entry 沒有 `worktree`；dryRun 同清單零刪除。現在紅。
against the map: .fankeel/map.md 沒有 residue／worktree 條目；兩份 planned 計畫不衝突；`docs/90-agent/records/2026-11.md:83` 的承諾保留（程式不碰 claude/*）。
unverified: Desktop app 在 `claude/*` 分支被刪後會怎樣，沒有看過。
spec: docs/90-agent/plans/2026-11-24-worktree-gc-design.md（fk/c0702a43 80a7cf9fe）；判決 docs/90-agent/judgements/2026-11-24-worktree-gc-open-points.md

read at design: scripts/residue.js
read at design: scripts/drive.js
read at design: lib/profile.js
read at design: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md
read at design: docs/90-agent/plans/2026-11-21-todo-patrol-d-shell-cleanup.md
upstream: none

```json gate
{
  "plain": {
    "done": "我請判官看了四個開放點，照它的 1A+2C+3B+4C 改寫 spec，並補上它挑出的兩個錯和四個洞。",
    "result": "gc 仍做在 residue.js sweep 裡；claude/* 改成 land 時問你一次，上限只算閒置的，開新任務前也會掃一次。",
    "decide": "照這份 spec 進 plan，或還要改哪一點。",
    "risk": "Desktop app 在分支被刪後會怎樣沒看過；junction 只在這台的 Node 24 和 Git 2.56 測過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : worktree gc，照判決改好的 spec 進 plan 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准照判決 2026-11-24-worktree-gc-open-points.md 改寫的 spec：1A+2C+3B+4C，加四個洞的修正。" },
        { "label": "Stay in Design", "description": "還有一點要改，例如 claude/* 的 24 小時門檻、上限 10，或 start 前跑 sweep。" },
        { "label": "暫停", "description": "先停在 design；next 設為「design 待核准：worktree gc spec（判決版）」。" }
      ]
    }
  ],
  "next": "design 待核准：worktree gc spec（判決版）"
}
```
