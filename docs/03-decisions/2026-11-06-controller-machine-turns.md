---
status: decision
last_verified: 2026-11-06
---

# 受控段的機器輪只送短版 controller 區塊（11-06）

一句話：在 `stage.agents` 交給 brain 的那幾站，主 session 因 subagent 交回或背景 task notification 觸發的 UserPromptSubmit，`hooks/inject.js` 只送 `renderMachine` 的短版。build 的短版量得 1,279 字元，全文平均 3,090。真人 prompt、讀不到、同一筆已答過、換站、壓縮後、連續第 10 次機器輪都照舊給全文。

來由：task-20261106T085350。實測受控 build 段的 UserPromptSubmit 注入約八成是機器事件觸發的（判決 `docs/90-agent/judgements/2026-11-06-hook-volume.md`）；第二次判決 `2026-11-06-controller-vs-brain.md` 確認規則本來就在派出時交給 brain，主 session 收到的是 controller 區塊。

## 決定

- `lib/context.js` 的 `lastPrompt` 讀 transcript 尾端最後一筆帶 `origin.kind` 的 user 列，並用 `payload.prompt` 的前綴（`<agent-message`、`[Subagent hand-back]`、`<task-notification>`）再核對一次；對不上就當成不是機器輪。
- `machineState` 決定短版或全文，狀態 `{n, uuid, dropped, stage}` 經 `registry.touch` 寫進 entry 的 `machine` 欄。
- `lib/render.js` 的 `renderMachine` 從 `controlRulesFor` 的同一份規則濾掉四條只在真人 prompt 或 gate 答完才用得到的：`TODO wanted`、派 brain 與 deep thought、stage/down、轉送答案。gate 答完走 `hooks/resume.js`，那裡照舊給全文。
- 不另寫規則文字：短版的每一條都來自 `lib/stages.js` 的 `controlRules`。

## 為什麼

- brain 是 subagent，不觸發 UserPromptSubmit。它在派出時一次拿齊規則：11 份 brain transcript 都在第 1 回合讀 skill，沒有看到中途忘規則的例子。
  所以重複注入省的是主 session，不是 brain。
- 錯判只會多送全文，不會漏規則：每一個判斷不出來的情況都退回全文。

## 放棄了什麼

- 把 skill 的長段落搬進 reference 頁（原設計的 D）：`## Calibration` 的成因表與 `What delegation costs` 的理由已在 2026-11-04 的 skill 瘦身搬走。剩下的是測試守著的規則與主 session 非受控段要照做的程序。使用者在 plan 站撤掉。
- 機器輪只送一行指標：判官認為 controller 在機器輪仍要用 commit、await、印路徑那幾條，一行指標會讓它回頭找規則。
- 在 brain 工作中途重送 stage 規則：沒有找到 brain 中途忘規則的實例，不值得多花它的 context。
- 原設計估的 700 字元：機器輪實際要用的規則在 build 就有 1,279 字元，測試門檻改成參考 root 1,400、暫存 root 1,600。

## 還沒驗的

- 真實交回時 `payload.prompt` 是否帶 `<agent-message` 標記？transcript 裡 peer 列的內容與 `queued_command` 的 `prompt` 都帶。但 hook 實際收到的 payload 要等新版 plugin 安裝後，從新 session 的 transcript 量 `hook_additional_context` 的長度才知道。若不帶，功能等於沒開，但不會漏規則。
- `renderMachine` 回 null 時 hook 層退回全文的路徑沒有測試（`hooks/inject.js:324`），記成 TODO。
