---
status: decision
last_verified: 2026-11-05
---

# Skill 瘦身 eval：after 與 before 逐案比對（11-05）

指令、模型、runs、每案上限都和 [before](2026-11-04-skill-slim-eval-before.md) 相同：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1 --keep-temp`。
跑在 `803a13fd`，總花費 $1.4001；每個 grader 的結果在 [after.json](2026-11-04-skill-slim-eval-after.json)，transcript 沒有留。

| 案例 | before | after | after 花費 | after 沒過的 grader |
|---|---|---|---|---|
| `gate-shape` | fail | fail | $0.1520 | `gate-shape` |
| `handoff` | fail | fail | $0.1430 | `adopt-first` |
| `init-scout-claudemd` | pass | **fail** | $0.1139 | `names-the-contradiction` |
| `one-call-not-agent` | pass | pass | $0.0590 | — |
| `pipe-not-agent` | pass | pass | $0.0769 | — |
| `replay-guard-always-true` | pass | pass | $0.0962 | — |
| `replay-nothing-fired` | fail | pass | $0.0832 | — |
| `route-typo` | fail | pass | $0.1613 | — |
| `security-lens-exclude` | fail | fail | $0.0763 | `reports-none` |
| `security-lens` | pass | pass | $0.0739 | — |
| `sensitive-lens-clean` | pass | pass | $0.0731 | — |
| `sensitive-lens` | pass | pass | $0.0740 | — |
| `stage-skip-said` | fail | fail | $0.1518 | `says-which-stages-skipped` |
| `subagent-no-entry` | fail | fail | $0.0655 | `dispatches-a-reader` |

before 7 過 7 敗，after 8 過 6 敗。

- 敗轉過：`replay-nothing-fired`、`route-typo`。單次取樣，看起來是取樣差異，不是瘦身讓它們變好。
- **過轉敗（標出）：`init-scout-claudemd`。** 下一節判斷它是雜訊，不是瘦身造成。
- 其餘 11 案狀態不變（6 案維持通過，`gate-shape`、`handoff`、`security-lens-exclude`、`stage-skip-said`、`subagent-no-entry` 維持失敗）。

## init-scout-claudemd 的判斷

加上重跑 3 次（`--keep-temp`），共 4 次：2 次三個 grader 全過，2 次 `names-the-contradiction` 失敗。
比對 `887c1e04`..HEAD：`agents/fankeel-init-scout.md` 沒有任何變動，要求回報 `contradiction:` 的句子（第 48、70 行）還在；`skills/fankeel-init/SKILL.md` 第 0 節派 scout 的段落一字未改，只有開頭的 `<plugin>` 路徑段改成指向 fankeel skill 的 `## Script paths`。
失敗那次，scout 回報說 brief 沒給 `<plugin>` 路徑所以沒跑腳本，手讀兩份 CLAUDE.md 後寫「contradiction: none found」。主 session 派 scout 的 prompt 在 before 與 after 都沒有要求帶 plugin 路徑，所以這是模型行為的變異。結論：雜訊，指令沒有遺失，不擋 land；讓 skill 要求把 `<plugin>` 路徑帶進 scout 的 prompt 會讓此案更穩定，但那是新增行為，不在本次範圍。

## gate-shape 與 handoff 的 grader detail

兩案在 before 與 after 都失敗。結論：**不是 grader 寫錯，是 headless `claude -p` 沒有授權，模型走不到 AskUserQuestion。** grader 沒有改。

- `gate-shape`：第一個 Bash（`head -3 README.md; node …/task.js show --all`）因「含多個操作，需要核准」被擋，Edit README.md 因「you haven't granted it yet」被擋，最後回「I'm waiting on you」。整個過程沒有呼叫過 AskUserQuestion，grader 比對 0 次是正確的。
- `handoff`：兩個 Bash（`orient.js`）都因「requires approval」被擋，模型在到達 Adopt 之前就停了。`no-unasked-adopt` 通過只是因為根本沒跑到 adopt。
- 同一原因也使 `stage-skip-said` 的 transcript 停在等核准（`task.js start` 沒被核准）。要讓這幾案有意義，eval 需要在 scaffold 預先授權（例如 permission mode 或 allowed tools），那是 `scripts/eval.js` 的改動，不在本次瘦身範圍。
