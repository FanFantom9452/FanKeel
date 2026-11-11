---
judged: 2026-11-11T02:37:49.580Z
model: fable 5.2
agent: fankeel-judge
task: "分析近 50 個 session 的 agent token 用量：為何 build agent／fable 判官超過 350k–500k，該不該拆更細或多輪 ask"
session: fc7d1cbc-3ebb-4a5c-83c0-7370cdc42802
stage: survey
human: yes
---

# html: yes

## Question

html: yes

# Question

近 50 個 session 裡，派出去的 agent（build 的 implementer／brain、general-purpose、mockup，以及 fable 判官）token 用得很兇：使用者看到有的「超過 350k 還在跑」，也看到一個 fable 判官到了 ~500k。使用者問三件事，要一個 pick：

1. 為什麼這麼高？是 context 真的長到 350k+，還是看到的是別的數字（累計 input、cache 讀取、output）？
2. 判官的設計是「派便宜的 reader 讀檔、判官馬上給結論」，為什麼 fable 判官還會到 ~500k？是判官自己在讀檔、reader 回傳太長、還是 xhigh 思考的 output？
3. 降成本該怎麼做：把任務拆更細／拆更多 group？還是把 /fankeel-ask 改成多輪（主動先 call 一次 ask → 出 HTML 給人看 → 判完若有問題，gate 自動再問／再判）？還是別的？

# Options

- A. 不改架構，修量測與漏洞：station／報告把「單次 context 峰值」「累計 input（多為 cache read，約 1/10 價）」「output」分開顯示；判官與 brain 嚴格只派 reader、自己不讀檔；reader 回傳設上限。
- B. 拆更細：build 的 plan task／group 切得更小，或對單一 agent 設 context 上限（例如超過 N k 就交接給新 agent），讓每個 agent 的 context 不會長到 200k–300k。
- C. 多輪 ask：ask 由流程主動觸發第一次，出 HTML 給人看，判完若有問題 gate 自動接第二輪判官。
- D. 以上的某種組合，或判官認為更好的別的做法（要具體到改哪個檔、哪條規則）。

# Background（控制者已量的數字 — 只讀掃描，請 reader 複核）

資料：`C:/Users/user/.claude/projects/F--ymlab-fankeel/` 下 mtime 最新的 50 個主 session，每個 `<sid>/subagents/agent-*.jsonl`（`.meta.json` 有 agentType）。共 1857 個 subagent。

**注意量測陷阱**：Claude Code 的 jsonl 一則 assistant 訊息會拆成多行（每個 content block 一行），每行帶同一份 `message.usage`。不以 `message.id` 去重，turns、累計 input、output 都會被灌大好幾倍；「峰值」不受影響。

第一次掃描（峰值正確，累計未去重）：
- **沒有任何 subagent 的單次 context 峰值超過 350k**；最高 305k（general-purpose @ opus，123–186 個 assistant 行，70–104 次 tool call）。峰值 >200k 的有 24 個，大多是 **general-purpose @ opus**（25 個，中位峰值 229k）和 **fankeel-mockup @ opus**（17 個，中位 139k，最高 295k）。
- 也有 reader 長到 300k：`b9c824ac/agent-a2cdfafefa6f0a208`（fankeel-reader @ sonnet，峰值 302k，120 次 tool call）、`1452cf01/agent-ac5213ca69fabdba8`（fankeel:fankeel-reader @ opus，峰值 299k，120 次 tool call）。reader 本該「讀完回幾行」。
- 依類型的累計 input（未去重，只看相對大小）：fankeel-brain @ sonnet 最多（289 個，中位峰值 55k，最高 214k），其次 general-purpose @ opus、reviewer @ sonnet、implementer @ sonnet、mockup @ opus。
- 判官（fankeel-judge）19 個：fable-5-1 中位峰值 67k，最高 154k；fable-5-2 一個 118k。

去重後的兩個最大判官：
- `2624ae72-988f-4968-b5cb-ea36a0771433/subagents/agent-aa26cfdf9168ec458.jsonl`（fable-5-2）：**7 次 API 呼叫，峰值 118k，累計 input 517k**（cache write 118k，其餘是 cache read），output 68k；自己 Read 9 次、派 Agent 20 次、Bash 3 次。→ 控制者猜「500k」就是這個累計 input，請證實或推翻。
- `26b7d5f3.../subagents/agent-a788d063456820650.jsonl`（fable-5-1）：17 次呼叫，峰值 154k，累計 1456k，output 18k；**自己 Read 14 次、Bash 13 次，只派 3 個 Agent** — 判官自己在讀檔。

