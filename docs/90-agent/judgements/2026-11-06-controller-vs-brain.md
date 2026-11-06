---
judged: 2026-11-06T09:33:00.680Z
model: fable
agent: fankeel-judge
task: "主控注入瘦身：inject.js 依來源分流（機器事件給精簡版）＋ 搬走 skill 四段（判決 2026-11-06-hook-volume）"
session: 07ee6544-29d7-436c-8d57-ba157f81a937
stage: design
human: no
---

# Brief — 規則該注入給誰：主 session（controller）還是 brain

## Question

# Brief — 規則該注入給誰：主 session（controller）還是 brain

html: yes

## Question

`stage.agents` 把一站交給 `fankeel:fankeel-brain` 時，真正要遵守 stage 規則、做事的是 brain；主 session 只轉手（派 brain、等、印路徑、照抄 gate、轉 commit）。使用者的問題原文：「如果今天 PROFILE 是設定轉交給 BRAIN，那應該是 BRAIN 要知道做什麼事情、要遵守什麼規則，所以應該是 BRAIN 要被注入吧？不是主 SESSION 重複注入？」

請評估下面這份設計，並回答：注入的重心該不該從主 session 移到 brain；如果該，怎麼移最好。

## 目前的設計（待評）

`.fankeel/build/task-20261106T085350/design.md`：受控段裡，`hooks/inject.js` 讀 transcript 尾端最後一筆 user 的 `origin.kind`，機器事件（`peer` hand-back、`task-notification`）且沒用過就只送 `renderMachine` 的約 700 字元 stub（`ALWAYS` 加上該事件那一兩條 `controlRules`）；真人、判斷不出來、同 uuid 第二次、換站、`inspect().dropped` 變了、每第 10 次機器事件給全文。brain 不改：派出時一次拿齊（`lib/render.js:667` 的 brief、派送 prompt、進站讀 `skills/fankeel-<stage>/SKILL.md`）。另外把 skill 的四段加 build 一段搬進 reference 頁，原處留 stub。

## Options

- **A. 照現在的設計**（主 session 機器事件給 stub，brain 不變）。
- **A′. 主 session 機器事件只送一行指標**（「controller 規則未變，見 <path>」），壓縮後第一句仍給全文。
- **F. 主 session 照 A 或 A′ 瘦身，另外把 brain 的 stage 規則在它工作中途重新提醒**：PostToolUse／PreToolUse hook 在 subagent 內也會觸發（`hooks/budget.js` 現在就在 subagent 裡注入 `additionalContext`），可在 brain 的 context 長到某個量、或第 N 次工具呼叫時，重送該站 rules 加 shape；或在 brain 讀過 skill 後，按它正要做的動作（例如 Agent 派 implementer、Bash 跑 commit）注入那一條規則。
- **G. 別的分工**（例如 controller 規則改由 `task.js stage` 進站時印一次加 gate 答完時給，機器事件完全不注入）。

## Background — 已量到的

- 主 session（38b2fdf8，受控 build）：UserPromptSubmit 74 次 / 222,793 字元，其中 task-notification 30、peer hand-back 29、真人 1、未判定 14；build 段 55 次、平均 3,090 字元，內容是 controller 區塊（`lib/stages.js:757-778`），不是 build 規則（第一次判決 `docs/90-agent/judgements/2026-11-06-hook-volume.md` 已確認）。
- brain（同一任務，sonnet，派出 10 次）：第一輪 context 平均 17,372 → 最後 59,859，平均 31 輪。系統提示 `agents/fankeel-brain.md` 16,490 位元組。brain 的 transcript 在 `~/.claude/projects/F--ymlab-fankeel/38b2fdf8-76f1-441e-b56e-53834dc4f5b9/subagents/agent-*.jsonl`（meta.json 的 agentType 是 `fankeel:fankeel-brain`）。
- 同一任務 build 有 11 組「mode: lost」的 brain 失敗紀錄（`.fankeel/build/task-20261106T041101/build-g*-failed.md`）；verify 找到 build 漏掉的兩件事（phone.json 修正沒測試、rcseen 覆蓋 accountId）。這些是否與 brain 中途忘規則有關，未查。
- survey 三輪：`.fankeel/build/task-20261106T085350/survey.md`（transcript origin 時序有反例、`inspect().dropped` 可偵測壓縮、profile 各鍵已按需）。
- 每次重注入的原始理由：`docs/03-decisions/2026-09-04-stage-division-design.md:119-123`（skill 讀一次就忘，21 探 20 漏）、`docs/90-agent/reference/registry.md:775-784`。

