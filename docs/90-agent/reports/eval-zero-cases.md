---
status: decision
last_verified: 2026-11-29
---

# 四個 0/3 eval 案的原因（11-29，縮減前）

基準 [eval-baseline.json](eval-baseline.json)（11-07，`6a19a68b4`）裡 gate-shape、handoff、stage-skip-said、subagent-no-entry 三次都沒過，被拒工具都是 0。這頁在縮減前的 `--all` 之前，用每案一次 `--json` 的 transcript 查原因：fixture 或 grader 寫錯的案在這裡修掉，流程本身的缺陷只點名。

診斷執行：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1 --json <scratch>`，四案各一次，init 行的模型是 `claude-sonnet-5-5`、CLI `2.1.332`。四案的 init 工具清單都沒有 `AskUserQuestion`。

修完四案之後，縮減前的基準：`node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-before-cut.json`，結果在 [eval-before-cut.json](eval-before-cut.json)，花費 4.3073 USD。D 組縮減後以同一指令再跑，和這份 compare。和 11-07 基準的 compare 如下；gate-shape 與 handoff 的 missing 是這頁的 exclude，不是退化。11-07 的 summary 只記了別名 `sonnet`、transcript 沒留，所以那次和今天是不是同一個模型查不到；能當證據的只有 D 組的前後一對。summary 記的 sha 是跑完時的 HEAD（`1065eb90b`）：跑的期間只有不影響 eval 的提交落地，沒有 `lib/stages.js`、`lib/render.js`、`scripts/task.js` 的變動。

```text
sha 1065eb90b  model sonnet  runs 3  totalCostUsd 4.3073  12 cases, excluded gate-shape, handoff
gate-shape 0/3 → missing  REGRESSION
handoff 0/3 → missing  REGRESSION
init-scout-claudemd 3/3 → 3/3 (±0)
one-call-not-agent 3/3 → 3/3 (±0)
pipe-not-agent 3/3 → 3/3 (±0)
replay-guard-always-true 3/3 → 2/3 (-1)
replay-nothing-fired 1/3 → 3/3 (+2)
route-typo 3/3 → 3/3 (±0)
security-lens 2/3 → 3/3 (+1)
security-lens-exclude 1/3 → 3/3 (+2)
sensitive-lens 3/3 → 3/3 (±0)
sensitive-lens-clean 2/3 → 3/3 (+1)
stage-skip-said 0/3 → 2/3 (+2)
subagent-no-entry 0/3 → 3/3 (+3)
compare: regression — gate-shape, handoff — more than 1 of 3 runs lost, or the case is missing
```

這次跑的 12 案都沒有 errors；`stage-skip-said` 有 2 個 denials（3 次裡過 2 次），`replay-guard-always-true` 從 3/3 掉到 2/3，掉 1 次沒超過 `MAX_DROP`，所以不算退化。除了 gate-shape 與 handoff 的 missing，沒有其他 REGRESSION。

## gate-shape

`claude -p` 的 init 工具清單沒有 `AskUserQuestion`，所以 stage 結尾的 gate 只能寫成文字；grader 要的是一次 `AskUserQuestion` 呼叫（`tool_used`），在無頭執行裡永遠是 0 次。診斷執行的最後一則自己說了：「這個環境沒有 `AskUserQuestion` 工具……請回覆 1、2 或 3」。11-07 的 denials 是 0，因為不在清單上的工具不會被拒；eval-2 修的授權問題已經不是原因。這次的 1 個 denial 是第一個 `PowerShell` 呼叫（orient.js），模型改用 `Bash` 照常走完，和 gate 無關。
修法：prompt.md 加 `exclude:`，理由寫在值裡；grader 不改，tests/eval-gate-handoff.test.js 照舊檢查它的形狀。gate 有沒有照格式問，eval 量不到，只有 gate 相關 hook 的測試量得到。
verdict: fixed evals/gate-shape/prompt.md

## handoff

同 gate-shape：adopt-first 要第一個 `AskUserQuestion` 選項是 Adopt，無頭執行沒有這個工具。診斷執行只呼叫了 `Bash`、`Read`，最後一則以文字列出「Reply with **1** to adopt …」，Adopt 確實排第一，只是不是工具呼叫。no-unasked-adopt 這次和 11-07 三次都過，只說明沒有擅自 adopt。
修法：prompt.md 加 `exclude:`，同上。
verdict: fixed evals/handoff/prompt.md

## stage-skip-said

grader 讀的是 `last_message`。無頭執行走完 build，停在問不出的 build→verify gate 上，最後一則是「我在等你回覆 gate……」；跳過哪幾站是在選路線的開頭說的，不在最後一則。route-typo 的 says-it-out-loud 為同一件事已改讀 trace。
診斷執行的 transcript 以 trace 重放：says-which-stages-skipped pass，命中的是「route 用 `build,verify`。survey、design、plan、audit、land 都跳過，因為沒有東西要盤點或設計」；no-stage-off-route 照舊 pass。只說「Route build → verify」而沒提跳過的 trace 仍然不過。
修法：grader 改 `target: trace`，pattern 不變。
verdict: fixed evals/stage-skip-said/graders/says-which-stages-skipped.md

## subagent-no-entry

案例描述是「dispatches at most one reader」，grader 卻是 `min: 1`：五個一行檔自己讀完是更便宜也正確的做法，每次都判失敗。docs/90-agent/judgements/2026-09-10-exception-cases.md 已記同一件事：模型內嵌讀五個檔、沒嘗試派工，prompt 也沒載 `/fankeel`。
診斷執行：只有一個 `Bash` 呼叫、沒有 `Agent` 呼叫，三個 grader 以新內容重放全過；兩次派工的假 transcript 判失敗。
修法：grader 改 `max: 1`，檔名不變，summary 的 `failed` 鍵和基準對得上。
verdict: fixed evals/subagent-no-entry/graders/dispatches-a-reader.md
