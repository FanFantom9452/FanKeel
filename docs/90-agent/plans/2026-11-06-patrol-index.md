---
status: design-intent
last_verified: 2026-11-06
---

# TODO 全表盤點 11-06 — plan 索引

**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

survey 標 do now 的 38 條，加上 survey gate 使用者 11-06 定案的三條（硬停核准後 stopped 仍顯示：PostToolUse 首個工具呼叫清除；預答期間 reset --hard 被擋：guard 不放寬，指示改 `git checkout --detach`；commit.js 認殘留 index.lock：只印 `Remove-Item` 指令，不自動刪），共 41 條。依檔案切成九組，每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。每個 task 結束時以 `todo.js done <id>` 關掉自己的條目。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A guard 判讀 | [2026-11-06-patrol-a-guard.md](2026-11-06-patrol-a-guard.md) | Ready：guard-3、guard-7、guard-9、gate-27；Needs a decision：guard-4 | `lib/guard.js` 及其測試；guard-4 的指示文字所在處 | none | none |
| B 渲染審查升級 | [2026-11-06-patrol-b-render.md](2026-11-06-patrol-b-render.md) | Ready：render-gate、render-3、render-4、design-7、design-8、phone-shots-1 | `scripts/render.js`、`lib/layout.js`（或實際的渲染模組）、`agents/fankeel-render-reviewer.md`、`agents/fankeel-mockup.md`、`skills/fankeel-design/`、`.fankeel/render.json` 及其測試 | `render.js --stress`；審查結論 `ship \| polish \| rework` | none |
| C brief 與注入 | [2026-11-06-patrol-c-brief.md](2026-11-06-patrol-c-brief.md) | Ready：brain-2、brain-3、brief-9、inject-7、mockup-tune-1 | `lib/render.js`、`hooks/inject.js`、`lib/tune.js`、`agents/fankeel-brain.md`、`scripts/ledger.js` 的 brief 段及其測試 | none | none |
| D eval | [2026-11-06-patrol-d-eval.md](2026-11-06-patrol-d-eval.md) | Ready：eval-1、eval-2 | `scripts/eval.js` 及其測試 | none | none |
| E 監控站與手機頁 | [2026-11-06-patrol-e-station.md](2026-11-06-patrol-e-station.md) | Ready：station-72、station-74、station-76、phone-qr-1、away-2、away-1 | `assets/station/*`、`lib/rcseen.js`、`scripts/record.js` 的 show、`hooks/pane-bar.ts`、`lib/mobile.js`、`lib/registry.js` 的 stopped 清除及其測試 | `record.js show <task>` | none |
| F todo／task／land | [2026-11-06-patrol-f-todo.md](2026-11-06-patrol-f-todo.md) | Needs a decision：todo-7、task-2、task-3、land-12；Blocked 未到期的重蓋日期 | `lib/todo.js`、`scripts/todo.js`、`scripts/task.js`、`scripts/record.js` 的結案段及其測試；`docs/90-agent/todo/` 的 Blocked 條目 | `task.js todo --drop <id>`；`todo.js done` 對已結案條目補連結 | none |
| G suite／commit／archive／skills | [2026-11-06-patrol-g-scripts.md](2026-11-06-patrol-g-scripts.md) | Needs a decision：land-13、suite-4、commit-5、archive-1；Ready：skills-7 | `scripts/suite.js`、`scripts/commit.js`、`scripts/archive.js`、`scripts/skills-check.js` 及其測試 | `suite.js --no-release` | none |
| H hooks 與 gate 檢查 | [2026-11-06-patrol-h-gate.md](2026-11-06-patrol-h-gate.md) | Ready：gate-23、gate-24、leave-1、await-19；Needs a decision：verify-6 | `lib/handoff.js`、`.claude-plugin/plugin.json`、`hooks/leave.js`、`scripts/await.js`、`scripts/gate-check.js` 及其測試 | `gateProblems()` 回全部錯 | none |
| I survey 與量測小修 | [2026-11-06-patrol-i-misc.md](2026-11-06-patrol-i-misc.md) | Ready：survey-5、diagram-1、entry-5 | `scripts/orient.js`、`scripts/survey.js`、`skills/fankeel-survey/SKILL.md`、`lib/diagram/measure.js`、`scripts/design-lint.js` 及其測試 | none | none |

build order: A、D、E、G、H、I 同時開；C 等 A（共用 `agents/fankeel-brain.md`、`tests/brief.test.js`）；F 等 E（共用 `scripts/record.js`）；B 等 C 與 F（共用 `scripts/ledger.js`、`agents/fankeel-brain.md`、`scripts/task.js`）。

task 數：A 5、B 13、C 5、D 2、E 9、F 6、G 5、H 5、I 4，共 54。
