# 任務卡：TODO 全表盤點

總耗時：6h11m　拆出任務：33 個

## 要求

盤點整份 TODO，重新設計 Pane，並把能馬上做的小修一起做完

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，帶 Pane 重新設計與 24 條小修進 design？ → Go to Design (Recommended)
- survey：Pane 以外的小修（await 四條、測試加速、suite 重跑等）要怎麼排？ → 跟 Pane 同一個任務做 (Recommended)
- plan：Plan -> Build | fankeel : TODO 全表盤點，照這 12 組 33 個任務進 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，收尾修正後進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，帶著 8 條非本次造成的紅進 land？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-18 | 22m | 29k tok | [survey.md](survey.md) |
| design | 2026-11-18 | 3h6m | 162k tok | [design.md](design.md) |
| plan | 2026-11-18 | 39m | 10k tok | [plan.md](plan.md) |
| build | 2026-11-18 | 1h5m | — | [build.md](build.md) |
| verify | 2026-11-18 | 7m | 10k tok | [verify.md](verify.md) |
| land | 2026-11-18 | 52m | 43k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2388

## 攔截

- 共 43 次
- budget other：16 次
- guard read-only-agent：8 次
- guard launch：5 次
- stop idle-stage：4 次
- gate preanswer：2 次
- guard controlled-stage：2 次
- guard delete：2 次
- guard rules：2 次
- guard one-await：1 次
- guard push：1 次

## Commit

- `0ece449fe` docs(todo): station｜又變得難用 - polling refetches everything every 3s
- `3a5a32a7d` docs: task-20261117T162222 plan - TODO sweep index and twelve group plans
- `0850a99cf` feat(render): render.json origins with a start per server, preflight lines in lib/shots.js
- `b0d38a241` feat(plugin): plugin-prune.js keeps the installed and live-session versions only
- `2d3939b5e` docs(profile): open profile-6 and profile-7
- `1e2cec6d8` fix(pane): agents that stopped reporting are stalled, and no stop is pushed out
- `cc060756a` feat(judge): open an ask entry when /fankeel-ask has no task (entry-9)
- `411e52853` fix(await): workflow: in a code fence is evidence; busy leaves the agent's own transcript out
- `e88578685` fix(await): a woken agent that stops again with nothing out is returned; already awaiting lists who is still out
- `6240dce77` fix(suite): rerun every red file alone at the same sha, base runs only the files still red
- `03b472c1d` docs(profile): profile-keys table of every profile key, its readers and rulings
- `fe4ea0a91` docs(ask): open an ask entry before the brief (entry-9)
- `9771d1c85` test(repo): template repositories copied per test, real git binary first on PATH
- `e39a4a886` test(test-26): tune and why copy one built repo; scene-only waits write their state
- `b3f2fa8cb` test(test-26): wait copies one built repo; reinject's counting calls run in-process
- `95ecf65ce` test(test-26): cli-contract fails when a CLI loses its last real-process test
- `68e171a25` feat(pane): agents tree folds at every level, eight a level, with spend, sum and stalled apart
- `0f6c032d4` feat(render): render.js preflight checks each declared origin; task.js away runs it first
- `f7430af34` feat(suite): docs tier — @docs tests leave the fast run, suite.js --docs runs them
- `33cc19d44` feat(hooks): wake-gate refuses SendMessage to an agent that already handed back
- `ad991627c` fix(commit): exit 0 when every block lands
- `6079c4200` feat(guard): refuse recursive searches that walk big directories
- `411a20fa5` test(test-26): why.test.js spacing after two assignments
- `0a96a905f` docs(render): build and verify run render.js preflight and ask a refused start at once
- `fdfc8a55f` fix(render): away preflight keeps the stderr cause when render.js prints nothing
- `50a950b2c` test(repo): ledger, worktree, card-route, profile and task-control copy the template
- `1b88a3ff7` feat(pane): six tabs with their questions, overview jumps, remote unknown
- `063f3436c` fix(render): preflight wording covers start: none declared and a page that loads for another reason
- `f8e3e7463` feat(suite): docs-check runs the docs tier, sources-doc joins it as @docs, bench role shards carry @slow
- `3d28fa2f8` docs: follow docs-check.js line shift in documents.md, name the docs tier in the suite.json comment
- `567200c94` test(flaky-9): inject station probe no longer loads lib/station.js inside the probe window
- `53fed9ad2` test(flaky-9): agent-end stops meet at a file fence instead of a 400 ms clock
- `ece7d9bc9` test(flaky-9): station flows and the 305 sweep wait on bounds sized for a loaded machine
- `60ab24106` feat(pane): 分頁 pill 不截斷、總覽每塊可跳頁
- `f0e3bfdaf` docs(reference): rewrite the first half of the station page from station-ui as it is
- `196c093c4` test(repo): survey, orient, map, docs-check and todo-check-folder copy the template; guard the twelve
- `2c75b05f2` feat(pane): 代理樹逐層摺疊與花費、站點時間線、狀態列
- `8b029f665` fix(pane): drop the route ring's lang keys and its stale test assertion
- `ee67f5714` feat(pane): 分頁計數、摺疊 agent 記憶、remoteOf 讀不到回 null、ask entry 展開面板
- `7c532351f` fix(pane): one remote comment, split the Pane paragraph into short sentences
- `b0b7b8bce` docs(reference): rewrite the second half of the station page from station-ui as it is
- `7bced4261` fix(close): six-tab Pane pages, moved citations, flows snapshot and pinned lines after the todo sweep

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `render.json`
  - `suite.json`
