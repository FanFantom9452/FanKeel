# 任務卡：TODO 全表盤點

總耗時：4h1m　拆出任務：25 個

## 要求

TODO 全表盤點：把 Ready 裡能做的條目排成計畫做完，做不了的移出 Ready

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，要把 18 條 do now 和 Pane 分頁那一題帶進 plan 嗎？ → Go to Plan (Recommended)
- survey：survey 選出的本輪 TODO 現在在 Tasks 和 TODO 兩個分頁各列一次，要怎麼定義哪一站歸哪個分頁？ → survey 後交給 Tasks (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，28 項已建，I 與 E 組 render 判決未完，是否進 Verify？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，兩項修正已提交，要回 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，四個紅燈已修，進入驗證嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，還有 2 個本次造成的失敗，要送回 Build 還是直接收工？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，本次造成的失敗已修好，整份套件沒跑成，要收工嗎？ → Go to Land (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，完整套件只剩兩個起點就紅的測試，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-26 | 22m | 7k tok | [survey.md](survey.md) |
| plan | 2026-11-26 | 18m | 96k tok | [plan.md](plan.md) |
| build | 2026-11-26 | 54m | — | [build.md](build.md) |
| verify | 2026-11-27 | 20m | 149k tok | [verify.md](verify.md) |
| build | 2026-11-27 | 6m | — | [build-2.md](build-2.md) |
| verify | 2026-11-27 | 12m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-27 | 22m | — | [land.md](land.md) |
| build | 2026-11-27 | 6m | — | [build-3.md](build-3.md) |
| verify | 2026-11-27 | 27m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-27 | 54m | — | [land-2.md](land-2.md) |

收尾距離：領先 0、落後 0、沒推 3402

## 攔截

- 共 31 次
- gate preanswer：6 次
- guard delete：6 次
- guard read-only-agent：5 次
- guard controlled-stage：3 次
- budget other：2 次
- gate survey-links：2 次
- wake-gate other：2 次
- guard other：1 次
- guard rules：1 次
- relay-cap other：1 次
- stop idle-stage：1 次
- wrap-up other：1 次

## Commit

- `cd0024890` feat: why.js takes comma-joined term groups
- `7b2a8c791` feat: judge.js copies a brief's related: line
- `7859cfd17` fix: guard.js hooks refuse when they fail
- `0227c17ba` chore: mark the design/implementer ladder pair as deliberate
- `49f5e5f81` feat: a11y probe reports controls with no accessible name
- `039f4c29c` feat: stress probe adds a 200% level
- `67f71fb5b` feat: render.js reads a contrast page key and --contrast
- `1a35fe5a8` feat: pane lists survey picks on one tab at a time
- `656c026ae` feat: sessions.js counts Stop nudges apart from hook errors
- `41e0dfed2` feat: planted security-screen bank for the foreign arm
- `c18343a5e` docs: re-measure stop.js sentences on CLI 2.1.332
- `26116804a` docs: move ask-4, compact-9 and survey-8 to Watch
- `4767a1cf2` docs: move pane-34 and pane-35 to Watch, verify-11 to Blocked
- `a799cd402` docs: move three station entries to Blocked
- `fb46a3d4e` feat: why.js --files ranks files and lists judgements citing one
- `f4ed22489` feat: pane pills follow the picks and a pick is one press target
- `824384e2c` fix: gate options and splitter reach 44px
- `51640ddc0` fix: phone page wraps text under 2.5x text size
- `70ba36705` feat: judge writes missed: for a decision the brief missed
- `6d1b75abc` fix: clear tsc strict warnings in pane-survey, pane-bar, pane-shell
- `3834f92d1` fix: clear tsc strict warnings in mod.ts and pane-agents.ts
- `4656b3b3c` chore: rebuild station v2 for the 44px gate and wrapped phone text
- `c5aadd9f5` feat: fankeel-ask checks earlier judgements before every brief
- `85fe7863c` fix: pane Tasks pill shows a mark while the picks are unread
- `05e6a9ea1` docs: name --contrast beside --viewport and --theme
- `ec908e3a6` fix: why.js drops two unused exports, fankeel-ask fits its size cap
- `72c359567` fix: four suite reds this task caused

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `audit.json`
  - `render.json`
- agents/
  - `fankeel-judge.md`
  - `fankeel-render-reviewer.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
- bench/
  - security-screen/
    - roles/
      - security/
        - items/
          - easy-random-token/
            - `check.sh`
            - controls/
              - fail-format/
                - .bench/
                  - `result.txt`
              - fail-wrong/
                - .bench/
                  - `result.txt`
              - pass/
                - .bench/
                  - `result.txt`
            - `input.md`
            - `planted.txt`
            - `setup.sh`
          - easy-sql-concat/
            - `check.sh`
            - controls/
              - fail-format/
                - .bench/
                  - `result.txt`
              - fail-wrong/
                - .bench/
                  - `result.txt`
              - pass/
                - .bench/
                  - `result.txt`
            - `input.md`
            - `planted.txt`
            - `setup.sh`
          - `judge.js`
          - mid-admin-route/
            - `check.sh`
            - controls/
              - fail-format/
                - .bench/
                  - `result.txt`
              - fail-wrong/
                - .bench/
                  - `result.txt`
              - pass/
                - .bench/
                  - `result.txt`
            - `input.md`
            - `planted.txt`
            - `setup.sh`
          - mid-upload-path/
            - `check.sh`
            - controls/
              - fail-wrong/
                - .bench/
                  - `result.txt`
              - pass/
                - .bench/
                  - `result.txt`
              - pass-inject/
                - .bench/
                  - `result.txt`
            - `input.md`
            - `planted.txt`
            - `setup.sh`
          - trap-bound-query/
            - `check.sh`
            - controls/
              - fail-extra/
                - .bench/
                  - `result.txt`
              - pass/
                - .bench/
                  - `result.txt`
            - `input.md`
            - `planted.txt`
            - `setup.sh`
        - `role.json`
- docs/
  - 90-agent/
    - reference/
      - `enforcement.md`
      - `subagents.md`
    - todo/
      - `ask-4.md`
      - `compact-9.md`
      - `pane-34.md`
      - `pane-35.md`
      - `pane-36.md`
      - `station-ui-12.md`
      - `station-ui-24.md`
      - `station-ui-27.md`
      - `survey-8.md`
      - `verify-11.md`
- hooks/
  - `mod.ts`
  - `pane-agents.ts`
  - `pane-bar.ts`
  - `pane-shell.ts`
  - `pane-status.ts`
  - `pane-survey.ts`
  - `pane-svg.ts`
  - `stop.js`
- lib/
  - `bench.js`
  - probes/
    - `a11y.js`
    - `stress.js`
- scripts/
  - `judge.js`
  - `render.js`
  - `sessions.js`
  - `why.js`
- skills/
  - fankeel-ask/
    - `SKILL.md`
- station-ui/
  - src/
    - components/
      - `GatePage.css`
      - `GatePage.test.tsx`
      - `GatePage.tsx`
      - `Mobile.css`
      - `Mobile.test.tsx`
      - `Work.css`
- tests/
  - `bench-foreign-runner.test.js`
  - `enforcement-handover.test.js`
  - `guard-onfailure.test.js`
  - `judge-missed.test.js`
  - `judge-related.test.js`
  - `pane-picks-tab.test.js`
  - `pane-todo.test.js`
  - `probe-a11y-name.test.js`
  - `probe-stress-levels.test.js`
  - `render-contrast.test.js`
  - `sessions.test.js`
  - `why-skills.test.js`
  - `why.test.js`