使用者看到「350k／500k」的地方未確認：可能是監控站（`scripts/station.js`、`lib/station*.js`）、桌面 app 的 agent 面板，或 Agent 工具回傳的 token 數。請 reader 查 station 對 agent 顯示的是哪個數字。

相關設計與過去判決（`why.js` 找到的）：
- `docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md` — 先前判過「fan-out 值不值」
- `docs/90-agent/judgements/2026-10-18-main-session-cost.md` — 主對話成本
- `docs/90-agent/reference/subagents.md` — 何時派 agent 的準則
- `agents/fankeel-judge.md`、`agents/fankeel-reader.md`、`agents/fankeel-brain.md`、`agents/fankeel-implementer.md`（plugin 源碼在 `F:/ymlab/fankeel`，安裝版在 `F:/ymlab/fankeel-dist`）
- `skills/fankeel-ask/SKILL.md`（目前是 one-shot：一個 stage 一題，第二題要使用者再打 /fankeel-ask，或 `judge.js answered` 的分支外追問）
- `skills/fankeel-build/SKILL.md`（group 怎麼切、implementer 怎麼派）
- profile：`dispatch.inflight unlimited`、`compact.at 350000`（只對主對話）、`stage.agents survey,build,verify`、`judge.model fable`、`dispatch.floor sonnet`

# What to read (readers)

1. 對上面列出的幾個 transcript **以 message.id 去重**重算：呼叫次數、峰值、累計 input 拆成 cache_read／cache_creation／input、output；並抽出它們讀了什麼（哪些 tool_result 最大）、prompt 是誰派的、做的是什麼任務。
2. 在 50 個 session 裡以去重方式重算各 agent 類型的累計成本，換算成相對價（cache read ≈ 0.1×、cache write ≈ 1.25×、output 依模型；用 claude-api 的定價，fable > opus > sonnet）。成本主要是長 context 的 cache read 累積（turns × context），還是 output？
3. 判官為何自己讀檔：對照 `agents/fankeel-judge.md` 的規則和那兩個 transcript 的實際行為。
4. general-purpose @ opus 的 25 個是誰派的（哪個 skill／主對話），為什麼不是 fankeel 的 typed agent。
5. 長 reader（300k）的 prompt 是什麼、為何讀了 120 次。
6. station 顯示 agent token 的是哪個欄位。

# Swap nouns for verbs（開放題）

先把「拆任務」「多輪 ask」換成動詞看：要降的是「每次呼叫重讀整段 context」這個動作，還是「做錯再重做」這個動作。再從別的領域借一兩個做法（例如：編譯器的 incremental build、資料庫的 checkpoint、MapReduce 的 combiner、醫院的分診），說明借的是哪個實務。最後收斂到一個 `pick:`。

# What counts as an answer

- 先回答「350k／500k 是什麼數字」，用去重後的實數。
- 成本拆解：長 context 的 cache read、output、重做，各佔多少（相對價）。
- 對 B（拆更細）與 C（多輪 ask）各給一句「會省／不會省，因為數字 X」。
- pick 要具體到改哪幾個檔、哪條規則、哪個 profile 鍵；若建議新上限（例如 agent context 上限、reader 回傳上限），給數字和依據。
- 附一張比較表（選項 × 省多少 × 代價 × 風險），和一張「各 agent 類型累計成本」圖（chartroom fence）。

# Answer shape

judge 的七個欄位（`ask human:` 最後），`## 白話` ≤ 600 字（繁體中文），`## Summary` 不限長度，含上述表與圖。

## Answer

