---
status: current
task: task-20261113T012037
---

# Gate 一次寫對：hook 代印四行、代送題目、一次列完、記放行

判決：[2026-11-13-gate-first-try.md](../90-agent/judgements/2026-11-13-gate-first-try.md)

判決（2026-11-13-gate-first-try）的 pick 是「報告檔的 json gate 是唯一原稿，程式代送，不叫 model 重打」。
本設計照 pick 做，但第 (1) 項依 design 階段的實測改了載體。

## 0. 實測（2026-11-13，Claude Code 桌面 app，auto 權限模式）

- PreToolUse 只回 `hookSpecificOutput.updatedInput`、不帶 `permissionDecision`，AskUserQuestion 的 `questions`（題目句與選項 label）被換掉；使用者看到的是改寫版，答案也以改寫版的題目為 key，PostToolUse 收到的 `tool_input` 也是改寫版。auto 模式沒有拒絕。
- 同一個 hook 輸出的 `systemMessage` 在桌面 app 的題目卡片前看不到（使用者截圖）。判決的「would flip」條件成立：四行不能靠 systemMessage。
- 使用者看過示範卡片後選「四行塞進題目卡片」：hook 把報告檔的四行接在 `questions[0].question` 下方（空一行，每部分一行）。

## 1. 四行白話由 hook 放進題目

- stage gate（`isGate` 或 `backGate`）放行時，hook 從報告檔 json gate 的 `plain` 取四行，經 `updatedInput` 接在第一題的 `question` 後面；不再翻 transcript，`plainUnprinted`、`waitForPlain`、`saidThisTurn` 與 `plain-*.json` 狀態檔一併刪除。
- `plain` 欄位本身的格式檢查（`plainProblem`）照舊，壞了仍退件（併入第 3 節的一次列完）。
- 題目已經帶著這四行（controller 自己貼了）時不重複接。
- 預答、監控站代答、gate.away 的離開題都作用在改寫後的題目上，`answers` 的 key 是改寫後的題目句。
- 注入給 controller 的「先印四行」規則（`lib/stages.js` 的 Every gate 行、controller 的 `its plain lines printed above it`）與 `skills/fankeel/SKILL.md:461`、`enforcement.md:96`、`plain-language.md` 改成「四行由 hook 放進題目卡片，session 不必另印」。

## 2. 機械差異與抄走樣由 hook 代送

- session 自己打的 gate：`header` 不等於 `gateHeader(from, to)` 時換成正確值；option one 只差大小寫（不分大小寫等於 `Go to <Next>`／`Back to <Stage>`）時換成正確大小寫。換完再跑格式檢查，剩下的才退件。
- controlled 站：題目「看起來是在抄 json gate」（現行 `looksLikeAttempt`）卻不逐字相符時，改以檔案的 `questions` 原文代送，不再退件 `not-word-for-word`。
- 代送一律只回 `updatedInput`、不帶 `permissionDecision`。實測 auto 模式可用，所以不另做 auto 模式的退件分支（判決原本的退路）；若之後 auto 模式開始拒絕，退件訊息會一次列完（第 3 節）。
- `lib/stages.js:125` 的 `{{NEXT}}` 改注入字面的 option one（`Go to Plan`），讓第一次就寫對的機會變高；hook 的大小寫修正是第二道。

## 3. 非退不可時一次列完

- session 自己打的 gate：`reportMissing`、gate-19 格式（`formatProblems` 全部）、`plainProblem` 收在同一封退件裡，`hooks/gate.js:544-561` 不再先 return。
- 退件的 intercepts 規則名取第一個問題的規則。

## 4. 放行記一筆，算首次通過率

- stage gate 放行時，`intercept('gate-pass', 'pass', …)` 記一筆；代送放行另帶 `fixed: true`。
- `lib/intercepts.js` 的 `summary()` 把 `pass` 列從 `total` 與 `byRule` 排除（監控站與任務卡讀 `total`，不能被灌大），另回 `gates: { n, firstTry }`：一筆 pass 之前、同 session 同 stage 自上一筆 pass 以來沒有 gate.js 的 deny，就算首次通過。
- `node scripts/sessions.js --intercepts` 多印一行 `stage gates N, first try M (P%)`。

## 成功標準

- 會失敗的測試：tests/gate-plain.test.js 改成「沒印四行也放行，且 `updatedInput.questions[0].question` 以四行結尾」；tests/gate-format.test.js 加「`Go to plan` 被改成 `Go to Plan` 放行」「缺區塊加 header 錯在同一封退件」；tests/gate.test.js 加「抄走樣被代送」；tests/intercepts.test.js／sessions-intercepts.test.js 加 pass 列不進 total、首次通過率。這些在現行程式全都失敗。
- 上線後：連續 30 個 stage gate 至少 24 個一次過，用 `sessions.js --intercepts` 量（另記 Watch TODO）。

## 不解決的

- 內容類退件（說明寫 TODO 編號、過長、報告漏列 TODO）仍會退，只是一次列完。
- 完全沒寫 json gate 區塊仍退一次；hook 不代寫報告。
- 第二個在 AskUserQuestion 上回 `updatedInput` 的 PreToolUse hook 會互相蓋掉，之後不能再加。