## Paths to read

- `hooks/budget.js`（在 subagent 內注入的現成路徑、它拿得到哪些欄位：agent_id、agent_type？）
- `hooks/brief.js`、`lib/render.js` 的 `renderBrief` 與 `:640-700`（brain 的 brief 與派送內容）
- `agents/fankeel-brain.md`
- `hooks/inject.js:265-350`、`lib/stages.js:740-790`
- 抽樣 2–3 份 brain transcript：它有沒有讀 stage skill、在後段有沒有違反 stage 規則（例如 build 沒跑 reviewer、沒寫 ledger、gate 格式被 `hooks/gate.js` 退回），與這 11 次 lost 的原因
- `.fankeel/build/task-20261106T041101/build-g*-failed.md` 抽樣
- `docs/90-agent/reference/subagents.md` 關於 stage agent 的段落

## What counts as an answer

- 一個 pick（A、A′、F、G 或組合），附：主 session 每個受控 build 段省多少字元、brain 每次派送多花多少字元，以及為什麼值得。
- 直接回答使用者那句：規則該注入給誰，用證據說（brain transcript 裡有沒有中途忘規則的實例，沒有就說沒有）。
- 若選 F：觸發條件（context 量、工具次數、動作類型），從 `budget.js` 能拿到的欄位證明做得到，以及會動到的測試。
- 說清楚哪些無法驗證。

## Answer shape

七欄（`pick:` 開頭，`ask human:` 最後），接 `## 白話`（≤600 字元，繁體中文），再接 `## Summary`，Summary 放「方案 / 主 session 省 / brain 多花 / 風險 / 落點」比較表。

## Answer