- agents/
  - `fankeel-render-reviewer.md`
- docs/
  - 01-guide/
    - `development.md`
    - `profile.md`
  - 02-architecture/
    - `layout.md`
    - `pipeline.md`
    - `users.md`
  - 90-agent/
    - plans/
      - `2026-11-18-todo-sweep-a-await-notes.md`
      - `2026-11-18-todo-sweep-a-await.md`
      - `2026-11-18-todo-sweep-b-hooks-notes.md`
      - `2026-11-18-todo-sweep-b-hooks.md`
      - `2026-11-18-todo-sweep-c-profile-notes.md`
      - `2026-11-18-todo-sweep-c-profile.md`
      - `2026-11-18-todo-sweep-d-render.md`
      - `2026-11-18-todo-sweep-e-ask-notes.md`
      - `2026-11-18-todo-sweep-e-ask.md`
      - `2026-11-18-todo-sweep-f-suite-notes.md`
      - `2026-11-18-todo-sweep-f-suite.md`
      - `2026-11-18-todo-sweep-g-repo-notes.md`
      - `2026-11-18-todo-sweep-g-repo.md`
      - `2026-11-18-todo-sweep-h-inproc.md`
      - `2026-11-18-todo-sweep-index.md`
      - `2026-11-18-todo-sweep-j-flaky-notes.md`
      - `2026-11-18-todo-sweep-j-flaky.md`
      - `2026-11-18-todo-sweep-k-station-doc-notes.md`
      - `2026-11-18-todo-sweep-k-station-doc.md`
      - `2026-11-18-todo-sweep-p1-pane-model-notes.md`
      - `2026-11-18-todo-sweep-p1-pane-model.md`
      - `2026-11-18-todo-sweep-p2-pane-draw-notes.md`
      - `2026-11-18-todo-sweep-p2-pane-draw.md`
    - reference/
      - `collisions.md`
      - `documents.md`
      - `profile-keys.md`
      - `registry.md`
      - `station.md`
      - `subagents.md`
    - todo/
      - `docs-18.md`
      - `profile-6.md`
      - `profile-7.md`
      - `station-103.md`
      - `test-1.md`
  - `README.md`
- hooks/
  - `pane-agents.ts`
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane-tabs.ts`
  - `pane.ts`
  - `wake-gate.js`
- lib/
  - `agentends.js`
  - `guard.js`
  - `handoff.js`
  - `shots.js`
  - `stages.js`
  - `suite.js`
- scripts/
  - `await.js`
  - `commit.js`
  - `docs-check.js`
  - `judge.js`
  - `plugin-prune.js`
  - `render.js`
  - `suite.js`
  - `task.js`
- skills/
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
- tests/
  - `agent-end.test.js`
  - `agentends-stalled.test.js`
  - `await-busy-self.test.js`
  - `await-timeout.test.js`
  - `await-woken.test.js`
  - `await-workflow-fence.test.js`
  - `bench-role-implementer-2.test.js`
  - `bench-role-implementer.test.js`
  - `bench-role-mover-2.test.js`
  - `bench-role-mover-3.test.js`
  - `bench-role-mover.test.js`
  - `bench-role-mutator-2.test.js`
  - `bench-role-mutator-3.test.js`
  - `bench-role-mutator.test.js`
  - `bench-role-reader-2.test.js`
  - `bench-role-reader.test.js`
  - `bench-slow.test.js`
  - `card-route-e2e.test.js`
  - `cli-contract.test.js`
  - `commit-exit.test.js`
  - `contract.test.js`
  - `docs-check.test.js`
  - `drift.test.js`
  - fixtures/
    - flows/
      - `hooks.mmd`
  - `guard-recursive.test.js`
  - helpers/
    - `repo.js`
  - `hook-reads-profile.test.js`
  - `hook.test.js`
  - `inject.test.js`
  - `judge-ask-entry.test.js`
  - `ledger-lint.test.js`
  - `ledger-ranges.test.js`
  - `ledger.test.js`
  - `map.test.js`
  - `orient.test.js`
  - `pane-agents.test.js`
  - `pane-lang.test.js`
  - `pane-status.test.js`
  - `pane-svg.test.js`
  - `pane.test.js`
  - `plugin-prune.test.js`
  - `profile.test.js`
  - `render-preflight.test.js`
  - `repo-template.test.js`
  - `shots-origins.test.js`
  - `sources-doc.test.js`
  - `station-flow-expect.test.js`
  - `station-real-305.test.js`
  - `suite-clean.test.js`
  - `suite-docs-tier.test.js`
  - `suite-retry-files.test.js`
  - `suite-retry.test.js`
  - `survey.test.js`
  - `task-control.test.js`
  - `todo-check-folder.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-skill-wording-a.test.js`
  - `tune.test.js`
  - `wait.test.js`
  - `wake-gate.test.js`
  - `why.test.js`
  - `worktree-land-order.test.js`
  - `worktree-paths.test.js`
