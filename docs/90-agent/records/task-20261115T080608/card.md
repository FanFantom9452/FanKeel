# 任務卡：查 away 交棒後 session 自己停下的原因與能自己跑完的機制

總耗時：12h6m　拆出任務：19 個

## 要求

查近 100 個 session 裡交棒後自己停下的原因，並做一套讓它自己跑完又不掉品質的機制

## 決定

- survey：Survey -> Design | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意以架構級七站進 design 嗎？ → Go to Design (Recommended)
- plan：Plan -> Build | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意照八組 19 個 task 進 build 嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : 交棒後卡住要大聲說，沒有 render 畫面也進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : away 卡住修正，兩列已修，回 verify 重驗？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : 對手找到兩處與 spec 不符，回 build 修嗎？ → Back to Build (Recommended)
- verify：Verify -> Audit | fankeel : 兩列修好、10 敗都非本批造成，進 audit 嗎？ → Go to Audit (Recommended)
- audit：Audit -> Land | fankeel : 這批沒有文件失真，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-15 | 8h27m | 24k tok | [survey.md](survey.md) |
| design | 2026-11-16 | 36m | — | [design.md](design.md) |
| plan | 2026-11-16 | 28m | 5k tok | [plan.md](plan.md) |
| build | 2026-11-16 | 1h38m | 98k tok | [build.md](build.md) |
| verify | 2026-11-16 | 15m | 28k tok | [verify.md](verify.md) |
| build | 2026-11-16 | 8m | — | [build-2.md](build-2.md) |
| verify | 2026-11-16 | 10m | — | [verify-2.md](verify-2.md) |
| audit | 2026-11-16 | 2m | 2k tok | [audit.md](audit.md) |
| land | 2026-11-16 | 22m | 22k tok | [land.md](land.md) |

## 攔截

- 共 111 次
- budget other：33 次
- guard delete：28 次
- guard read-only-agent：25 次
- guard one-await：10 次
- gate preanswer：5 次
- guard push：3 次
- gate gate19-format：2 次
- guard claim：1 次
- guard launch：1 次
- stop idle-stage：1 次
- stop judgement-reply：1 次
- wrap-up other：1 次

## Commit

- `0697cf57a` docs: judgement 95 and design — handover stops made loud
- `8e615f9be` docs: task-20261115T080608 plan — away stuck, index and eight group plans
- `1663cbfc5` feat: plans may list Delete: paths, deletesOf
- `dc206a9af` feat: registry stuck record and handover deletes
- `80de0ae74` feat: guard lets a handover's listed deletions through
- `3ec2cc19f` fix: guard delete list refuses cd, case and bare entries
- `3a0e6e965` feat: every plan reader counts Delete: as a write
- `421dd8d47` feat: task.js stuck records where an away session is stuck
- `abfe1863e` feat: the wrap-up list shows stuck entries
- `a7b9c0e58` docs: Delete: serialises like Modify: in plan and subagent pages
- `0c8257aeb` feat: stopReason names the stuck exit; guard refuses more cd shapes
- `a2eaa5a75` fix: more plan readers count Delete: as a write
- `fade5024f` test: pin the stuck section's header and order in queued.sh
- `fe62f44a9` docs: worktree-mode sentence names Modify: or Test: only again
- `365de6c48` feat: handover question lists the plan's Delete: paths
- `376dde86d` feat: commit.js --unlock removes a stale index.lock during a handover
- `c0cb106d1` feat: stop hook keeps a handed-over session working, three nudges then stuck
- `5fc413f80` feat: StopFailure hook records a stuck entry
- `1623d44bb` feat: pane shows a handover as away and lists unseen stuck
- `db876d4d8` feat: phone shows a handover as away with a stuck line
- `aeddb0a7b` feat: handover gate refuses a missing Delete: list and records a gate stuck
- `55ea6b470` feat: commit.js retries once after removing a stale lock
- `092bb6413` docs: hook counts and flow follow the seventeenth hook
- `4a7e9c76a` feat: inject stamps spokeAt and opens with where the task is stuck
- `c46055050` test: pin the lock recheck and the active-session check in commit.js
- `3d0afc9d3` fix: stop hook tests for the non-handover and waiting branches; pages name the handover rule
- `ae447b1a8` fix: pane band shows a handover as away; stuck words live in the pane string table
- `507e2f96c` fix: phone stuck line is clipped and its text is escaped under test
- `26865a2e5` docs: away-stops page records the 2026-11-16 handover dispositions
- `6c3ef69a9` test: whole-sequence away simulation — listed delete, stuck, stop, inject
- `d34b9f16f` fix: handover gate scans every option, strips only ASCII paths, accepts sentence punctuation
- `61e1aea57` test: pin the removed-lock line on the conflict path and per block
- `ef60f18fb` fix: inject flattens and caps stuck text; pages name stop-failure.js
- `2890fa3ab` test: phone fixture rows and render cells for a handed-over card
- `652941f37` fix: close-out — windowsHide on pgrep, rules name the listed delete, judgement reply in handover, nudge reset
- `ce2a5d4ab` docs: registry fields for stuck, spokeAt, nudge and preanswer.deletes; citations follow the new lines
- `5113a782e` fix: requireConflicts counts a Delete: file as written
- `f1ac35b37` fix: a （手機） reply stamps spokeAt like a typed prompt
- `ace229874` docs: away-stuck decision record; plans archived
- `baa4af6a7` chore: 0.228.0 - away-stuck handover lands (minor: feature)
- `8de14fcc4` docs: task record for the away-stuck handover land

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `render.json`
- agents/
  - `fankeel-planner.md`
