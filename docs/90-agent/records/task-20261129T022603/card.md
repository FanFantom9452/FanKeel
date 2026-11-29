# 任務卡：Pane TODO 列表 hover 漂移：先量實際格高，再修

總耗時：11h16m　拆出任務：無

## 要求

Pane TODO 列表滑鼠越往下、對到的列偏越多：先在桌面版量實際格高再修；順手把 TODO 區和任務區的模糊用語改清楚。

## 決定

- survey：Survey -> Design | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，分類 bounded 對嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : Pane TODO 列表 hover 漂移，validate --strict 失敗，怎麼走？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : Pane TODO hover 漂移，第二輪驗證過了，要進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-29 | 6m | 5k tok | [survey.md](survey.md) |
| design | 2026-11-29 | 18m | 46k tok | [design.md](design.md) |
| build | 2026-11-29 | 37m | 105k tok | [build.md](build.md) |
| verify | 2026-11-29 | 2m | 42k tok | [verify.md](verify.md) |
| build | 2026-11-29 | 12m | — | [build-2.md](build-2.md) |
| verify | 2026-11-29 | 2m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-29 | 9h59m | — | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3915

## 攔截

- 共 42 次
- guard other：8 次
- stop idle-stage：6 次
- gate preanswer：5 次
- guard merge：5 次
- budget other：3 次
- gate away-unanswered：2 次
- gate no-report：2 次
- guard controlled-stage：2 次
- guard delete：2 次
- guard launch：2 次
- gate handover：1 次
- gate handover-labels：1 次
- guard read-only-agent：1 次
- wake-gate other：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `d70469043` feat: pane-steps restores the session's step list
- `0d1f63ae7` feat: pane TODO wording, stage steps and probe ruler
- `4ed91f0dd` docs: pane comments and profile page match the new wording
- `95b5f308b` test: pane-todo page shows every group note; tasks-tab steps page
- `3a86f3dcb` fix: pane-steps guards each step index so plugin validate passes
- `2fb546b43` chore: 0.270.0
- `601d3958e` docs: sources Cited by and a frontmatter key, suite green
- `58e8055fa` docs: record for pane hover drift probe task
- `38e57011d` chore: 0.272.0
- `6024a07d5` docs: pane-38 in three sections, users.md line refs

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `render.json`
- docs/
  - 01-guide/
    - `profile.md`
  - 02-architecture/
    - `users.md`
  - 90-agent/
    - judgements/
      - `2026-11-28-template-first-design.md`
    - records/
      - `2026-11.md`
    - reference/
      - `sources.md`
    - todo/
      - `pane-38.md`
      - `pane-40.md`
- hooks/
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-steps.ts`
  - `pane-svg.ts`
  - `pane-tabs.ts`
  - `pane.ts`
- `package.json`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-audit/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `SKILL.md`
  - fankeel-explain/
    - `SKILL.md`
  - fankeel-init/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-phone/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
  - fankeel-retro-all/
    - `SKILL.md`
  - fankeel-stall/
    - `SKILL.md`
  - fankeel-station/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-upgrade/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
  - fankeel-weekly/
    - `SKILL.md`
- tests/
  - `pane-foot-labels.test.js`
  - `pane-lang.test.js`
  - `pane-picks-tab.test.js`
  - `pane-picks.test.js`
  - `pane-probe.test.js`
  - `pane-spend-donut.test.js`
  - `pane-status-groups.test.js`
  - `pane-status.test.js`
  - `pane-steps.test.js`
  - `pane-svg.test.js`
  - `pane-todo-press.test.js`
  - `pane-todo.test.js`
  - `pane.test.js`
