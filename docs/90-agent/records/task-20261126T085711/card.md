# 任務卡：TODO 全表盤點 11-26

總耗時：4h57m　拆出任務：26 個

## 要求

TODO 全表盤點 11-26：把 survey 挑出來的 23 條該做的 TODO 做完、關檔或改排程

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點 11-26，照報告上那份 21 條清單進 plan 嗎？ → Go to Plan (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點 11-26，24 個 task 做完，進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點 11-26，webpush 私鑰權限已修好，進 verify 重驗嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點 11-26，webpush 私鑰檔有個窄缺口，進 land 還是退回 build？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點 11-26，私鑰權限那一列已成立，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-26 | 16m | 54k tok | [survey.md](survey.md) |
| plan | 2026-11-26 | 46m | 178k tok | [plan.md](plan.md) |
| build | 2026-11-26 | 2h30m | 155k tok | [build.md](build.md) |
| verify | 2026-11-26 | 19m | 37k tok | [verify.md](verify.md) |
| build | 2026-11-26 | 3m | — | [build-2.md](build-2.md) |
| verify | 2026-11-26 | 11m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-26 | 52m | — | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3308

## 攔截

- 共 59 次
- guard delete：12 次
- guard read-only-agent：12 次
- budget other：11 次
- guard other：8 次
- gate preanswer：5 次
- gate plain-shape：3 次
- guard launch：2 次
- gate gate19-format：1 次
- gate no-report：1 次
- guard controlled-stage：1 次
- guard merge：1 次
- guard rules：1 次
- wake-gate other：1 次

## Commit

- `14777041f` feat: guard refuses an untimed whole-tree walk
- `61bfc5815` feat: stall watchdog reaps an orphaned search
- `cf55fcef3` docs: reader, implementer, verifier carry no-root-find
- `1f9864051` feat: Web Push library, RFC 8291 and 8292
- `52b84350b` feat: compaction summary keeps user corrections
- `0dd1bd4c2` fix: rule-text list skips module imports
- `c911c0feb` feat: tune done takes several ids, partial rollback
- `f4cae9314` feat: ban-table row removal needs a reason
- `0d660d71e` feat: task card schema table and land: not recorded line
- `4e72940ea` docs: cache rewrites re-measured, 0 at x1.5
- `91b132221` docs: Trovara trial report, foreign-1 slug fixed
- `84b2776c4` feat: batch page in judgepage
- `6a29a5121` feat: down and land clean write the card
- `36c62cf1f` feat: notify.push profile key and docs
- `19712dab6` feat: slimmer compares memory with the plugin
- `eb7a9b4c2` feat: judge record writes the batch page
- `835688c83` docs: ban-row block in enforcement table, foreign-1 report path
- `33e62e270` feat: down and no-worktree land close the process tree
- `e49a36904` feat: station pushes a held gate to the locked phone
- `876d10aa2` feat: bench runner arm for a foreign model
- `6663d47af` fix: batch page polish, ask skill under its cap
- `5c879ae27` fix: uninstall removes push.json
- `d6b6711f9` feat: bench runs the foreign model through its runner
- `90a95862b` fix: /m push control is shootable, webpush exports trimmed
- `3b1027570` docs: land clean now writes the card marked land: not recorded
- `2a222d85c` fix: /m push flow is walkable headless, origins declared
- `0b788be02` docs: 2026-11-26 release check, plugin read from dist at 0.256.3
- `345745aa5` docs: pane-33, station-117, station-ui-10 shots and reviewer rows
- `c730c9822` fix: /m push control is its own group, a gap above it
- `3a25dd6eb` chore: fankeel declares its task tier, ban-check
- `1c095e197` feat: the retro may propose one ban row, never remove one
- `12b8deac8` fix: push.json is written through writeAtomic, kept 0600
- `db8843e16` test: follow the build's guard, origins and a moved line
- `95b638e32` fix: create the VAPID key file 0600 from the start

## 檔案

- .fankeel/
  - `audit.json`
  - `render.json`
  - `suite.json`
- agents/
  - `fankeel-implementer.md`
  - `fankeel-reader.md`
  - `fankeel-render-reviewer.md`
  - `fankeel-retro.md`
  - `fankeel-slimmer.md`
  - `fankeel-verifier.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
- docs/
  - 01-guide/
    - `development.md`
    - `profile.md`
  - 90-agent/
    - reference/
      - `documents.md`
      - `enforcement.md`
      - `profile-keys.md`
      - `task-card.md`
    - reports/
      - `2026-11-26-cache-rewrites.md`
      - `2026-11-26-patrol-shots.md`
      - `2026-11-26-release-check.md`
      - `2026-11-26-trovara-trial.md`
    - todo/
      - `foreign-1.md`
- hooks/
  - `compact.ts`
- lib/
  - `bench.js`
  - `guard.js`
  - `judgepage.js`
  - `lenses.js`
  - `profile.js`
  - `registry.js`
  - `stall.js`
  - `taskcard.js`
  - `webpush.js`
- scripts/
  - `bench.js`
  - `judge.js`
  - `land.js`
  - `memory-check.js`
  - `station.js`
  - `suite.js`
  - `task.js`
  - `tune.js`
  - `uninstall.js`
- skills/
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
- station-ui/
  - src/
    - components/
      - `Mobile.tsx`
- tests/
  - `ban-task-layer.test.js`
  - `bench-foreign-runner.test.js`
  - `card-route-e2e.test.js`
  - `compact.test.js`
  - `down-card.test.js`
  - fixtures/
    - `mobile-station.js`
  - `guard-recursive.test.js`
  - `guard-search-scope.test.js`
  - `guard-search-time.test.js`
  - `judge-batch-page.test.js`
  - `land-reap-down.test.js`
  - `land.test.js`
  - `memory-check.test.js`
  - `notify-gone-guide.test.js`
  - `notify-gone-lib.test.js`
  - `notify-gone-profile.test.js`
  - `notify-gone-reference.test.js`
  - `notify-gone-station.test.js`
  - `push-gate.test.js`
  - `shots-origins.test.js`
  - `stall-orphan-search.test.js`
  - `task-card-schema.test.js`
  - `tune-done-block.test.js`
  - `uninstall.test.js`
  - `webpush.test.js`