pick: A（照現在的設計：主 session 機器事件給 stub、brain 不加中途注入），外加一條小跟進——把 `skills/fankeel-build/SKILL.md:477` 的「finding 後再派一位 reviewer 確認」抬進 build 的 `rulesFor`（派出 brief），不做 F 的 hook。
why: 規則早就是注入給 brain 的：派出 brief 帶 11 條 stage rules＋shape＋gate 形狀（`lib/render.js:667-676`，6,881 字元），11 份 brain transcript 每份第 1 回合就 Read 了 skill。
主 session 每句重收的是 controller 區塊（9 條 `controlRules`，`lib/stages.js:757-778`，整塊均 3,090 字元），不是 stage 規則；重複的是這塊，瘦它是對的。
brain 紀錄沒有「中途忘規則」模式：context 最高 74k tokens（`SOFT` 300k 永不觸發）；唯一系統性漏規則（SKILL.md:477）在每次第一個 finding 就漏，中途重送救不到。
10 份 failed（7 lost＋3 timeout，不是 11）是 `lib/handoff.js:845-850` 的閒置判定；g5 的「lost」agent 後來照常交回 build-g5.md:168。
F 做得到（`hooks/budget.js:124-133` 已在 subagent 內 PostToolUse 注入），但每次觸發 +1,961 字元、7 個 build brain 約 +60k，吃掉 A 省下的一半，卻沒有量到它能修的失敗。
would flip if: 兩份以上 brain transcript 出現同一規則前段有做、後段沒做（真的中途忘）；或 brain context 常態超過 150k tokens、`inspect().dropped` 顯示 skill 讀過後被壓縮掉。
unread: nothing（brain transcript 11 份中 3 份細讀、8 份只跑統計；`lib/chartroom/` 版式未讀，故不附 chartroom 圖）
delegated: `hooks/budget.js`、`hooks/guard.js:96-113`、`hooks/brief.js`（SubagentStart 段）、`lib/registry.js:131-149`、`.claude-plugin/plugin.json`、`tests/budget*.test.js`（sonnet）；`hooks/brief.js`、`lib/render.js:643-737`、`lib/stages.js:316,:770`、`agents/fankeel-brain.md`、`skills/fankeel-build/SKILL.md`（大小）（sonnet）；`hooks/inject.js:265-350`、`lib/stages.js:740-795`、`.fankeel/build/task-20261106T085350/design.md`、`survey.md`、`docs/90-agent/judgements/2026-11-06-hook-volume.md`、`docs/03-decisions/2026-09-04-stage-division-design.md:110-131`、`docs/90-agent/reference/registry.md:770-790`（sonnet）；`C:\Users\user\.claude\projects\F--ymlab-fankeel\38b2fdf8-76f1-441e-b56e-53834dc4f5b9\subagents\agent-*.jsonl` 11 份（細讀 aace2657、a6c6cb26、ac7c6976）（opus）；`.fankeel/build/task-20261106T041101/build-g*-failed.md` 10 份、`scripts/await.js:162-190`、`lib/handoff.js:832-851`、`docs/90-agent/reference/subagents.md:630-850`、`hooks/gate.js`（sonnet）
checklist: 1 budget.js 事件／欄位／subagent 判定／注入條件 — answered；2 SubagentStart hook 與 agent_type 是否進 PostToolUse — answered（agent_type 在 PostToolUse 只有 guard.js 註解佐證，無實錄）；3 brain 派出內容與字元數 — answered；4 fankeel-brain.md 是否叫它讀 skill、有無中途提醒 — answered；5 controller 區塊內容與大小、inject.js 現行邏輯 — answered；6 design.md stub 定義與 survey 數字 — answered（數字在判決檔 :37-40,:71，不在 survey）；7 2026-09-04 原始理由 — answered；8 brain transcript 有無讀 skill、有無後段違規 — answered；9 lost 成因 — answered（檔案無 reason 欄，成因從 handoff.js 推得）；10 subagents.md stage agent 段與 gate.js 範圍 — answered
ask human: nothing

## 白話

建議照現在的設計做（A）：主 session 收到機器事件時只給精簡版，brain 不另加中途提醒。你問「規則該注入給誰」——其實早就是注入給 brain 的：派出那一刻它就拿到整套站規則和 gate 形狀，而且 11 次派出每次都在第一回合把 skill 讀完。主 session 每句重收的是「怎麼派、怎麼等、怎麼轉 gate」的主控規則，跟站規則是兩回事；重複的是這塊，所以瘦身對象是它。像值班：做事的人進門就領整份工作單，櫃台只要有人敲門時被提醒一句「轉交給誰」。翻了 brain 的紀錄，沒有「做到後面才忘規則」的模式；真正漏掉的是一條埋在四萬字 skill 深處、從第一次就沒做的規則（找到問題後要再派一位 reviewer 確認），該把那條搬進派出時的 brief，而不是中途重送。那 10 份 lost 紀錄是等待器判「閒置」，不是 brain 忘了規則。

## Summary

### 比較表

