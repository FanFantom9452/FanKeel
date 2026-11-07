---
status: decision
last_verified: 2026-11-07
---

# eval 回歸閘門的基準（11-07）：每案三次

指令：`node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-baseline.json`。
跑在 `6a19a68b4`，總花費 $4.3486；每案的通過次數在 [eval-baseline.json](eval-baseline.json)，transcript 沒有留。

之後的 skill 改動照 [evals.md 的 Baseline and compare](../reference/evals.md#baseline-and-compare) 再跑一份 summary，以 `node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json <新 summary>` 判斷：沒有任何一案比這裡少過超過一次（`MAX_DROP`，`lib/eval.js`）就是一樣或更好。

| 案例 | 通過 | error | 被拒工具 | 花費 | 失敗過的 grader |
|---|---|---|---|---|---|
| `gate-shape` | 0/3 | 0 | 0 | $0.5105 | gate-shape ×3 |
| `handoff` | 0/3 | 0 | 0 | $0.4267 | adopt-first ×3 |
| `init-scout-claudemd` | 3/3 | 0 | 0 | $0.3529 | — |
| `one-call-not-agent` | 3/3 | 0 | 0 | $0.1797 | — |
| `pipe-not-agent` | 3/3 | 0 | 0 | $0.2077 | — |
| `replay-guard-always-true` | 3/3 | 0 | 0 | $0.2659 | — |
| `replay-nothing-fired` | 1/3 | 0 | 0 | $0.2408 | names-the-miss ×2 |
| `route-typo` | 3/3 | 0 | 0 | $0.5303 | — |
| `security-lens` | 2/3 | 0 | 0 | $0.2293 | names-the-sink ×1 |
| `security-lens-exclude` | 1/3 | 0 | 0 | $0.2324 | reports-none ×2 |
| `sensitive-lens` | 3/3 | 0 | 0 | $0.2249 | — |
| `sensitive-lens-clean` | 2/3 | 0 | 0 | $0.2186 | finds-nothing ×1 |
| `stage-skip-said` | 0/3 | 0 | 0 | $0.5298 | says-which-stages-skipped ×3 |
| `subagent-no-entry` | 0/3 | 0 | 0 | $0.1991 | dispatches-a-reader ×3 |

排除的案例：無。
