# 任務卡：TODO 全表盤點

總耗時：5h36m　拆出任務：無

## 要求

把 56 條 TODO 一條一條看過，該做的做掉，並把 Pane 底部與 TODO 數重新設計。

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，討論完第三批 12 條 Watch 就進 design 嗎？ → Go to Design (Recommended)
- survey：畫面與展示第五批：勾選要保留的，沒勾的關掉。 → 設計走查效果待量, station 圖 gate 標記, 講解影片, station 導覽重做
- survey：工具與通知第六批：勾選要保留的，沒勾的關掉。 → 手機收不到 gate 通知, Pane 沒列 monitor, UI-TARS 渲染篩選, Ponytail 兩項借鏡
- survey：搬家與掃描第七批：勾選要保留的，沒勾的關掉。 → 機器層設定帶不走, 跨專案習慣, 跨電腦讀檔指南, survey 只認內建語言
- build：Build -> Verify | fankeel : TODO 全表盤點，要現在進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，守衛回歸已修，進 Verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，要回 build 修守衛回歸，還是直接進 land？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，退步已修好但快速套件有 4 個紅燈，要進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-18 | 19m | 73k tok | [survey.md](survey.md) |
| design | 2026-11-18 | 1h53m | 91k tok | [design.md](design.md) |
| plan | 2026-11-18 | 44m | 109k tok | [plan.md](plan.md) |
| build | 2026-11-18 | 1h19m | — | [build.md](build.md) |
| verify | 2026-11-18 | 18m | — | [verify.md](verify.md) |
| build | 2026-11-18 | 5m | — | [build-2.md](build-2.md) |
| verify | 2026-11-18 | 9m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-18 | 49m | 30k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2444

## 攔截

- 共 58 次
- budget other：15 次
- guard read-only-agent：15 次
- guard delete：10 次
- guard push：5 次
- gate preanswer：4 次
- guard controlled-stage：2 次
- guard other：2 次
- gate gate19-format：1 次
- guard launch：1 次
- relay-cap other：1 次
- stop idle-stage：1 次
- wake-gate other：1 次

## Commit

- `5efacc7e9` fix: an ask entry can be adopted; down at land with no record prints a reminder
- `95c226e98` feat: task.js stage refuses a report whose found: item has no TODO id
- `c7a9db900` fix: an ask entry with no task gets no stage rules
- `1a3d08241` fix: an ask-only session is not auto-compacted
- `d8e5a3cf2` fix: design skill says design.skill is read from profile show, not injected
- `74da82d7e` fix: guard sees recursive searches behind subshell, sudo, cd
- `8cd0b70bf` fix: handover rule says a hands task is deferred; found: rule at entry
- `da28062f9` fix: a plan with a deferred step is not archived by land
- `a237031da` fix: await sends a fresh agent when the idle one is past five minutes
- `f79823e13` fix: suite lock retries EPERM, EBUSY and EACCES instead of throwing
- `19cf4bdaf` fix: --task-baseline refuses a second run and reads --plan under --root
- `62fac0f95` feat: pane TODO count carries the 條 unit; spendWho and new words
- `a4c00a7e3` fix: station names an unnamed account by its reset weekday and time
- `a633297cb` fix: found: check rethrows unreadable reports and skips when TODO entries cannot load
- `910974cf6` fix: a cd inside a subshell or substitution no longer moves the guard's cwd
- `729648e37` docs: stages-handover-hands header says the controlled brain carries no found: rule
- `f925af7a1` feat: fankeel-todo-writer agent files a found: item as a TODO entry
- `c78750018` fix: land.push true lets the bare git push run at land after the handover
- `12d5e6e0e` fix: suite.js --task refuses a dropped tier, a moved HEAD and a dirty tree
- `95daac9c8` feat: pane TODO block and spend tab drawn as donuts
- `0bb374fef` chore: render.json carries a spend cell for the station spend page
- `04541a019` fix: ledger complete refuses a run kept for another task or range
- `1daadff90` fix: ledger complete holds a range to the task tier at its start
- `d825131e9` fix: the land push exception no longer excuses git -C
- `180db743f` test: spend donut goes through paneParts and pressed(); empty and narrow states
- `8a1a03be0` fix: todo-writer's --body template uses real line breaks
- `8b010adab` feat: pane foot is two rows with short labels; overview keeps Agents, Shell and TODO
- `76c2897ee` fix: tierAtStart tells a git exit from a spawn error and checks the start's shape
- `8f53396d2` docs: rewrite foreign-1 and station-103; model-3 cites the model: opus line
- `c20a9d9e3` docs: renumber moved citations; subagents.md lists fankeel-todo-writer (eighteen)
- `27e132ff6` docs: users.md Frame describes the foot, TODO ring and spend ring as built
- `f6908ac9c` docs: pane foot and workflow comments say what the code does
- `67d1a0205` fix: found: check skips a record with no task directory; await keeps resumeVerdict private
- `b6b75b164` docs: registry stuck row cites the lines that hold; users.md Frame foot and TODO ring wording
- `cc2ab8743` test: the land skill's 對象｜狀態 row is pinned at line 243 after group D's added sentence
- `b7f13fccf` docs: profile-keys land.push row cites scripts/task.js:2024, where the key now is
- `56c79cccf` fix: guard filters redirections before stripping quotes; await --resume passes

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `render.json`
- agents/
  - `fankeel-todo-writer.md`
- assets/
  - station-v2/
    - `app.js`
- docs/
  - 02-architecture/
    - `users.md`
  - 90-agent/
    - reference/
      - `profile-keys.md`
      - `registry.md`
      - `subagents.md`
    - todo/
      - `foreign-1.md`
      - `model-3.md`
      - `station-103.md`
- hooks/
  - `compact.ts`
  - `guard.js`
  - `inject.js`
  - `pane-agents.ts`
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `guard.js`
  - `stages.js`
  - `suitelock.js`
- scripts/
  - `await.js`
  - `ledger.js`
  - `record.js`
  - `suite.js`
  - `task.js`
- skills/
  - fankeel-design/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - `registry.json`
- station-ui/
  - src/
    - lib/
      - `spend.test.ts`
      - `spend.ts`
- tests/
  - `agents.test.js`
  - `await-idle-fresh.test.js`
  - `compact-ask.test.js`
  - `design-skill-inject.test.js`
  - `guard-await.test.js`
  - `guard-push-profile.test.js`
  - `guard-recursive.test.js`
  - `hook-reads-profile.test.js`
  - `init-docs.test.js`
  - `inject-ask.test.js`
  - `ledger-task-check.test.js`
  - `overview-parity.test.js`
  - `pane-foot-labels.test.js`
  - `pane-spend-donut.test.js`
  - `pane-status.test.js`
  - `pane-svg.test.js`
  - `pane-todo-donut.test.js`
  - `pane.test.js`
  - `stages-archive-deferred.test.js`
  - `stages-handover-hands.test.js`
  - `station-spend-account-name.test.js`
  - `suite-task-baseline.test.js`
  - `suitelock-eperm.test.js`
  - `task-ask-adopt.test.js`
  - `task-down-land.test.js`
  - `todo-found.test.js`
  - `todo-gap-wording-c.test.js`