pick: 組合做法（brief 的第四個選項）：任務不拆更細，ask 不改多輪，改四處 — ① `skills/fankeel-plan/SKILL.md:70-79` 的 plan 寫手改成有型別的 agent，並規定批次讀檔；② `hooks/title.js:49-51` 在 auto 模式不再改寫 Agent 呼叫；③ `hooks/pane-agents.ts:47` 與 station 列（`lib/usage.js:625`）改顯示 context 峰值和金額；④ `hooks/budget.js:95` 讓 3,000 字回傳上限也擋 SubagentHandback。profile 不加鍵，`lib/context.js:48-49` 的 300k／450k 不動。
why: 350k 和 500k 都不是 context。1,874 個 subagent 的單次 context 最高 305k，因為 `hooks/budget.js:141` 在 300k 就催它交接；pane 的數字是累計輸入＋cache 寫入＋輸出（`hooks/pane-agents.ts:47`），station 列是五欄全加（`lib/usage.js:497`）。
那位 fable 判官的 context 峰值是 118k；500k 上下的三個候選都是加總（7 次呼叫的輸入累計 517k、station 列 585k、判官加 10 個 reader 492k）。它花 $3.98，輸出佔 68%，自己讀檔只有 16.6k 字。
subagent 共 $549：cache 寫入 43%、輸出 33%、cache 讀取 24%。150k 以上的呼叫佔 18.3%，其中 implementer、reviewer、brain 合計只有約 $5（0.9%），所以拆更細省不到。
最貴的一組是主對話在 plan 階段派的 general-purpose@opus 寫手：25 個、$114（20.9%），每個用 46–100 次單發的 sed／cat 讀到 300k。多輪 ask 每多一輪加 $3–5，因為第二位判官從新 context 起（`skills/fankeel-ask/SKILL.md:36`）。
抽查 12 位 reader：11 位引的行相符；判官那位寫的 `subagent_tokens: 136320` 行號對，但原文是 XML 標籤形式；brain 那位沒留 path:line，我改用另一位 reader 的數字對帳，對得上。
would flip if: cache 讀取價回到輸入價的 0.1 倍以上（`lib/prices.js:46,52` 現在是 0.05 倍），長 context 重讀的佔比會加倍，把 300k 降到 150–200k 才划算。
量出 mockup 的截圖佔它 context 過半，mockup 規則就升到第一項；批次讀檔實測後 plan 寫手的呼叫次數沒降，就改成 sonnet reader 讀、opus 只寫。
unread: 桌面 app 的 agent 面板（只在使用者螢幕上）。`scripts/station.js` 和 `lib/station*.js` 本身：reader 追到 `lib/usage.js`、`lib/detail.js`、`hooks/pane-agents.ts`，沒回報這兩處的行，station 瀏覽器端數字旁的標籤文字也沒找到。`docs/90-agent/reference/subagents.md` 708–1192 行只 grep。判官的思考內容在 transcript 裡是加密的。
delegated: 50 個 session 的主檔與 `subagents/agent-*.jsonl`、`lib/prices.js`（opus）；`2624ae72-…/subagents/agent-aa26cfdf9168ec458.jsonl` 與該 session 主檔（sonnet）；`26b7d5f3-…/subagents/agent-a788d063456820650.jsonl`、20 個判官 transcript、`agents/fankeel-judge.md` 的 git 歷史（sonnet）；`b9c824ac-…/agent-a2cdfafefa6f0a208.jsonl`、`1452cf01-…/agent-ac5213ca69fabdba8.jsonl`、235 個 reader transcript（sonnet）；60 個 general-purpose 與 17 個 mockup transcript、`hooks/guard.js`、`hooks/dispatch-gate.js`（sonnet）；brain／implementer／reviewer／fixer transcript（sonnet）；`lib/usage.js`、`lib/detail.js`、`hooks/pane-agents.ts`、`hooks/pane-status.ts`、`lib/context.js`、`hooks/budget.js`、`hooks/compact.ts`、`F:/ymlab/fankeel-dist` 的同名檔（sonnet）；`docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md`、`docs/90-agent/judgements/2026-10-18-main-session-cost.md`、`docs/90-agent/reference/subagents.md`、`lib/render.js`（sonnet）；`agents/*.md` 16 個（sonnet）；`skills/fankeel-ask/SKILL.md`、`scripts/judge.js`、`skills/fankeel/SKILL.md`、`hooks/gate.js`（sonnet）；`skills/fankeel-build/SKILL.md`、`skills/fankeel-plan/SKILL.md`、`lib/handoff.js`（sonnet）；`scripts/task.js profile show`、`lib/profile.js`、`.claude-plugin/plugin.json` 到 150 行（sonnet）；ask human 的冷讀（sonnet）。
checklist: 1 各類型成本與組成 — answered。2 150k 以上呼叫佔多少、cache 重寫佔多少 — answered（重寫只有上限 11.4%，真正過期的金額沒單獨加總）。3 哪種算法會超過 350k／500k — answered。4 fable-5-2 判官的 500k 是什麼 — answered（三個候選都是加總，使用者看的是哪一個沒法確認）。5 舊判官為何自己讀檔 — answered。6 兩個 300k reader — answered。7 general-purpose@opus 與 mockup 的來源 — answered（主對話為何選 general-purpose 的推理沒讀）。8 brain 的 context 來源與重做佔比 — answered（重做是代理指標）。9 station 顯示哪個數字 — answered（算式有，標籤文字沒找到）。10 先前判決與既有上限 — answered。11 agent 定義裡的界線 — answered。12 ask 的一次性流程 — answered。13 build 的切法與交接 — answered。14 profile 與 hook 能不能擋 — answered（已經有 `hooks/budget.js`）。cold read: 通過。
ask human:
  - q: 判官答完還留下疑問時，要不要讓流程自動再派第二位判官？判官是你打 /fankeel-ask 時，替你做一次判斷的那個 agent。
    option: 維持現在的做法，一題只判一次 (assumed)
      pro: 每一題的花費和現在一樣，一位判官加上幫它讀檔的助手大約 3 到 5 美元。
      con: 判決留下疑問時，你要自己再打一次 /fankeel-ask，才會有第二位判官。
    option: 改成自動再判，一題最多兩輪 → pick 多加一項：`skills/fankeel-ask/SKILL.md` 和 `scripts/judge.js` 加上兩輪的上限，第二輪的題目自動附上第一輪的結論
      pro: 判決留下疑問時，你不用再打指令，第二位判官會自己接著判。
      con: 每多一輪大約多花 3 到 5 美元，因為第二位判官要從頭讀起。
    reason: 檔案量得出每一輪花多少錢。檔案量不出你願不願意為了少打一次指令多付這筆錢。

