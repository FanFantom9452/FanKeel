# 任務卡：TODO 全表盤點

總耗時：15h38m　拆出任務：無

## 要求

TODO 全表盤點第五輪——把開著的 TODO 全部過一遍，能做的做掉，做不掉的寫清楚還缺什麼。

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，照這 13 條 do now 進 design 嗎？ → Go to Design (Recommended)
- survey：「survey｜漏看多台機器」要採哪幾項改法？ → survey 加規模與 export 兩項 (Recommended)
- survey：「land claude/*｜刪不乾淨」要怎麼改？ → residue.js 加 --remove (Recommended)
- survey：手機 /m 的麥克風鈕要怎麼接 JUSSAY？ → 偵測，沒裝就灰掉 (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，render 判 fix 的抽屜捲動與未跑的收尾檢查要怎麼處理？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，render 還剩 11 個 tap-spacing 待判，要進 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，要帶著 probe 修法未驗證的風險進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : TODO 全表盤點，快測 6 個紅、四組任務未完成、render 判 fix，要怎麼處理？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，快測剩 1 紅、render 仍判 fix，要進 Land 嗎？ → 暫停 (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，補驗 F1 到 F3 後要進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-24 | 9m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-24 | 46m | 127k tok | [design.md](design.md) |
| plan | 2026-11-24 | 40m | — | [plan.md](plan.md) |
| build | 2026-11-24 | 2h44m | — | [build.md](build.md) |
| verify | 2026-11-25 | 1h36m | 64k tok | [verify.md](verify.md) |
| build | 2026-11-25 | 2h35m | — | [build-2.md](build-2.md) |
| verify | 2026-11-25 | 4h50m | — | [verify-2.md](verify-2.md) |
| build | 2026-11-25 | 17m | — | [build-3.md](build-3.md) |
| verify | 2026-11-25 | 1h26m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-25 | 35m | 121k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3128

## 攔截

- 共 101 次
- budget other：29 次
- guard other：23 次
- guard read-only-agent：14 次
- gate preanswer：13 次
- guard delete：8 次
- guard launch：4 次
- guard controlled-stage：3 次
- gate away-unanswered：2 次
- wake-gate other：2 次
- wrap-up away-wrap-up：2 次
- stop idle-stage：1 次

## Commit

- `e6ade33ae` docs: TODO tune-11 tune done with nested blocks
- `c803f88b2` docs: users.md entry, jobs, success and Scale table - docs/02-architecture/users.md: Entry, Jobs, Not shown, Success, Scale - tests/users-doc-scale.test.js: new; tests/users-doc.test.js roles table stops at first blank line
- `bde6590ff` feat: plan lint asks for flow table and budget claim - lib/plantasks.js: flow table and budget lint - tests/plantasks-flow-budget.test.js: new
- `0ddfe1aac` feat: render return must walk every claimed flow - lib/shots.js: renderFileRefusal checks claimed flows walked - tests/render-walk-claimed.test.js: new
- `9ab52150f` feat: next --handoff --from-gate and handoff wording - scripts/task.js: fromGateFiles - skills/fankeel/SKILL.md: handoff vs away sentences - tests/task-handoff-fromgate.test.js: new
- `4ae757c5f` fix: stop hook tells a handed-off entry to wait for Adopt - lib/stop.js: handedOffText, inHandover - tests/stop-handoff.test.js: new
- `6a4208895` feat: residue.js --remove - scripts/residue.js: removeTrees - tests/residue-remove.test.js: new
- `b0dfb94a8` fix: todo.js new refuses a relative root and a file landing outside it - scripts/todo.js: relative-root guard, insideRoot check - tests/todo-root-worktree.test.js: new
- `5e8cb976a` fix: todo-writer takes an absolute root - agents/fankeel-todo-writer.md: absolute root rule
- `58483bf7f` fix: a11y probe skips aria-hidden, inert and disabled controls - lib/probes/a11y.js: outOfReach filter - tests/render-a11y-hidden.test.js: new
- `3161831d6` fix: remove /phone/attach - scripts/station.js, lib/peers.js: route gone - docs/90-agent/reference/station.md, tests/station-phone.test.js
- `638ee265a` feat: survey gate prints desk and phone urls and scale line - lib/stages.js: Survey gate links rule, scale: template line - skills/registry.json, tests
- `7ecff2712` feat: gate page lists the survey's TODO rows - station-ui/src/components/GatePage.tsx: gateTodosOf, GateTodos
- `271c1e181` feat: tasks tab draws the round's TODO picks - hooks/pane-status.ts, hooks/pane-svg.ts: picks block - tests/pane-picks.test.js: new
- `c7554d1b8` fix: restore the space the residue --remove commit dropped
- `b337f030c` fix: space after comma in the phone forward list
- `3b9c9177e` fix: todo.js new usage names --root; todo-writer text test - scripts/todo.js: USAGE - tests/todo-root-worktree.test.js: todo-writer absolute root test
- `0347cf588` docs: users.md says the load times were not measured
- `cecd666ef` fix: pane picks indent and tests for no-picks, lang and closed colour
- `4289a006b` fix: gate todo list click, fallback tests and one grey tone
- `287741b32` feat: ledger complete and fix hold a render return to the task's claimed flows - scripts/ledger.js: claimedFlows passed to renderNote - tests/render-walk-claimed.test.js: ledger cases
- `feaa37ccf` docs: station.hide citation points at the line that holds it
- `c9d6e43be` fix: land-order test follows users.md last_verified
- `ffae487ef` feat: entryProblem asks for volume and budget lines - lib/situation.js: volumeOf, volumeProblem - skills/fankeel-design/direction.md: Volume, budget and Loading section
- `8c16b6846` docs: land skill reports an unregistered worktree line and uses residue.js --remove
- `78f57b9f0` feat: the pane mod reads the round's TODO picks from the bucket
- `876322658` feat: a gate TODO row opens the TodoPanel in place
- `f0c4cfc3a` test: fixtures carry the volume: line entryProblem now asks for
- `78dcc3f81` test: later volume line wins; Loadingx is not a Loading heading
- `1094b891d` test: pane picks redraw key, writePane and unreadable bucket
- `93fd7106d` fix: gate todo panel leaves modified clicks to the browser and resets when the list shrinks
- `80488fe81` docs: survey asks for scale and the exports of a touched module
- `2fd64bcfa` docs: audit skill names --sweep and --dry-run
- `2d08c8898` docs: TODO Blocked entries restamped 2026-11-24
- `27dd0fdbb` docs: TODO station-103 waits on the phone three-step check
- `2f7e28429` feat: mobile gate sheet asks one question at a time; scope panel spacing
- `1529b0126` feat: station detects JUSSAY and reports it in phone.json and mobile.json
- `a1687589f` test: focus-station survey gate fixture and f-gate-survey render page
- `3870ce05b` chore: rebuild the station-v2 bundle with J and H task 1 - app.js 782,777 -> 794,572 bytes; carries gate-todos and todo-open
- `5ee1630f6` fix: gate todo rows 8px apart, focus ring and chevron
- `e30375ec8` fix: m-ask render steps wait for the sheet; four-question fixture; undo line on its own row
- `a431a6dce` chore: rebuild the station-v2 bundle with the render fixes
- `009ce4e94` test: focus-station writes a todo bucket of 15 entries for the survey gate
- `d2becad0a` feat: judge.images profile key (ask, local, git)
- `0bedf78b1` feat: phone mic greys out when JUSSAY is not installed
- `89f2d920c` test: survey prompt floor -90 for the scale: template line (user-approved)
- `b6b68def6` feat: judge.js images pulls pasted images from the transcript
- `f8f0d96de` feat: judge.js record --git-images and images --record --git
- `9e3ee823c` feat: judgement page and gate page draw the judgement's images
- `34dbadb11` docs: ask skill asks one question per image and describes images in the brief
- `436b961f0` feat: phone gate sheet answered, loading and unreadable states
- `195903c5d` docs: mobile station redesign notes the JUSSAY dependency
- `874c5b86f` docs: documents.md trackedFiles call site follows plantasks.js
- `96c6bb937` test: the fankeel-ask skill's image rules are pinned
- `70b550f8f` chore: rebuild the station-v2 bundle with the fifth-round H, H2 and J changes - app.js 782,777 -> 799,903 bytes; carries gate-todos, todo-open and m-mic-hint
- `112a0c776` fix: mic hint closes on Escape and says how JUSSAY is seen; fixture flags for the mic and gate states
- `e780470f5` chore: rebuild the station-v2 bundle with the mic hint and gate-state fixes
- `22bddc01b` docs: TODO 遠端桌面卡頓的三個原因待處理
- `92de32d1b` fix: six red fast tests - todo wording lines, resume cap, askimages exports, sources Cited by - tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js: cite the lines the skill pages now hold - tests/resume.test.js: renderResume cap 2840 -> 2880 after the survey gate links rule - lib/askimages.js: EXT and trackedName leave module.exports (nothing imports them) - docs/90-agent/reference/sources.md: STATION-HISTORY-261124 Cited by lists the three pages that cite it
- `97fcedb51` docs: docs-moved.js refreshes stale line citations - skills/fankeel-verify/SKILL.md: lib/stages.js citations at :346, :349, :348 (verify-map-wiring) - other skills and reference pages: citations that had moved by a few lines
- `565a4c9cd` fix: a11y probe skips controls inside a closed details - lib/probes/a11y.js: inClosedDetails in outOfReach; a closed details' own summary is still measured - tests/render-a11y-hidden.test.js: closed, open and summary cases
- `d2a8f95b8` fix: gate TODO close-panel refocus, sheet close button wraps, review tests - station-ui/src/components/GatePage.tsx: closing the panel reopens the row's group before focusing it - station-ui/src/components/Mobile.css: the 稍後再答 button wraps and is capped, so m-gate-sheet no longer overflows under stress - tests: shrink reset, altKey, survey-only list, GateTodos branches, voice row words, report link hidden on state cards, sheet rule - assets/station-v2: rebuilt
- `dbe4b61ca` fix: registry regenerated, truncate spans carry title, a11y probe skips clipped controls - skills/registry.json: regenerated after docs-moved shifted lib/stages.js citations - station-ui/src/components/MobileSession.tsx: project name span and m-gate-peek question span get title - lib/probes/a11y.js: collect() drops controls clipped by an overflow ancestor; focus uses preventScroll - tests: MobileSession title tests, render-a11y-hidden clipped-control case - assets/station-v2: rebuilt
- `a6d52458f` docs: sources.md lists the build-2 record under STATION-HISTORY-261124 - docs/90-agent/reference/sources.md: Cited by row gains the record page, so tests/sources-doc.test.js is green
- `787178b49` docs: sources.md lists the build-3 record under STATION-HISTORY-261124 - docs/90-agent/reference/sources.md:160: Cited by row gains build-3.md, so tests/sources-doc.test.js is green

## 檔案

- .fankeel/
  - `render.json`
- agents/
  - `fankeel-todo-writer.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
- docs/
  - 01-guide/
    - `profile.md`
  - 02-architecture/
    - `users.md`
  - 03-decisions/
    - `2026-11-24-mobile-station-redesign.md`
  - 90-agent/
    - reference/
      - `documents.md`
      - `profile-keys.md`
      - `registry.md`
      - `sources.md`
      - `station.md`
      - `subagents.md`
    - todo/
      - `audit-1.md`
      - `build-17.md`
      - `chartroom-1.md`
      - `design-19.md`
      - `stall-2.md`
      - `station-103.md`
      - `test-19.md`
      - `tune-11.md`
- hooks/
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `askimages.js`
  - `gatepage.js`
  - `judgepage.js`
  - `jussay.js`
  - `peers.js`
  - `plantasks.js`
  - probes/
    - `a11y.js`
  - `profile.js`
  - `shots.js`
  - `situation.js`
  - `stages.js`
  - `stop.js`
- scripts/
  - `judge.js`
  - `ledger.js`
  - `residue.js`
  - `station.js`
  - `task.js`
  - `todo.js`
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
    - `direction.md`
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
    - components/
      - `GatePage.test.tsx`
      - `GatePage.tsx`
      - `Mobile.css`
      - `Mobile.test.tsx`
      - `Mobile.tsx`
      - `MobileCss.test.tsx`
      - `MobileMedia.test.tsx`
      - `MobileMedia.tsx`
      - `MobileSession.test.tsx`
      - `MobileSession.tsx`
- tests/
  - `audit-residue-sweep.test.js`
  - fixtures/
    - `focus-station.js`
    - `mobile-station.js`
  - `gatepage-images.test.js`
  - `guard-entry-lines.test.js`
  - `guard-situation.test.js`
  - `judge-images.test.js`
  - `judge-page-images.test.js`
  - `jussay.test.js`
  - `land-skill-unregistered.test.js`
  - `pane-picks.test.js`
  - `plantasks-flow-budget.test.js`
  - `profile-judge-images.test.js`
  - `profile.test.js`
  - `render-a11y-hidden.test.js`
  - `render-walk-claimed.test.js`
  - `render.test.js`
  - `residue-remove.test.js`
  - `resume.test.js`
  - `shots-origins.test.js`
  - `situation-volume.test.js`
  - `situation.test.js`
  - `skill-size.test.js`
  - `stages.test.js`
  - `station-phone.test.js`
  - `stop-handoff.test.js`
  - `survey-gate-url.test.js`
  - `survey-scale-exports.test.js`
  - `task-handoff-fromgate.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-root-worktree.test.js`
  - `todo-skill-wording-a.test.js`
  - `users-doc-scale.test.js`
  - `users-doc.test.js`
  - `worktree-land-order.test.js`
