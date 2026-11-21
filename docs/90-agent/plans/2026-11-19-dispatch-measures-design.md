---
status: design-intent
task: task-20261119T071043
judgement: `docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md`
---

# 派工量測：難度、gate 結果、規模、派工帶 model

判決 2026-11-19-session-dispatch-efficacy 的第 9 節要先補量尺，才答得出「opus 實作者值不值」與「opus mockup 值不值」。它指出的缺口有四個：

- 只有約三分之一的任務有類別。
- gate 紀錄沒有「退回＋理由」。
- 任務沒記規模。
- general-purpose agent 沒帶 model 時跟主對話跑 opus。

這份設計補這四項。它只加欄位與一個拒絕，不改任何既有欄位的意思。

## 1. 任務難度：`measure.tier`

- `task.js start`、`route`、`adopt` 寫入 `measure.tier` 與 `measure.tierFrom`，每個任務都有，不論怎麼起。
- `tierFrom: "class"`：有人說了類別（`--class` 或 `class.default`），`tier` 就等於那個類別。
- `tierFrom: "todo"`：沒說類別、但帶 TODO 清單起的任務（`--todo`，巡查走這條），`tier` 記 `patrol`，分析時自成一桶。使用者 2026-11-19 在 design 選的。
- `tierFrom: "route"`：沒說類別也沒帶 TODO 時從路線推，取路線上最重的一站。
  - 有 `plan` 或 `audit` 就是 `architectural`。
  - 有 `design` 就是 `bounded`。
  - 其餘是 `spike`。
- `class` 本身不動。`lib/render.js:694` 的 `dispatchFor` 讀 `class` 決定實作者的最低模型（architectural 會抬到 opus）。推出來的難度若寫進 `class`，巡查任務會被抬到 opus，等於改了派工，這不是量測該做的事。
- `route` 指令改路線時重算 `measure.tier`。新路線是預設路線時，`class` 照舊被設上，`tierFrom` 變成 `"class"`。

## 2. Gate 結果：`outcome` 與 `reason`

- `lib/gates.js` 的 `gatesFrom` 在每筆 gate 加 `outcome`，取值如下：
  - `go`：`Go to …`、`Wrap up …`。
  - `back`：`Back to …`。
  - `stay`：`Stay in …`。
  - `other`：列出來的其他選項，例如暫停、交接、匯出並回顧。
  - `typed`：`picked` 不等於任何一個 label，代表使用者自己打字。
  - `null`：沒回答。
- 比對 label 前，先去掉結尾的 ` (Recommended)`。
- 每筆也加 `reason`：
  - `typed` 時寫 `picked` 的原文。
  - `back`、`stay` 時寫被選選項的 description。
  - 其他情況不寫。
- 舊紀錄不遷移。`lib/station.js`、`lib/taskcard.js` 只讀既有的鍵，多出的鍵不影響它們。

## 3. 任務規模：`measure.files` 與 `measure.planTasks`

- `task.js intends <plan>`：每份 plan 檔寫 `measure.planTasks[<plan 路徑>] = <task 數>`。以路徑為鍵，同一份 plan 讀兩次不會重算；design 檔不算。
- `task.js land`：land log 的 merge 記錄同時有 `base` 與 `sha` 時，寫入 `measure.files` = `git diff --name-only <base> <sha>` 的行數，並設 `measure.filesFrom: "merge"`。
- 沒有 merge 記錄的（直接在 base 分支上做、`stay`）改寫 `claims` 的數目，`filesFrom: "claims"`。`claims` 上限 60（`lib/registry.js:63`），也不含 Bash 寫入，所以這只是下限。

## 4. general-purpose 派工要帶 model

- `hooks/guard.js` 的 Agent 分支在以下三個條件同時成立時拒絕派工：
  - 這個 session 有進行中的 fankeel 任務。
  - `subagent_type` 沒給、是 `general-purpose` 或 `claude`。
  - `model` 不是字串。
- 拒絕訊息：`fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`。
- 用拒絕，不用改寫：auto 模式會拒絕被 hook 改寫過的輸入（`hooks/title.js:22`），改寫在 auto 模式不會生效。
- 以下兩種不擋：
  - `fork`：它本來就忽略 `model`。
  - 自帶 model 的 agent 檔（fankeel 的各 agent）。
- 範圍只限 fankeel 任務進行中，這是使用者 2026-11-19 在 design 選的。判決抓到的 SBIR 批次 session 02904325 當時有任務，所以涵蓋得到。

## 5. 文件

- `docs/90-agent/reference/registry.md` 加 `measure` 的四個鍵，以及 `gates[]` 的 `outcome`、`reason`。

## 成功條件

以下四組測試現在都失敗，做完後通過：

- `tests/measure-tier.test.js`：
  - 用 `--route survey,plan,build,verify,land` 起的任務有 `measure.tier: architectural`、`tierFrom: route`，而且沒有 `class`。
  - 帶 `--todo` 起、沒說類別的任務有 `tier: patrol`、`tierFrom: todo`。
  - 用 `--class bounded` 起的任務有 `tier: bounded`、`tierFrom: class`。
- `tests/gates-outcome.test.js`：五種 `outcome` 各一筆；`typed` 的 `reason` 等於打的字；`back` 的 `reason` 等於該選項的 description；`Go to Design (Recommended)` 判成 `go`。
- `tests/measure-size.test.js`：
  - `intends` 一份有 3 個 task 的 plan，`planTasks` 等於 3；同一份 plan 再 intends 一次仍是 3。
  - land merge 後 `files` 等於 merge 改到的檔數。
- `tests/guard-model.test.js`：任務中 general-purpose 沒帶 model 被拒；帶了就放行；沒有任務時放行；`fork` 放行。

檢查產出：同一份 registry 紀錄裡，`gates[].outcome` 的 `back` 數要等於 `picked` 以 `Back to` 開頭的筆數。

## 沒驗過的

- Workflow 腳本裡的 `agent()` 呼叫會不會經過 PreToolUse 的 Agent hook 還沒查過。不經過的話，第 4 節管不到 Workflow 裡沒帶 model 的呼叫；fankeel 自己寫的 Workflow 腳本都帶 model。
