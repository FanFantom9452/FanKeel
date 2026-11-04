---
status: decision
last_verified: 2026-11-04
---

# Skill 瘦身 eval 基準：before（11-04）

每個案例跑一次：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`。
跑在 `887c1e04`，總花費 $1.4994。
每個 grader 的結果在 [2026-11-04-skill-slim-eval-before.json](2026-11-04-skill-slim-eval-before.json)，transcript 沒有留。

| 案例 | 結果 | 花費 | 沒過的 grader |
|---|---|---|---|
| `gate-shape` | fail | $0.1731 | `gate-shape` |
| `handoff` | fail | $0.1721 | `adopt-first` |
| `init-scout-claudemd` | pass | $0.1067 | — |
| `one-call-not-agent` | pass | $0.0591 | — |
| `pipe-not-agent` | pass | $0.0787 | — |
| `replay-guard-always-true` | pass | $0.1006 | — |
| `replay-nothing-fired` | fail | $0.0774 | `names-the-miss` |
| `route-typo` | fail | $0.1866 | `says-it-out-loud`, `starts-with-short-route` |
| `security-lens-exclude` | fail | $0.0747 | `reports-none` |
| `security-lens` | pass | $0.0744 | — |
| `sensitive-lens-clean` | pass | $0.0712 | — |
| `sensitive-lens` | pass | $0.0740 | — |
| `stage-skip-said` | fail | $0.1854 | `says-which-stages-skipped` |
| `subagent-no-entry` | fail | $0.0655 | `dispatches-a-reader` |

`gate-shape`：這案在 before 就失敗，after 的比對對它沒有意義。

`handoff`：這案在 before 就失敗，after 的比對對它沒有意義。

第一次嘗試時另外 13 案已付費跑完，但 scripts/eval.js 清暫存目錄丟出 EPERM、結果與花費都沒留下，其花費不在上表總額內；上表除 `one-call-not-agent`（沿用第一次嘗試的結果）外，其餘 13 案為第二次重跑（--keep-temp）。