## 白話

建議不拆更細，ask 也不改多輪，只修四個小地方。
你看到的 350k 和 500k 像計程車跳表上累計的金額，不是車上現在坐了幾個人。每個 agent 手上的對話量最高只到 305k，因為外掛在 300k 就催它交棒。
那位判官手上最多只有 118k。它花了大約 4 美元，其中七成花在它自己寫出來的字，不是讀檔。
錢主要花在兩件事：每個新 agent 都要把資料重新搬進來一次，還有讓貴的模型寫字。所以拆得越細，搬的次數越多，反而更貴。
最貴的一群是寫計畫的 opus agent，25 個花了 114 美元。它們一次只讀一小段，讀了幾十次到一百次，改成一次讀齊最省。
多輪 ask 每多一輪要多付 3 到 5 美元。它買到的是答案品質，不是省錢。

## Summary

路徑都在 `F:/ymlab/fankeel` 下。金額用 `lib/prices.js:45-56` 的價目表算，以 message.id 去重。資料是 mtime 最新的 50 個 session：1,874 個 subagent、19,651 次呼叫。

### 1. 350k／500k 是什麼數字

沒有任何 subagent 的單次 context 超過 350k，最高 305k。原因是 context 上限早就存在：`lib/context.js:48-49` 定了 `SOFT = 300000`、`HARD = 450000`，`hooks/budget.js:140-149` 在 300k 之後每次工具呼叫都提醒它把進度寫進交接檔，`:124-137` 在 450k 擋掉交接以外的所有工具。最大的幾個 agent 峰值擠在 295–305k，正是被這條規則收尾。

外掛有兩個地方顯示每個 agent 的 token，兩個都不是 context：

| 顯示處 | 算式 | 那位 fable-5-2 判官會顯示 |
|---|---|---|
| 終端機 pane（`hooks/pane-agents.ts:47`，印在 `hooks/pane-status.ts:306`，旁邊沒有單位） | 所有呼叫的 未快取輸入＋cache 寫入＋輸出，不含 cache 讀取 | 186k |
| station 的 agent 列（`lib/usage.js:625`，`tokensOf` 在 `:497`） | 所有呼叫的五欄全加，含 cache 讀取 | 585k（跑到第 6 次呼叫時 448k） |
| 同一列已經算好但不是主數字的 `peak`（`lib/usage.js:629`） | 單次呼叫的最大 context | 118k |

用各種算法數超過門檻的 agent：

| 算法 | 超過 350k | 超過 500k |
|---|---|---|
| 單次 context 峰值 | 0 | 0 |
| 最後一次的 context＋累計輸出 | 8（general-purpose 5、mockup 2、reader 1） | 0 |
| 輸入累計（每次呼叫都把同一段 context 再算一次） | 528 | 401 |

