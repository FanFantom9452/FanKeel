---
status: design-intent
task: task-20261116T045731
---

# dispatch.workflow：打開時讀取扇出改走 Workflow

一句話：新增 profile 布林鍵 `dispatch.workflow`（預設 `false`）。打開時，survey、verify、audit 的站 agent 與 `/fankeel-ask` 的判官，不再用 Agent 一次派 reader，而是把要派的清單交給 `scripts/fanout.js`，由它寫出一支依 `dispatch.inflight` 分批的 Workflow script，在報告裡留一行 `workflow: <path>`。主對話照 build 的 workflow 組現有的交接跑它（`scripts/await.js:175`），再把 `Workflow returned:` 的結果交回去。

來由：使用者 2026-11-16 要求；TODO「workflow｜任務都沒用Workflow」（`docs/90-agent/todo/workflow-2.md`）；survey 報告 `.fankeel/build/task-20261116T045731/survey-2.md`。使用者選的範圍：判官的 reader、survey 的 reader、verify 的 verifier 與 adversary、audit 的 reader 與 reviewer。

## 1. profile 鍵

- `lib/profile.js` 加 `'dispatch.workflow': { values: ['true','false'], builtin: 'false', desc: … }`，寫法照 `init.skip`（`lib/profile.js:122`）。
- `docs/01-guide/profile.md` 由 `scripts/profile-table.js` 重新產生，`tests/profile-table.test.js` 維持綠。
- 關閉（或沒設）時，任何 brief、規則、skill 注入的文字都和今天一字不差。

## 2. 開法：profile 就是使用者的常備要求

- Workflow 只有主對話能呼叫，而且只在五種情況下開（`docs/90-agent/reference/subagents.md:243`）；其中一種是「使用者叫起的 skill 文字要求」。
- `skills/fankeel/SKILL.md:546` 一帶加一句：`dispatch.workflow: true` 是使用者自己設下的常備要求——await 印出 `workflow <path>` 時，開它就是照這份 skill 做。
- 關閉時這句不出現在任何注入文字裡。

## 3. 產生 script：`lib/fanout.js` 與 `scripts/fanout.js`

- `lib/fanout.js` 的 `fanoutScript(items, { name, description, inflight, phase })` 回傳一支 Workflow script 的文字。`items` 是 `{ label, prompt, agentType, model, effort? }`。
- 每個 item 都要有 `model`；沒有就丟錯（同 `lib/plantasks.js:548` 的理由：Workflow agent 沒指定就繼承主對話的模型）。
- 分批：Workflow 沒有單次呼叫的同時數設定（宿主上限 min(16, CPU−2)），所以 script 依 `inflight` 切成多批，每批一次 `parallel`；`inflight` 是 `unlimited` 時只有一批。
- 回傳值是 `[{ label, result }]`，順序與 items 相同；失敗的 agent 是 `result: null`，script 用 `log()` 說出哪幾個是 null，不靜默丟掉。
- `meta` 用 JSON 寫成純字面值（同 `lib/plantasks.js:560`）。
- `scripts/fanout.js write --session <id> --stage <stage> --items <json 檔或 ->` 把 script 寫到 `.fankeel/build/<task>/workflow-<stage>-<n>.js`，印出 `workflow: <path>`。

## 4. 站 agent 的 brief

- `lib/render.js:738`：`dispatch.workflow` 打開且 stage 是 survey、verify 或 audit 時，那一行改成：讀取扇出不用 Agent，把清單交給 `scripts/fanout.js write`，把它印的 `workflow:` 行寫進報告、結束這一輪；結果會以 `Workflow returned:` 回來。fixer、mutator、mover、writer 這些會寫檔或要逐一回應的派工照舊用 Agent。
- 交接不新增機制：`lib/handoff.js:773` 的 `workflowOf` 與 `scripts/await.js:175` 的 `workflow` 行對任何站的報告都適用。

## 5. 判官

- `agents/fankeel-judge.md` 第 31 行一帶：brief 帶 `workflow: on` 時，判官把 reader 清單交給 `scripts/fanout.js write`，回傳 `workflow: <path>` 並結束；主控跑 Workflow 後用 SendMessage 把結果交給同一位判官，判官再照原流程抽查、作答。
- `skills/fankeel-ask/SKILL.md`：寫明這一次 SendMessage 是交回 reader 的結果，不是第二個問題，不違反 one-shot。
- `hooks/brief.js` 補 `workflow: on`，位置與它補 `inflight:` 的地方相同。

## 6. 測試

- 今天會失敗：`fanoutScript` 給 7 個 item、`inflight: 3` 時，在 stub `agent`／`parallel` 下最多同時 3 個、共 3 批、回傳 7 筆且順序不變；`unlimited` 時 1 批。
- 今天會失敗：item 缺 `model` 時丟錯。
- 今天會失敗：profile `dispatch.workflow: true` 時，survey 的 brain brief 含 `scripts/fanout.js`；build 的 brief 不含。
- 今天會失敗：判官 brief 在開關打開時帶 `workflow: on`。
- 必須保持綠：開關沒設時，survey、verify、audit、build 的 brief 與判官 brief 和改動前逐字相同（以快照比對）；`tests/profile-table.test.js`。
- 產物檢查：寫出的 script 開頭是 `export const meta =`，可被 `new Function` 以外的方式解析（用 `node --check` 包一層 `async function`）。

## 沒驗過

- 宿主是否把「profile 打開 + skill 文字要求」當成開法。只能在 verify 實跑一次：開關打開、跑一次 `/fankeel-ask`，看主控是否開 Workflow。