| 方案 | 主 session 每個受控 build 段省 | brain 每次派送多花 | 風險 | 落點 |
|---|---|---|---|---|
| A（現設計：機器事件給 ~700 字元 stub） | ≈105k 字元（44 機器事件 ×（3,090−700）；判決 `2026-11-06-hook-volume.md:71` 範圍 94k–118k，約 25–30k tokens） | 0 | 來源誤判只會多送不漏（design.md:15）；stub 條目抽自同一 `controlRules` 陣列（design.md:16） | **選** |
| A′（機器事件只送一行指標） | ≈132k（比 A 多約 26k ≈ 6.5k tokens；一行以 100 字元估） | 0 | 交回那句正是 controller 要「印路徑→讀 json gate→照抄 AskUserQuestion」的時刻，一行指標要它再 Read 或憑記憶；多省的 600 字元不夠一次 Read 的成本 | 不選；可當 A 落地後的實驗 |
| F（A/A′＋brain 中途重送 rules＋shape） | 同 A/A′ | 每次觸發 +1,961 字元（build rules 1,746＋shape 215）；47 回合的 brain 若每 10 次工具觸發 ≈ +8–10k；7 個 build brain ≈ +60k | 沒有量到它能修的失敗；context 觸發永不發（最高 74k < SOFT 300k）；`agent_type` 在 PostToolUse 無實錄；動 `tests/budget.test.js`(10)、`budget-attach.test.js`(2)、`context-budget.test.js`(1) | 不選 |
| G（進站印一次＋gate 答完給，機器事件全不注入） | ≈170k | 0 | 2026-09-04 量到「讀一次就漏」20/21（決策 :119-131）；controller 等了很久才收到交回，那句最需要規則 | 不選 |
| 跟進：把 SKILL.md:477 抬進 build `rulesFor` | — | +≈150–200 字元/派送（brief 現 6,881，上限 9,500，`lib/render.js:809`） | 無；brief 明寫「brief 與 skill 衝突時 brief 贏」（`lib/render.js:667`） | 建議開 TODO，不併入本 design |

### 直接回答使用者那句

規則該注入給 brain——而且現況已經是。brain 在派出時一次拿齊：`renderBrainBrief`（`lib/render.js:643-737`）給它 11 條 stage rules＋輸出 shape（`:734`）、gate 形狀（`:674`）、handoff 路徑（`:672`）、「先 Read `skills/fankeel-<stage>/SKILL.md`」（`:667`）；`agents/fankeel-brain.md`（16,490 位元組）是它的系統提示；派送 prompt 只是站名（`lib/stages.js:770`）。主 session 收的不是 stage 規則，是 controller 區塊：9 條 `controlRules`（`lib/stages.js:757-778`，1,393 字元）＋`ALWAYS`（`lib/stages.js:124-127`，788 字元）＋狀態行，整塊均 3,090 字元、build 段 55 次共 169,926 字元；`hooks/inject.js:317` 每句全送，`:272` 只用 `<task-notification>` 前綴決定 away/queue，沒有任何 stub。所以「主 session 重複注入」是真的，但重複的是主控規則；brain 不需要那塊，也不會收到（UserPromptSubmit 不在 subagent 內觸發）。

### brain transcript 有沒有中途忘規則（opus reader，11 份）

- 11 份 brain：7 build、2 verify、1 survey、1 build-close（brief 說 10 次）。每份都在第 1 回合（jsonl :17 或 :18）Read 了 SKILL.md，之後不再讀。回合 13–47，context 17–18k → 43–74k tokens。每份都以 SubagentHandback 收尾，無一半途斷掉、無 ledger 漏寫、無 gate 被 `hooks/gate.js` 退回、無 brain 自己 `git commit`。
- 系統性漏規則一條：`skills/fankeel-build/SKILL.md:477`「When the first round returns a finding, one more reviewer confirms it」——6 個 build run 全部在第一個 finding 就直接派 fixer（aace:86、a45d:72、a0aa:119、a701:87、a6c6:147、a9e4:58）。這是「從頭就沒做」，不是「做到後面忘了」；它只存在於 42,694 字元的 skill 裡，不在 brief 的 rules 裡——正是 2026-09-04 決策 :119-123 說的失敗型態。中途重送 rules＋shape 不會把它送到，抬進 `rulesFor` 才會。
- 中途實例一件：a6c6cb26（build g5）在 :90 收到鄰居訊息要修 `tests/survey-affected.test.js`，:99 派 implementer 修，:134 派 reviewer 時範圍只給 `677d886ac..5aaff48f6 (docs only)`，那個測試 commit 沒被審。發生在回合 27/47、context 約 40–50k，任何 context 門檻都不會觸發；要靠 PreToolUse 在 Agent 派 reviewer 時提醒「範圍含上次審後所有 commit」才碰得到，但一件樣本不足以立 hook。
- fixer 回合沒再審（aace:86、a6c6:147、a701:147、a9e4:58）；SKILL.md:505-514 允許 fixer finding 跳過，屬合規灰區。