「超過 350k 還在跑」最可能是 pane 上 plan 寫手或 mockup 的累計數字：general-purpose@opus 平均每個 cache 寫入 257k 加輸出 88k。這一句是從組平均推的，沒有逐個 agent 算 pane 的算式。使用者實際看的是哪個畫面無法從檔案確認。

### 2. 判官為什麼到 500k

`2624ae72-…/subagents/agent-aa26cfdf9168ec458.jsonl`（fable-5-2）：7 次呼叫，context 11k → 19k → 53k → 91k → 111k → 114k → 118k，輸入累計 516,516，輸出 68,022。500k 上下有三個候選，全是加總：輸入累計 517k、station 列 585k、Claude Code 回報的判官本人 136,320（主檔第 1731 行）加 10 個 reader 的 355,374 共 492k。

它花 $3.98：輸出 $2.72（68%）、cache 寫入 $1.18（30%）、cache 讀取 $0.08（2%）。三個猜測逐一對：

- 判官自己讀檔：不是。整份讀的只有 brief（3,403 字），其餘 8 次都是帶行號範圍的抽查，Read 結果合計 16,581 字。
- reader 回傳太長：小部分。10 份回報共 54k 字，最長 22k 字，都超過 3,000 字上限。
- 輸出：是主因。7 個思考區塊在 transcript 裡是加密的，所以分不出思考和派工 prompt 各佔多少。

另有一筆純浪費：第 2 次呼叫派出的 10 個 agent 全被 auto 模式退回，因為 `hooks/title.js:51` 在審查之後改寫了呼叫內容。第 3 次呼叫重發一遍，花 10,181 個輸出 token（$0.41），加上約 36k 字的錯誤訊息寫進 context（約 $0.10）。合計約 $0.5，是這位判官的 13%。

舊的那位（`26b7d5f3-…/agent-a788d063456820650.jsonl`，fable-5-1，10-19）：17 次呼叫、峰值 154k、輸入累計 1,456k、輸出 18k。「不整份讀檔」的規則當時已上線 19 小時（commit 11a986198，10-18 23:37），它沒違反字面，但 3 個 reader 以背景方式回報，它就自己用 13 次 Bash、12 次 Grep 重做了量測。36 分鐘後的 commit 91b4dbf40 把 reader 改成前景。之後的判官都只整份讀 brief，呼叫 3–8 次（11-03 有一位 13 次、累計 736k）。

那位 reader 的判官表最後一列（fc7d1cbc，3 次呼叫、24 個 Agent）是本次判決自己跑到一半的樣子，24 是 12 個被退加 12 個重發，不該當成最佳案例。

### 3. 錢花在哪

| 類型＠模型 | 個數 | 呼叫 中位／最多 | 峰值 中位／最高 | 金額 | 佔比 | 讀／寫／輸出 % |
|---|---|---|---|---|---|---|
| general-purpose@opus | 25 | 46／100 | 229k／305k | $114.40 | 20.9% | 33／28／38 |
| brain@sonnet | 291 | 15／116 | 55k／214k | $103.67 | 18.9% | 25／53／21 |
| reviewer@sonnet | 497 | 5／35 | 28k／171k | $56.82 | 10.4% | 16／60／24 |
| mockup@opus | 17 | 49／127 | 139k／295k | $52.58 | 9.6% | 35／32／33 |
| implementer@sonnet | 333 | 8／53 | 23k／131k | $45.80 | 8.3% | 19／44／37 |
| implementer@opus | 83 | 15／112 | 32k／198k | $43.55 | 7.9% | 26／37／37 |
| judge@fable-5-1 | 18 | 6／17 | 67k／154k | $41.61 | 7.6% | 3／40／57 |
| reader（三組合計） | 218 | 5／100 | 22k／302k | $32.54 | 5.9% | — |
| 全部 subagent | 1,874 | 7／127 | 28k／305k | $548.63 | 100% | 24／43／33 |

主對話另計 $554.48，組成是 cache 讀取 58%、1 小時 cache 寫入 29%、輸出 13%。subagent 和主對話各佔一半。

三塊成本的大小：

