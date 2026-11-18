# 任務卡：TODO 全表盤點

總耗時：10h11m　拆出任務：無

## 要求

盤點 TODO 全表，做完九條 do-now 項目，並把 station 重排成 PM 一眼看得完的五頁。

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，station 重做要另開任務還是併進這輪？ → 加 design 進這輪
- build：Build -> Verify | fankeel : TODO 全表盤點，build 做完了，進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : TODO 全表盤點，verify 的證據有缺口，進 audit 嗎？ → Go to Audit (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-18 | 11m | — | [survey.md](survey.md) |
| design | 2026-11-18 | 3h56m | 23k tok | [design.md](design.md) |
| plan | 2026-11-18 | 49m | 89k tok | [plan.md](plan.md) |
| build | 2026-11-18 | 4h26m | 40k tok | [build.md](build.md) |
| verify | 2026-11-18 | 16m | 8k tok | [verify.md](verify.md) |
| audit | 2026-11-18 | 11m | 24k tok | [audit.md](audit.md) |
| land | 2026-11-18 | 22m | 50k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2542

## 攔截

- 共 208 次
- budget other：91 次
- guard delete：43 次
- guard read-only-agent：38 次
- guard other：12 次
- guard launch：4 次
- gate preanswer：3 次
- guard controlled-stage：3 次
- gate gate19-format：2 次
- gate plain-shape：2 次
- guard one-await：2 次
- stop idle-stage：2 次
- stop-failure stop-failure：2 次
- guard rules：1 次
- relay-cap other：1 次
- stop judgement-reply：1 次
- wake-gate other：1 次

## Commit

- `82ce238fb` feat: top rows carry their parent's name and command line
- `21c5c70c5` feat: await.js routes a workflow return through the idle check
- `75446973b` fix: uncommittedClaims refuses only this session's own files
- `e64d39538` test: land.test.js compares clean lines without a left line
- `d8f1154db` feat: per-session edit counts, quartiles, cut and ratio
- `d31935c1d` feat: pane ask row, one-row foot and donut swept flag
- `18a801008` feat: forecast5h projects the 5h reading to 100
- `258bf42fb` feat: situationProblem and the design situation rules
- `6aa6a2aa7` feat: weekly tokens come from the React station
- `c1fe41995` feat: PageKey eight keys and old-address redirects
- `1296c93b6` feat: Dash.tsx ask banner, KPI tile, tool card, sparkline, SegTabs
- `ffc4c46fa` docs: plain-language page records the prose candidate
- `74de631c5` feat: stage agents read a Workflow return from a file; mockup may dispatch
- `083727a5c` feat: project settings suggestion card
- `691cf0121` fix: pane header, donut centre and spend legend no longer overlap
- `676c1b70c` fix: land and suite test comments and @slow tags after review
- `a4f1dc8b6` fix: design.skill citation follows its line to 158
- `3234ed322` docs: weekly css header and prose scope wording after review
- `98631872e` fix: ask links 8px apart and cards stack where the tabs appear
- `11b10d7a9` test: compare's shared cut is pinned to the pooled ranges
- `0fdc1ec1e` fix: build brief keeps its worktree source and a clearer workflow sentence
- `466f8cf46` fix: spend payer dollars no longer overprint the percentage
- `6c3097ac5` fix: partial 全部套用 reloads and names what was written
- `2c975211e` feat: a subagent's grep from the repo top, an over-wide interval and walled dirs are refused
- `63ec21f1b` feat: --resume only inside the await command; mockup needs a confirmed situation
- `5a854fc72` feat: a session's account is the newest pair in accounts
- `6788f42ea` feat: station data carries series, out5 and per-project gates
- `83a2fd6ca` fix: suggestion card caps its body, pins 全部套用 in a footer and counts projects
- `ac4e7fed3` fix: pane-svg.ts type diagnostics reduced to the four config ones
- `954590eaf` feat: the Pane main row carries no 遠端 and the unused foot words are gone
- `893def925` feat: settings page is the ask line, four KPI tiles and four cards
- `bbb6d1cc4` fix: pane-status comments and the chip assertion follow the removed 遠端 row
- `a5f2bf58b` fix: settings test title names new-qr and the vacuous peers assertion is gone
- `900ba92d4` feat: gate page sends back to Now with an undo toast and a held store
- `9456795c3` feat: Now page with four KPI tiles and the stuck-on-you card
- `538c1065f` feat: sessions.ts classifies state, KPIs and routes
- `d1484e1c2` feat: List page becomes the stopped-sessions card
- `a82a3c0a3` feat: POST /station/stop ends a live session
- `7180e2561` feat: SessionTabs overview card bodies
- `33c4222e7` feat: project page master-detail with TODO sort and panel
- `c62693f79` feat: spend.ts quota rows, active account and daily amounts
- `89d1b70e4` feat: Spend overview with ask banner, tiles and cards
- `58ad34ceb` feat: settings cards become tabs on narrow screens
- `cb5e7df72` fix: the limits row writes no login
- `cfbf2ef75` feat: Pane remote chip press and one donut sweep per session
- `4889d169e` fix: sightOf hands no login
- `eb38fc4e3` feat: Now page quota card and task progress card
- `3d79ac4fd` fix: gate page undo after send says so, Now clear reports why
- `2f6ce7c96` feat: Sessions page merges the full list, compare in card
- `23f68d51a` fix: station stop refuses its own pid and reports a failed kill or update
- `3f97fd256` feat: session page with ask banner, head, stop control, KPI and cards
- `cad29f7dc` feat: Projects page master-detail with gates and TODO card
- `4dde9f260` feat: Spend overview grid styles, boundary tests and late scroll
- `a1fdf733a` fix: settings ask line shows read failures, devices card bounded
- `820dec47d` fix: remote chip timer and render tests, login docs follow entry-7
- `356730caa` test: Sessions page phone listener, route query, untick-all and tab fallback
- `97e4e2ea5` test: stageMedians and StopControl branches, stale sd-opt comments
- `63d3af4b6` fix: Blocked without a stamp prints Blocked, Projects phone test, station.md follows
- `160e6b632` test: Spend poll with unchanged hasData does not scroll again
- `f0c8b94cd` feat: shell with hexagon logo and five pages, App routes to the eight pages
- `42bde57a1` fix: Now page fits 412 and 1440x900, long names keep a hover title
- `cc3b923bb` fix: Sessions project cell ellipsis, grid fits 1440x900 with pager in the card foot
- `68a98ebf0` fix: Session cards scroll inside, stop popover and KPI values fit 412
- `826cc228e` fix: Projects gate row keeps four columns, long project names wrap
- `0726159bc` fix: Settings language tile is one segmented tile, KPI row fits 900
- `9d7291ae9` fix: phone Now tab keeps its label and shows the gate count as a chip
- `9a6411268` fix: Spend top-task title ends with an ellipsis and keeps its full name on hover
- `b1873416f` feat: Weekly pane with the three cards, reads the newest report once
- `0e6bbe6ca` feat: Mobile reads the Now data and stops a session
- `4564372e2` feat: Docs page dashboard with ask banner, KPI tiles and docs or weekly tabs
- `92a10cbe8` feat: /m Now screen with KPI tiles, overdue strip and gates, quota, progress tabs
- `5ef8c157a` feat: phone Docs page puts the sub-tabs above the KPI tiles, one card at a time
- `8193793bc` fix: Docs page paths ellipsize inside their cards, page fits 1440x900, 44px taps on touch
- `21667e535` fix: phone Now clash row wraps, paired empty quota reads 還沒有額度讀數, past-hold gate button stays focusable
- `c756332e2` feat: compare prints per-size group rows and a caveat, spend gate says it is for the 1h write share
- `1d78693d5` feat: mockup agent reviews its own page, render reviewer answers each situation question
- `a76ca631c` test: station bundle test pins the new shell, the Now page and old-hash landing
- `a757be9d9` chore: rebuild assets/station-v2 with the new shell, Now, Docs and phone pages
- `13c1388a4` fix: suite reds from this build — flow 1 presses answer-send, station.md has stop and newest three, enforcement row follows design rule 0, design skill under its cap
- `0f6168a9c` docs: moved citations follow their lines (docs-moved.js)
- `fbe55361b` chore: regenerate skills/registry.json after the design skill trim

## 檔案

- agents/
  - `fankeel-mockup.md`
  - `fankeel-render-reviewer.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
  - weekly/
    - `report.css`
- docs/
  - 02-architecture/
    - `pipeline.md`
  - 03-decisions/
    - `2026-11-16-account-record.md`
  - 90-agent/
    - reference/
      - `collisions.md`
      - `enforcement.md`
      - `plain-language.md`
      - `profile-keys.md`
      - `registry.md`
      - `station.md`
      - `subagents.md`
- hooks/
  - `guard.js`
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `compare.js`
  - `guard.js`
  - `live.js`
  - `quota.js`
  - `render.js`
  - `situation.js`
  - `spend-verdict.js`
  - `stages.js`
  - `stall.js`
  - `station.js`
  - `weekly-render.js`
- scripts/
  - `await.js`
  - `station.js`
  - `suite.js`
- skills/
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
  - `registry.json`
- station-ui/
  - src/
    - `App.test.tsx`
    - `App.tsx`
    - components/
      - `Dash.test.tsx`
      - `Dash.tsx`
      - `Docs.css`
      - `Docs.test.tsx`
      - `Docs.tsx`
      - `GateDrawer.tsx`
      - `GatePage.css`
      - `GatePage.test.tsx`
      - `GatePage.tsx`
      - `Home.test.tsx`
      - `Home.tsx`
      - `List.css`
      - `List.test.tsx`
      - `List.tsx`
      - `Live.css`
      - `Live.test.tsx`
      - `Live.tsx`
      - `Mobile.css`
      - `Mobile.test.tsx`
      - `Mobile.tsx`
      - `Now.test.tsx`
      - `Now.tsx`
      - `ProfileSetup.test.tsx`
      - `ProfileSetup.tsx`
      - `Project.test.tsx`
      - `Project.tsx`
      - `Projects.css`
      - `Projects.test.tsx`
      - `Projects.tsx`
      - `Session.css`
      - `Session.test.tsx`
      - `Session.tsx`
      - `SessionTabs.test.tsx`
      - `SessionTabs.tsx`
      - `Sessions.css`
      - `Sessions.test.tsx`
      - `Sessions.tsx`
      - `Settings.css`
      - `Settings.test.tsx`
      - `Settings.tsx`
      - `Shell.test.tsx`
      - `Shell.tsx`
      - `Spend.css`
      - `Spend.test.tsx`
      - `Spend.tsx`
      - `TodoPanel.test.tsx`
      - `TodoPanel.tsx`
      - `Weekly.css`
      - `Weekly.test.tsx`
      - `Weekly.tsx`
    - `index.css`
    - lib/
      - `model.js`
      - `route.test.ts`
      - `route.ts`
      - `sessions.test.ts`
      - `sessions.ts`
      - `spend.test.ts`
      - `spend.ts`
- tests/
  - `await-idle-return.test.js`
  - `compare-groups.test.js`
  - `design-skill-inject.test.js`
  - `guard-await.test.js`
  - `guard-recursive.test.js`
  - `guard-search-scope.test.js`
  - `guard-situation.test.js`
  - `land.test.js`
  - `limits-account.test.js`
  - `live-login-gone.test.js`
  - `live.test.js`
  - `overview-parity.test.js`
  - `pane-donut-once.test.js`
  - `pane-foot-labels.test.js`
  - `pane-remote-press.test.js`
  - `pane-status.test.js`
  - `pane-svg-ask.test.js`
  - `pane-svg-fit.test.js`
  - `pane-svg.test.js`
  - `pane-todo-donut.test.js`
  - `pane.test.js`
  - `quota-forecast5h.test.js`
  - `situation.test.js`
  - `stall-parent.test.js`
  - `stall-snap.test.js`
  - `station-account-latest.test.js`
  - `station-flow-expect.test.js`
  - `station-project-gates.test.js`
  - `station-series.test.js`
  - `station-stop.test.js`
  - `station-v2-bundle.test.js`
  - `station-v2-model.test.js`
  - `suite-neighbour-claims.test.js`
  - `weekly-render.test.js`
  - `weekly-tokens.test.js`