### lost 成因（sonnet reader）

- 10 份 failed 檔（g1、g3–g11，無 g2）：7 `mode: lost`、3 `mode: timeout`，每份 5 行（mode/agent/at/count/next），無 reason 欄（`build-g5-failed.md:1-5` 抽查相符）。
- `lost` 由 `scripts/await.js:162-178` 寫，條件在 `lib/handoff.js:845-850`：沒有新 commit 檔、handoff 未寫、transcript 閒置 ≥ idleMs（3 分）且沒有未回的工具/reply/背景 shell（11 分內），無 `waiting` 子代即 `lost`。純磁碟/transcript 閒置判定，不看交回文字。
- g5 的 lost 記的是 agent a6c6cb26c18e291c2，而該 agent 的 transcript 最後在 :168 交回 `build-g5.md`——即「lost」是等待器誤判（可能因 :71 的 PreToolUse:SubagentHandback hook 逾時 5 秒，或子代長跑），不是 brain 忘規則。其餘 6 份 lost 未逐一對照 transcript。

### F 的可行性（備查）

`hooks/budget.js:65` 以 `agent_id` 判 subagent；`:70-72` 用 `registry.readSession(root, session_id)` 取 stage；`:91-102` 用 `inspect(agentFile)` 讀 subagent transcript 的 usage（`lib/context.js:100-104`）；`:124-133` 在 PostToolUse 以 `SOFT` 300k 注入 `additionalContext`。`agent_type` 在 subagent 內有（`hooks/guard.js:98-105`），但只在 PreToolUse 有實際使用，PostToolUse 無實錄。工具次數今天沒有訊號，要自己數 transcript 的 tool_use 列。動作型觸發可掛在 PreToolUse `Agent|Task`（guard.js 已有 matcher）。所以 F 做得到，但沒有量到它修的失敗。

### 抽查結果

- `hooks/budget.js:65,:124-133`：如 reader 所述。
- `hooks/guard.js:98-105`：註解明寫 `agent_type` 在 subagent 內有、`agent_id` 只在 subagent 內有。
- `lib/render.js:667`：「Before anything else, Read …SKILL.md… the line here wins」。
- `lib/stages.js:757-778`：9 條 controlRules；`:770` 派送 prompt 為站名。
- `hooks/inject.js:272,:317`：只判 `<task-notification>` 前綴；`render()` 全塊每句送。
- `docs/03-decisions/2026-09-04-stage-division-design.md:119-131`：21 探 20 漏。
- `design.md:5,:9`：stub 定義與「brain 不改」如 brief 所述。
- transcript a6c6cb26 :99（implementer 修測試）、:134（reviewer 範圍 docs only）、:147（fixer 無 confirm reviewer）：與 reader 相符。
- `skills/fankeel-build/SKILL.md:477`：confirm-reviewer 規則在 repo 同一行。
- `lib/handoff.js:832-851`、`build-g5-failed.md`：相符。

### 無法驗證／備註

- `agent_type` 是否進 PostToolUse stdin：無實錄，只有 guard.js 註解。
- 7 份 lost 中只有 g5 對照了 transcript；其餘成因未逐一查。
- A′ 的一行大小（100 字元）是估的；design.md 沒寫。
- brain 的 skill 讀入後是否曾被壓縮（subagent 的 `inspect().dropped`）未查；context ≤74k，推定未壓縮。
- 本 judge 的 `node scripts/context.js add` 被 `hooks/guard.js` 以「read-only agent_type 的寫入命令」拒絕，故未寫 context.md；建議由主 session 補記三件事：（1）11 份 brain 皆第 1 回合讀 skill、context 最高 74k；（2）SKILL.md:477 在 6 個 build run 第一個 finding 就漏；（3）lost = `lib/handoff.js:850` 閒置判定。
- opus reader 自述已把上述（2）與 a6c6cb26:134 寫進 `F:\ymlab\fankeel\.fankeel\build\task-20261106T041101\context.md`（舊任務的 context，不是本任務的），請主 session 留意。