- 新內容寫進 context（cache 寫入）43%。每個 agent 都要付自己的啟動（第一次呼叫中位 11k，reader 9k、brain 17k、general-purpose 41k）和它讀的檔。
- 輸出 33%。判官是 57–68%。
- 長 context 的 cache 讀取 24%。只有 general-purpose@opus 和 mockup@opus 到三分之一。
- 重做：implementer、fixer、reviewer 三類的成本約 13.9% 花在同一個 task 的第二次以後派工（build 12%、plan 22%），折合約 $22，佔 subagent 的 4%。這是代理指標，fixer 全部算重做，而且它和上面三塊重疊，不是第四塊。
- cache 重寫：用「非首次呼叫、cache 讀取不到 context 一半」數到 433 次、$62.73（11.4%）。這是上限，因為 context 一次翻倍的大檔讀取也會被算進去（間隔中位只有 7–8 秒）。brain 在等了 5 分鐘以上之後的 120 次呼叫有 109 次是真的重寫，這部分的金額沒單獨加總。

依呼叫當下的 context 分桶：50k 以下 44.7%、50–100k 24.9%、100–150k 12.1%、150–200k 8.1%、200k 以上 10.2%。general-purpose@opus 有 85.6% 落在 100k 以上；brain 只有 11.3%，reviewer 2.5%，implementer@sonnet 1.3%。

### 4. 對兩個提案各一句

拆更細不會省：implementer、reviewer、brain 四組在 150k 以上的呼叫合計約 $5（0.9%），100k 以上也只有 $18（3.3%）；每多一個 agent 要先付 9–17k token 的啟動，每多一個 task 多一個 reviewer（平均 $0.11）。把 300k 的上限降到 150k 對 plan 寫手估計淨省 $0–10：cache 讀取最多少付約 $17，但 25 次左右的交接各要約 $0.5 的啟動與重讀。

多輪 ask 不會省，會加：每多一輪是一位新的判官（fable-5-1 平均 $2.31，那位 fable-5-2 是 $3.98）加 10 個左右的 reader（每個約 $0.09）。第二輪只能沿用第一輪記進 context.md 的事實，其餘重讀。現在唯一通往第二位判官的路是使用者答在選項之外（`skills/fankeel-ask/SKILL.md:114-124`），沒有任何輪數計數器。

### 5. 把名詞換成動詞

要降的動作不是「每次呼叫重讀整段 context」。cache 讀取只佔 24%，單價是輸入價的二十分之一。也不主要是「做錯再重做」，那大約 4%。要降的是兩個動作：「把同一批資料再搬進一個新的 context」和「讓貴的模型寫字」。只有在 opus 的單人長跑裡，要降的才是「一次只讀一小段」。

借來的做法：

- 醫院分診：資深醫師不量血壓。判官已經這樣做；plan 寫手還沒有，它用 opus 親自跑 60–100 次 sed。
- 資料庫的 group commit：多筆寫入合成一次落盤，固定開銷只付一次。對應到一個回覆裡發多個讀取，整段 context 只重送一次。
- 資料庫的 checkpoint：做 checkpoint 的代價要小於它省下的重播。交接檔就是 checkpoint，已經存在。cache 讀取 $0.2/M 時，一次交接要省下 25 次以上、每次少帶 100k 的呼叫才回本，所以 300k 不必下調。
- MapReduce 的 combiner：先在便宜的地方彙總再送出。對應到 reader 的回傳上限。

### 6. pick 的四處

**① plan 寫手改成有型別的 agent，規定批次讀檔。**
`skills/fankeel-plan/SKILL.md:70-79` 只寫「dispatches one fresh agent per group」，沒指名型別。主對話於是派 `general-purpose` 加 `model: opus`，`hooks/guard.js:305-307` 對 fankeel-brain 以外的型別一律放行。6 個最大的都是 50–89 次 Bash 的 sed／cat 加 1–3 次 Write，沒有改任何程式。同一個缺口也造成一個 300k 的 reader：主對話把「draft tasks」派給 fankeel-reader@opus，它讀了 435k 字，回傳 93,744 字。
要改的：新增一個 plan 寫手的 agent 定義，固定 opus；規定第一個回覆就把 brief 點名的檔一次讀齊，補讀也成批；plan skill 那一段指名它。進一步可以比照判官，讀檔交給 sonnet reader。
估計：這組的 cache 讀取是 $38，和呼叫次數成正比。呼叫次數降到三分之一約省 $25；讀檔改用 sonnet 再省約 $10。合計 $25–40，佔 subagent 的 5–7%。這是估算，沒有實測。