- assets/
  - station/
    - `mobile.js`
- docs/
  - 01-guide/
    - `development.md`
    - `what-runs.md`
  - 02-architecture/
    - `layout.md`
    - `pipeline.md`
  - 03-decisions/
    - `2026-11-16-away-stuck.md`
  - 90-agent/
    - judgements/
      - `2026-11-15-away-handover-self-stop.html`
      - `2026-11-15-away-handover-self-stop.md`
    - plans/
      - `2026-11-16-away-stuck-a-delete.md`
      - `2026-11-16-away-stuck-b-record.md`
      - `2026-11-16-away-stuck-c-guard.md`
      - `2026-11-16-away-stuck-d-gate.md`
      - `2026-11-16-away-stuck-design.md`
      - `2026-11-16-away-stuck-e-lock.md`
      - `2026-11-16-away-stuck-f-stop.md`
      - `2026-11-16-away-stuck-g-return.md`
      - `2026-11-16-away-stuck-h-docs.md`
      - `2026-11-16-away-stuck-index.md`
    - records/
      - `2026-11.md`
    - reference/
      - `away-stops.md`
      - `collisions.md`
      - `documents.md`
      - `registry.md`
      - `subagents.md`
  - 99-archive/
    - `2026-11-16-away-stuck-a-delete.md`
    - `2026-11-16-away-stuck-b-record.md`
    - `2026-11-16-away-stuck-c-guard.md`
    - `2026-11-16-away-stuck-d-gate.md`
    - `2026-11-16-away-stuck-design.md`
    - `2026-11-16-away-stuck-e-lock.md`
    - `2026-11-16-away-stuck-f-stop.md`
    - `2026-11-16-away-stuck-g-return.md`
    - `2026-11-16-away-stuck-h-docs.md`
    - `2026-11-16-away-stuck-index.md`
  - `README.md`
- hooks/
  - `gate-write.js`
  - `gate.js`
  - `inject.js`
  - `pane-band.ts`
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane.ts`
  - `resume.js`
  - `stop-failure.js`
  - `stop.js`
- lib/
  - `detail.js`
  - `guard.js`
  - `handoff.js`
  - `mobile.js`
  - `plantasks.js`
  - `queued.js`
  - `registry.js`
  - `stagegate.js`
  - `stages.js`
  - `station.js`
  - `stop.js`
- `package.json`
- scripts/
  - `commit.js`
  - `ledger.js`
  - `task.js`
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
  - `away-docs.test.js`
  - `away-sim.test.js`
  - `away-stops.test.js`
  - `commit-lock.test.js`
  - `contract.test.js`
  - fixtures/
    - flows/
      - `hooks.mmd`
    - `mobile-station.js`
  - `gate-handover.test.js`
  - `guard-preanswer.test.js`
  - `hook.test.js`
  - `inject-stuck.test.js`
  - `mobile-away.test.js`
  - `pane-lang.test.js`
  - `pane-stopped.test.js`
  - `plantasks-delete.test.js`
  - `plantasks.test.js`
  - `queued-stuck.test.js`
  - `registry-stuck.test.js`
  - `stages-preanswer.test.js`
  - `stop-failure.test.js`
  - `stop.test.js`
  - `task-stuck.test.js`
