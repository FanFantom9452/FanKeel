---
status: design-intent
last_verified: 2026-11-07
---

# TODO 全表盤點 2026-11-07 第二輪 — plan 索引

**Spec:** [../records/task-20261107T032623/survey.md](../records/task-20261107T032623/survey.md)

survey 判為 do now 的 Ready 條目，加上使用者在 survey gate 裁定的三條 Needs a decision：away 第二次離開保留原 leavingAt（away-3）、手機開 gate HTML 經 station 轉發並拆成新任務（phone-html-1）、主 skill 瘦身另開 architectural 詳細設計任務（skills-6）。除 G、H 共用 `lib/registry.js` 外各組互不共用檔，每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。files 欄已依各組 writer 的回報校正。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A guard 放行 | [2026-11-07-patrol-2-a-guard.md](2026-11-07-patrol-2-a-guard.md) | Ready guard-8；Needs a decision guard-5 | `lib/guard.js`、`tests/guard-gitverb.test.js`、`tests/guard-split.test.js`、`tests/guard-mktemp.test.js` | none | none |
| B await parked | [2026-11-07-patrol-2-b-await.md](2026-11-07-patrol-2-b-await.md) | Ready await-23 | `lib/shells.js`、`lib/handoff.js`、`scripts/await.js`、`hooks/agent-end.js`、`docs/90-agent/reference/subagents.md:646`、tests 四檔 | none | none |
| C brain build 段 | [2026-11-07-patrol-2-c-brain.md](2026-11-07-patrol-2-c-brain.md) | Ready brain-2 | `lib/render.js`、`agents/fankeel-brain.md`、`tests/brief.test.js`、`tests/brief-group-line.test.js`、`tests/brief-commit-rule.test.js` | none | none |
| D 手機頁 UI 守則 | [2026-11-07-patrol-2-d-design.md](2026-11-07-patrol-2-d-design.md) | Ready design-9 | `docs/90-agent/reference/ui-guide.md`、`docs/README.md`、`assets/station/mobile.css`、`assets/station/mobile.js`、tests 四檔 | none | none |
| E eval 回歸閘門 | [2026-11-07-patrol-2-e-eval.md](2026-11-07-patrol-2-e-eval.md) | Ready eval-3 | `lib/eval.js`、`scripts/eval.js`、`docs/90-agent/reference/evals.md`、三個 `evals/*/prompt.md`、`docs/90-agent/reports/eval-baseline.json`、`docs/README.md`、tests 兩檔 | none | none |
| F suite 基準與並行 | [2026-11-07-patrol-2-f-suite.md](2026-11-07-patrol-2-f-suite.md) | Ready land-14、test-19 | `lib/suite.js`、`scripts/suite.js`、`scripts/task.js:1716-1751`、`skills/fankeel-land/SKILL.md`、`.fankeel/suite.json`、`lib/filetimes.js`、最長測試檔的拆分（共 32 檔） | none | none |
| G station 花費與計時測試 | [2026-11-07-patrol-2-g-station.md](2026-11-07-patrol-2-g-station.md) | Ready station-77、test-20 | `lib/registry.js`、`lib/live.js`、`lib/detail.js`、`hooks/inject.js`、`hooks/resume.js`、`tests/timing.js`、`docs/90-agent/reference/station.md`、tests 九檔 | none | H（共用 `lib/registry.js`） |
| H away 離開時間 | [2026-11-07-patrol-2-h-away.md](2026-11-07-patrol-2-h-away.md) | Needs a decision away-3 | `lib/registry.js:802-813`、`docs/03-decisions/2026-11-05-away-entrance.md`、`tests/away-leave.test.js` | none | none |
| I TODO 整理 | [2026-11-07-patrol-2-i-todo.md](2026-11-07-patrol-2-i-todo.md) | Needs a decision phone-html-1、skills-6；Blocked build-1 | `docs/90-agent/todo/` 的 phone-html-1、phone-html-2、skills-6、skills-8、build-1、build-17 | none | none |

build order: A、B、C、D、E、F、I 並行；H 先、G 後（兩組都改 `lib/registry.js`，依序跑，不另併檔——兩份 plan 各自 lint clean，併檔只是重排）。`docs/README.md` 由 D、E 共寫，照 `ledger.js ready` 不算共用。

不在本輪：away-5、gate-25、phone-qr-2、station-75 需要使用者在場；land-16、phone-qr-1 在等別的事。