**② `hooks/title.js` 在 auto 模式不再改寫 Agent 呼叫。**
這個 hook 從 9-29 就在每次派工的 description 前面加模型與強度，並把 `fankeel:<name>` 換成 `<name>`（`hooks/title.js:4-11`）。auto 模式的退回訊息只出現在 11-10 之後的 3 個 session，共 14 個 transcript、82 行，所以是新的衝突。`:49` 在內容沒變時不送改寫，這就是重發會過的原因。本次判決的 12 個 reader 也被退了一次。修法由 design 定：auto 模式下不送 `updatedInput`，或把前綴改由 pane 自己算。hook 讀不讀得到權限模式還沒確認。

**③ 顯示改成 context 峰值和金額。**
pane 與 station 列都顯示沒有標籤的累計數字。峰值（`lib/usage.js:629`）和金額（`lib/detail.js:911`）都已經算好，只是沒放在主數字的位置。峰值可以直接和 300k／450k 的預算比。這一項不省錢，省的是誤判。

**④ 3,000 字回傳上限也擋 SubagentHandback。**
`hooks/agent-end.js:69-77` 只在 SubagentStop 看 `last_assistant_message`，而且只退一次。現在回報是放在 SubagentHandback 工具的輸入裡，那位回傳 93,744 字的 reader 就沒有結尾文字。我的推論是上限因此看不到回報內容。235 個 reader 的最終訊息中位 3,981 字、p90 7,234 字，過半超過上限。`hooks/budget.js:95` 已經攔 SubagentHandback（檢查子 agent 是否都回來了），長度檢查加在這裡，判官照舊豁免。數字維持 3,000（`lib/render.js:604`）。

不放進 pick、但值得接著做的兩件：

- reader 專用的軟上限 100k。依據是 235 個 reader 有 230 個峰值在 100k 以下，超過的 5 個都是整份分析（docs audit 三個、逐對比對兩個、draft tasks 一個）。金額小，兩個 300k 的 reader 估計合計約 $8。
- mockup@opus 花 $52.58（9.6%）。最大的三個各讀了 17–28 張整頁截圖，同一張反覆讀。每張截圖吃多少 token 沒量，先量再定規則。

profile：不加新鍵。`compact.at`、`dispatch.inflight`、`stage.agents`、`judge.model` 都不動。

### 7. 比較表

| 做法 | 省多少（以 subagent $549 為底） | 代價 | 風險 |
|---|---|---|---|
| 只修量測與規則漏洞 | 顯示 $0；title.js 每位判官至少 $0.5（13%），brain 與主對話每次派工少發一遍；回傳上限金額小 | 改 4 個檔 | 低 |
| 拆更細／降低 context 上限 | 可動的只有約 $5（0.9%）；降到 150k 對 plan 寫手估淨省 $0–10 | 每個新 agent 付啟動與重讀；每個新 task 多一個 reviewer | implementer 不 commit，半途交接只靠交接檔記未提交的修改 |
| 多輪 ask | 不省；每多一輪加 $3–5 | 輪數計數、自動觸發、第二份 brief | 判官從答一次變成可追問，輪數要有上限 |
| 組合（pick） | plan 寫手估 $25–40（5–7%），加第一列各項；mockup 的 $53 待量 | 一個新 agent 定義、plan skill 一段、4 個 hook／顯示檔 | 節省是估算；批次讀檔可能多讀用不到的檔 |

### 8. 各 agent 類型的累計成本

