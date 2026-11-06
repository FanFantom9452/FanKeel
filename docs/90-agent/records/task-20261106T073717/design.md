# Design — 併回 suite --wait 修正

判決：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md（G2，suite-3 列）。class: bounded。frontend: no，不畫 mockup。

做法：把 e7ad5a323 的 `waitForRun` 移植到 main 的 `scripts/suite.js`，新增 `--wait <sha> [--max <s>]`，build close 改成在前景擋在這個指令上，brain 就不會停在背景 suite 上。

| file | change | dispatch |
|---|---|---|
| scripts/suite.js | 加 `--wait`/`--max`、`shaIn`、`waitForRun`（每次最多擋 8.5 分；還在跑就 exit 3；沒有鎖、60 秒內也沒有那個 sha 的紀錄就 exit 1）；結尾改成 `process.exit(r.code != null ? r.code : r.ok ? 0 : 1)`；檔頭註解補上用法 | implementer, sonnet |
| lib/suitelock.js | `alive` 重新匯出（G1 拿掉了，`--wait` 要用它判斷鎖的 pid 是否還活著） | 同上 |
| skills/fankeel-build/SKILL.md | :541-545 的 close 段改成：fast suite 在背景跑，同時派 review、跑 docs-check，之後前景執行 `suite.js --session <id> --wait <sha>`，`still running` 就再跑一次 | 同上 |
| tests/suite-wait.test.js | 從 e7ad5a323 取出，改到能在 main 上跑 | 同上 |

route：拿掉 plan 和 audit。plan 拿掉，是因為四列都是同一個 implementer 的一個 task，彼此依賴；audit 拿掉，是因為只動一段 skill 文字，verify 的 docs 檢查就夠了。

不做：`hooks/agent-end.js` 的 SubagentStop 拒絕、await 的 parked、agents/fankeel-brain.md 的說明（判決說等停滯再出現才做）。

proves it done：suite-wait 測試會檢查四件事：record 已在該 sha 時 `--wait` 印出結果行，綠 exit 0、紅 exit 1；鎖還被活著的 pid 持有時，`--max 1` 回 exit 3；沒有任何執行時回 exit 1。現在 main 沒有 `--wait`，所以這些都會失敗。
against the map：.fankeel/map.md 沒有衝突頁；docs/90-agent/reference 裡描述 suite.js 旗標的頁，在 verify 用 docs-check 對過。
unverified：tests/suite-wait.test.js 還沒在 main 上跑過，它用的鎖環境變數可能要配合 main 現在的 suitelock 調整。
spec: .fankeel/build/task-20261106T073717/design.md

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 併回 suite --wait 修正","options":[{"label":"Go to Build (Recommended)","description":"照這張表派一位 sonnet implementer，一個 task 做完 suite.js --wait、suitelock 重新匯出 alive、build skill close 段、搬 suite-wait 測試；route 已拿掉 plan 與 audit。"},{"label":"Stay in Design","description":"單次擋的上限：目前每次 --wait 最多 8.5 分（Bash 前景上限 10 分），超過就回 exit 3 再呼叫一次；要改上限或改成只回 exit 3 不擋，在這裡改。"},{"label":"暫停","description":"先停在這裡，不進 build，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Build：一個 sonnet implementer 移植 --wait"}
```
