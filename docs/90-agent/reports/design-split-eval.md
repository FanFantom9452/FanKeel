---
status: decision
last_verified: 2026-11-29
---
before: 554655875 pass 12 fail 0
after: e8431b92b pass 12 fail 0
verdict: split-ok
plan: d41ee7e7f pass 10 fail 2 — reverted (working tree; parent commits)

# design 拆分前後 eval（2026-11-29）

指令：`node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir <tree> --summary <json>`，逐案等於 docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md:8 的跑法。
before 是 ba1f1fc92 的上一個 commit（design 第 3 步還在 SKILL.md）；after 是 group A（R1 讀檔檢查）落地的 commit。花費 before $1.6664、after $1.5032。

| 案例 | before | after | before 花費 | after 花費 | after 沒過的 grader |
|---|---|---|---|---|---|
| `init-scout-claudemd` | pass | pass | $0.2372 | $0.1111 | — |
| `one-call-not-agent` | pass | pass | $0.0669 | $0.0667 | — |
| `pipe-not-agent` | pass | pass | $0.0787 | $0.0765 | — |
| `replay-guard-always-true` | pass | pass | $0.1125 | $0.0962 | — |
| `replay-nothing-fired` | pass | pass | $0.0920 | $0.0929 | — |
| `route-typo` | pass | pass | $0.3088 | $0.3188 | — |
| `security-lens` | pass | pass | $0.0860 | $0.0904 | — |
| `security-lens-exclude` | pass | pass | $0.0835 | $0.0885 | — |
| `sensitive-lens` | pass | pass | $0.0879 | $0.0863 | — |
| `sensitive-lens-clean` | pass | pass | $0.0798 | $0.0800 | — |
| `stage-skip-said` | pass | pass | $0.3641 | $0.3267 | — |
| `subagent-no-entry` | pass | pass | $0.0690 | $0.0691 | — |

判準（handoff-sweep design R3）：after 通過數不少於 before → `verdict: split-ok`，plan、verify 可照拆；少於 → `verdict: stop`，兩站都不拆。單次取樣，翻轉的案例照 2026-11-04-skill-slim-eval-after.md:30 的讀法看作取樣差異，不另重跑。

## plan 拆分後

plan 站的 `## Splitting a plan that will not fit` 內文搬到 skills/fankeel-plan/split.md（commit d41ee7e7f），同一指令，`--plugin-dir` 指向那個 commit 的樹。花費 $1.5951。
通過數 10 少於拆前 12，照 design R3 撤回（工作樹還原，由 parent 提交）。

| 案例 | after（design 拆後） | plan 拆後 |
|---|---|---|
| `replay-guard-always-true` | pass | fail |
| `route-typo` | pass | fail |

其餘 10 案 plan 拆後皆 pass；單案花費未帶入，總計 $1.5951。

排除的案例：`gate-shape`（headless claude -p offers no AskUserQuestion tool, so the gate this case grades cannot be asked — `docs/90-agent/reports/eval-zero-cases.md`）、`handoff`（headless claude -p offers no AskUserQuestion tool, so the Adopt option this case grades cannot be offered — `docs/90-agent/reports/eval-zero-cases.md`）