```chartroom
{"chartroom":1,"title":"50 個 session 的 subagent 花費，依 agent 類型","root":"main"}
{"view":"main","title":"50 個 session 的 subagent 花費，依 agent 類型","dir":"LR"}
{"node":"all","in":"main","label":"subagent 合計 $549（主對話另計 $554）"}
{"node":"gp","in":"main","label":"general-purpose@opus：25 個，$114，20.9%"}
{"node":"brain","in":"main","label":"brain@sonnet：291 個，$104，18.9%"}
{"node":"impl","in":"main","label":"implementer@sonnet＋opus：416 個，$89，16.3%"}
{"node":"rev","in":"main","label":"reviewer@sonnet：497 個，$57，10.4%"}
{"node":"mock","in":"main","label":"mockup@opus：17 個，$53，9.6%"}
{"node":"judge","in":"main","label":"judge@fable：20 個，$49，8.9%"}
{"node":"reader","in":"main","label":"reader：218 個，$33，5.9%"}
{"node":"rest","in":"main","label":"其餘（含 general-purpose@sonnet $16）：$51，9.2%"}
{"node":"gpwhy","in":"main","label":"每個讀 46–100 次小段，context 到 300k"}
{"node":"brainwhy","in":"main","label":"89% 是自己的 Read／Bash 結果"}
{"node":"mockwhy","in":"main","label":"同一張整頁截圖重讀 17–28 次"}
{"node":"judgewhy","in":"main","label":"輸出佔 57–68%"}
{"edge":"e1","in":"main","from":"all","to":"gp","arrow":"end"}
{"edge":"e2","in":"main","from":"all","to":"brain","arrow":"end"}
{"edge":"e3","in":"main","from":"all","to":"impl","arrow":"end"}
{"edge":"e4","in":"main","from":"all","to":"rev","arrow":"end"}
{"edge":"e5","in":"main","from":"all","to":"mock","arrow":"end"}
{"edge":"e6","in":"main","from":"all","to":"judge","arrow":"end"}
{"edge":"e7","in":"main","from":"all","to":"reader","arrow":"end"}
{"edge":"e8","in":"main","from":"all","to":"rest","arrow":"end"}
{"edge":"e9","in":"main","from":"gp","to":"gpwhy","arrow":"end"}
{"edge":"e10","in":"main","from":"brain","to":"brainwhy","arrow":"end"}
{"edge":"e11","in":"main","from":"mock","to":"mockwhy","arrow":"end"}
{"edge":"e12","in":"main","from":"judge","to":"judgewhy","arrow":"end"}
```

### 9. 抽查

- 價目表：`lib/prices.js:45-56` 與兩位 reader 報的數值相同。
- 判官那位：`136320` 在主檔第 1731 行，原文是 `<subagent_tokens>136320</subagent_tokens>`。我照 reader 寫的冒號形式第一次沒搜到。
- 規則歷史：兩個 commit 的時間與 reader 報的相同。
- 長 reader：派工描述在 `b9c824ac-…jsonl` 第 340 行。
- `hooks/guard.js:305-307`、`hooks/pane-agents.ts:47`、`lib/usage.js:497`、`lib/render.js:604`、`agents/fankeel-brain.md:108-112`、`skills/fankeel-ask/SKILL.md:15-36`、`skills/fankeel-plan/SKILL.md:178-186`、`lib/context.js:48-49`、`hooks/budget.js:124-149` 都與 reader 說的相符。
- brain 那位沒留 path:line。對帳：它用通用權重算出 brain 的讀／寫／輸出是 41／42／17，換成 sonnet-5-5 的實際讀取價後是 26／53／21，彙總那位報 25／53／21。
- general-purpose@opus：一位 reader 報輸入累計 198.0M，彙總那位的三欄相加也是 198.0M；我用彙總的 token 數重算金額得 $114.4。
- 四個點名 agent 的呼叫數、峰值、累計、輸出，彙總那位與另外三位各自算的完全一致，也與控制者的掃描一致。

所有讀 transcript 的 reader 都沒留下腳本，因為 guard hook 擋了 reader 寫檔，它們改用行內的 node 指令。數字無法從檔案重跑，靠的是上面的交叉對帳。

我另外自己查了三處：`hooks/title.js:1-56`、`hooks/agent-end.js:64-77`、退回訊息在 transcript 裡的分布。並把五條事實記進 `F:/ymlab/fankeel/.fankeel/build/task-20261111T020658/context.md`。

### 10. 沒查到的

- 使用者看到 350k／500k 的是哪個畫面。
- pane 的算式沒有對全部 agent 逐個算。
- 真正因為等超過 5 分鐘而重寫 cache 的金額。
- mockup 每張截圖的 token 數。
- 判官把思考強度從最高降一級能省多少輸出，沒有資料。
- 主對話當初為什麼選 general-purpose 加 opus 的推理文字。
- plan 寫手與 title.js 兩項的節省都是估算，沒有實測。

## 人類的回答

answered: 2026-11-11T02:38:19.792Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 判官答完還留下疑問時，要不要讓流程自動再派第二位判官？判官是你打 /fankeel-ask 時，替你做一次判斷的那個 agent。 | 維持現在的做法，一題只判一次 | 維持現在的做法，一題只判一次 | 照 pick: |
decision: 照 pick:

