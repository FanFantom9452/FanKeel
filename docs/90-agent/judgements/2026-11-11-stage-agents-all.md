---
judged: 2026-11-11T05:36:26.473Z
model: fable 5.2
agent: fankeel-judge
task: "分析近期 session 額度消耗為何偏快"
session: 0096562b-a528-4cc2-a590-83c89170d4fa
stage: survey
human: yes
---

# 81 — stage.agents 要不要把其餘各站也交給站 agent

## Question

# 81 — stage.agents 要不要把其餘各站也交給站 agent

record: docs/90-agent/judgements/2026-11-11-recent-quota-burn.md（前一題：額度變快約 12%，主因判官 fable）

## Question

`F:/ymlab/fankeel/.fankeel/profile.json` 的 `stage.agents` 現在是 `survey,build,verify`。design、plan、audit、land 在主對話（Opus 5.5、1h cache、前綴 130–220K）裡做。要不要把它們也交給 `fankeel:fankeel-brain` 站 agent？

使用者的看法（原話）：「我是覺得應該派出去，用完就丟，減少堆疊最重要；除非今天一次開 20 個 30 個 AGENT 以上，才會因為初始化太多，成本計算上比較貴吧?」——請直接檢驗這個假設：站 agent 的固定開場成本（system prompt、skill、brief、交接檔、relay 重派）到底多少，在什麼條件下會讓「派出去」比「主對話做」貴；主對話少堆疊的好處是否會延續到後面各站（後面每一回合少讀的前綴）。

## Options

- A. 全部七站交給站 agent（`survey,design,plan,build,verify,audit,land`）。
- B. 加 plan、audit、land；design 留主對話（design 與使用者來回最多，每次回話要 relay 重派一個新站 agent）。
- C. 只加 land、audit。
- D. 維持現狀。
- E. 其他（例如依任務類別或 route 長度決定；或站 agent 的設計要先改什麼才划算）。

## Background

controller 已量到的數字（reader 以 `F:/ymlab/fankeel-dist/lib/prices.js` 的 `costOf`，對 `F:/ymlab/fankeel/.fankeel/sessions/*.json` 的 `spend[stage]`（own = 主對話，subagents = 子代理）與 session 的 `profile['stage.agents']` 快照分組；美元＝今日 API 價）：

10-18 起（現況，agent = 站 agent，inline = 主對話）：

```
stage  mode   n   medTot meanTot medOwn medSub ownReq prefixK
survey agent  117 2.74   5.18    1.43   0.78   27     99
design inline 61  1.89   6.65    1.11   0.81   19     152
plan   inline 71  3.54   6.64    2.08   0.84   26     176
build  agent  98  6.74   9.65    3.27   3.23   49     203
verify agent  94  1.63   3.44    0.84   0.82   13     204
audit  inline 12  1.87   2.90    1.61   0.60   26     199
land   inline 96  2.52   3.03    2.50   0.00   37     191
```

10-01..10-08（當時七站全交站 agent）：

```
survey agent 44 1.10 2.39 0.92 0.18 11 76
design agent 22 1.26 2.06 0.48 0.73 12 114
plan   agent 28 3.49 4.94 0.62 2.74 16 128
build  agent 38 3.58 7.79 1.92 1.64 37 163
verify agent 30 2.88 4.70 1.64 1.02 26 201
audit  agent 13 0.55 1.53 0.44 0.12 6  221
land   agent 30 1.62 2.02 1.40 0.32 16 241
```

09-20 起全部：build inline 37 筆 med 2.94 vs agent 191 筆 med 6.61（反例）；verify inline 1.94 vs agent 2.35。

controller 粗估：照 10-18 起的站數，四站全交每天省 $6（中位數）到 $21（平均），約每天 $151 的 4–14%。混淆：時期、任務組合、模型版本不同；audit 筆數少；own 的 prefixK 在 agent 站沒有明顯下降（land agent 241K），可能因為主對話前面已經堆高。

歷史：
- 2026-10-01 commit 7cd30ef1e 設成全部七站；2026-10-09 commit cec3c0ee2「hand only survey to a stage agent until build and verify are measured」（10-09 design gate 的決定）；2026-10-18 commit 2c143deba 依判決 `docs/90-agent/judgements/2026-10-18-main-session-cost.md` 加回 build、verify。
- 相關判決：`2026-10-18-main-session-cost.md`、`2026-11-08-agent-fanout-worth.md`、`2026-11-11-agent-token-cost.md`、`2026-11-11-recent-quota-burn.md`（都在 `F:/ymlab/fankeel/docs/90-agent/judgements/`）；`.fankeel/build/ask/2-controller-vs-brain-brief.md`、`2-stage-context-carry-brief.md`、`1-stage-agent-pause-brief.md` 是更早的題目（看有無判決檔）。
- 站 agent 定義：`F:/ymlab/fankeel-dist/agents/fankeel-brain.md`；各站 skill：`F:/ymlab/fankeel-dist/skills/fankeel-*/SKILL.md`；relay／await：`F:/ymlab/fankeel-dist/scripts/await.js`；hook 注入：`F:/ymlab/fankeel-dist/hooks/`。
- 子代理 transcript：`C:/Users/user/.claude/projects/F--ymlab-fankeel/<session>/subagents/agent-*.jsonl`（可量站 agent 第一個 request 的 cacheWrite＝開場成本）。

## What counts as an answer

- 量出站 agent 的開場成本（第一個 request 的 token／美元，含 relay 重派），與主對話每回合前綴成本比，給出損益平衡點（例如「一站主對話少於 N 回合時，自己做比較便宜」）。
- 檢驗使用者「只有一次開 20–30 個以上 agent 才會比較貴」的說法：對或錯，用數字說。
- 主對話少堆疊對「後續各站」的延續效果有沒有證據（同一 task 後面各站的 prefix）。
- 一個 pick（A–E），附每天預估省多少，以及一週後用什麼數字驗收。

## Answer shape

固定七欄，`pick:` 為 A–E 其一，`ask human:` 最後；`## 白話`（≤600 字，繁體中文）；`## Summary`（含數字表）。

## Answer

pick: E（其他）— 只加 plan、audit 兩站，`stage.agents` 設成 `survey,plan,build,verify,audit`；land 留主對話，design 預設留主對話（見 ask human）。預估每天省 $1–3（約 1–2%），當一週試行並驗收。
why: ① 開場成本確實小：站 agent 第一個 request 中位 16.5K token、$0.017（暖）到 $0.043（冷），整個 brain 中位 $0.23；主對話一個 request $0.057。連開 30 個的開場也只有 $0.5–1.3，所以「20–30 個才貴」不是真正的門檻。
② 貴在主對話沒有閒下來：10-01..08 交出去的站，主對話仍跑 6–16 回合。損益平衡＝殘留回合＋brain 折合 4–11 回合：design 約 20–23、plan 23–27、audit 10–12、land 19–22 回合以下時自己做較便宜；現況中位 19、26、22、37。
③ 少堆疊的延續有但短：交出去每站少疊 design 36K、plan 13–25K、audit 12–27K、land 0；build 開頭低 36–53K，到 verify、land 已看不出差別。主對話多疊 10K 折一個任務 $0.10–0.30。
④ plan 直接成本三期持平（$3.49／3.51／3.54）、audit 較便宜（$0.55 對 $1.77），兩站都只有一個 gate；land 是最後一站，後面沒有回合可省，相鄰時期交出去反而貴（$1.62 對 $1.31）。
⑤ 沒有同期對照（10-18 起 0 個 session 交這四站；一直是站 agent 的 survey 也漲 2.5 倍），所以只能試行。七個抽查都相符；reader 把 `lib/stages.js` 的 opus 句標在 :769，實際在 :773。
would flip if: 一週後 plan 站中位總花費高於 $3.9，或主對話在 plan 站的增量沒降到 25K 以下 → 退回維持現狀。
量到今天的 land 交出去後主對話殘留回合 ≤16（10-01..08 的水準）→ 再加 land。
unread: brief 點名的路徑都派出去了。三處沒讀到：10-01..08 的 transcript 已不存在（0/51）；`hooks/` 裡 stop.js、carry.js 的注入文字；SubagentStart brief 的單獨大小（已含在 16.5K 內）。
delegated: `C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/agent-*.jsonl` 與 `fankeel-dist/lib/prices.js`（opus）；主 transcript `…/F--ymlab-fankeel/*.jsonl`、`.fankeel/sessions/*.json`、`fankeel-dist/lib/registry.js`（opus）；`.fankeel/sessions/*.json` 重算表（sonnet）；`.fankeel/profile.json`、`lib/prices.js`、`agents/fankeel-brain.md`、`scripts/await.js`、`hooks/`、`scripts/context.js`、`docs/90-agent/reference/subagents.md`（sonnet）；七個 `skills/fankeel-*/SKILL.md`、`lib/stages.js`、`skills/fankeel/SKILL.md`（sonnet）；四份判決 10-18 main-session-cost、11-08 agent-fanout-worth、11-11 agent-token-cost、11-11 recent-quota-burn（sonnet）；commit 7cd30ef1e／cec3c0ee2／2c143deba、`docs/03-decisions/2026-10-09-workflow-review.md`、`docs/90-agent/reports/2026-10-09-workflow-review.md`、三份舊 brief 與其判決 11-06 controller-vs-brain、10-21 stage-context-carry、10-22 stage-agent-pause、10-21 plan-stage-duration（sonnet）；`ask human:` 冷讀（sonnet）。
checklist: 1 profile 現值 — answered（`survey,build,verify`；reader=sonnet；compact.at 350000）。
2 價目 — answered（opus-5-5 讀 $0.2/M、5m 寫 $5、1h 寫 $8、輸出 $20；sonnet-5-5 各為一半）。
3 brain 開場與交回方式 — answered（sonnet、14.9KB、不能問使用者、gate 寫進交接檔）。
4 await 與 relay — answered（await 是背景監看，不花模型錢；回話是 SendMessage 給同一個 brain，不是每次新開）。
5 hooks 注入 — partly（每次使用者訊息注入上限 2,640 字；stop.js、carry.js 沒讀）。
6 各站 skill 與 gate — answered（plan、audit 各一個 gate；design 有多個不限次數的來回；land 有七種提問）。
7 站 agent 開場成本 — answered for survey／build／verify（546 個，sonnet）；plan、audit、land 樣本 0、design 1，opus brain 是用價目換算。
8 主對話每回合成本、各站增量、延續 — answered（10-01..08 只有紀錄讀數，沒有 transcript）。
9 重算 controller 的表 — answered（各格相符或差 ≤0.13；每天 $151 沒重現，session 紀錄算出 $124）。
10 四份判決 — answered（都沒量過站 agent 開場、relay、損益平衡）。
11 三份舊 brief — answered（三份都有判決；10-21 那份寫「stage.agents 先不動」）。
12 三個 commit 與 10-09 縮回原因 — answered（原因是「只量過 survey、結果打平，build／verify 沒量」，不是使用者抱怨）。
cold read: 重寫一次（選項範圍、花費前後矛盾兩處改過）。
ask human:
  - q: plan 和 audit 兩站不管怎樣都會交給「站 agent」（另開一個乾淨的助手做完整站，做完就關掉）。只剩設計站要你決定：也交出去嗎？交出去後它不能直接問你。它的問題會集中成一批，一次最多四題，由主對話轉問。你每答一次，要等它讀完答案再回來；要等多久沒有量過。
    option: 設計站也交出去，問題一批一批問 → 交出去的變成 design、plan、audit 三站，land 仍留在主對話
      pro: 每個任務大約省 0.35 到 1.2 美元，因為主對話進到實作時少背約 3.6 萬個 token（模型讀寫文字的計量單位）。
      con: 設計時你每回一次話要多等一輪轉交，而且不能一題接一題追問。
    option: 設計站留在主對話，照現在一題一題問 (assumed)
      pro: 設計時你回話馬上有回應，可以隨時補一句或改方向。
      con: 你放棄每個任務 0.35 到 1.2 美元的節省，主對話會多背約 3.6 萬個 token 進到實作。
    reason: 錢的差別很小，一個任務不到 1.2 美元。真正的差別是設計時你要隨問隨答，還是願意一批一批答、每次多等一輪。這是你的使用習慣，檔案和紀錄裡量不到。

## 白話

建議先把 plan 和 audit 兩站交給站 agent（另開一個乾淨的助手做完整站）。land 留在主對話。design 看你要不要一批一批答題。這樣每天大約省 1 到 3 美元，約 1–2%。
你說「開一個助手很便宜」是對的。開一個站 agent 只要 2 到 4 美分，連開 30 個也才 1 美元上下。所以貴不貴跟一次開幾個無關。
這像請外包：外包本人不貴，貴在你還得一直交代和收件。交出去的站，主對話仍要跑 6 到 16 回合，每回合約 6 美分。所以 audit 本來不到 10 回合、其他站不到 20 到 26 回合時，主對話自己做比較便宜。
少堆疊有用，但不大。交出去一站，主對話少背 1 到 4 萬 token，一個任務折 0.1 到 1.2 美元。這個好處到 build 開頭還在，到 verify 和 land 就看不出來。
land 是最後一站，後面沒有回合可省。它又要一直問你、提交和推送，十月初交出去時反而比較貴。
更大的一塊在 build。build 交出去後主對話仍跑約 49 回合；若能把這些轉交回合減半，每天可省約 6 美元。

## Summary

### 1. 使用者假設的檢驗

| 說法 | 結果 | 數字 |
|---|---|---|
| 派出去的開場成本小 | 對 | 站 agent 第一個 request 中位 16.5K token（寫 5.4K、讀 11.3K），暖 $0.017、冷 $0.043；前三個 request 合計 $0.087 |
| 一次開 20–30 個以上才會比較貴 | 錯，門檻不在個數 | 30 個 reader 的開場合計 $0.42，30 個 brain $0.5–1.3；會不會比較貴看的是該站在主對話本來要跑幾回合 |
| 減少堆疊最重要 | 部分對 | 主對話的錢 57% 是重讀前綴；但交出一站只少疊 13–36K（177K 的 7–20%），而且只延續到 build 開頭 |

brief 的一個前提要更正：使用者回話不是「每次重派一個新站 agent」。`F:/ymlab/fankeel-dist/lib/stages.js:780` 寫的是 SendMessage 給同一個 brain；只有收到 `relay-<id>.md`（:778）或 await 回報 lost／parked 才另開。實測 546 個 brain 裡有 142 個是重派，每個中位 $0.21。

### 2. 單位成本（`lib/prices.js:46-56`，已抽查）

| 模型 | 輸入 | 5m 寫 | 1h 寫 | 讀 | 輸出（$/M） |
|---|---|---|---|---|---|
| opus-5-5（主對話；design、plan 的 brain） | 4 | 5 | 8 | 0.2 | 20 |
| sonnet-5-5（其他 brain、reader） | 2 | 2.5 | 4 | 0.1 | 10 |
| fable-5-2（判官） | 8 | 10 | 16 | 0.2 | 40 |

主對話 10-18 起（65 個 session、14,361 個 request，全 opus）：一個 request 中位前綴 177K、$0.057（平均 $0.064）。錢的組成：讀 57%、1h 寫 30%、輸出 13%。快取失效重寫 67 次，占 6.1%，每次 $0.42。

### 3. 站 agent 實測（546 個 brain，10-14..11-07，幾乎全 sonnet）

| 站 | n | 第 1 個 request 前綴 | 第 1 個 $ | 前 3 個 $ | 每個 brain request 數 | 每個 brain $（中位／平均） | 每 request $ | 快取失效占比 |
|---|---|---|---|---|---|---|---|---|
| survey | 101 | 15.2K | 0.038 | 0.086 | 13 | 0.21／0.23 | 0.017 | 15% |
| build | 318 | 16.5K | 0.017 | 0.091 | 17 | 0.28／0.40 | 0.016 | 35% |
| verify | 126 | 16.7K | 0.016 | 0.072 | 12 | 0.18／0.22 | 0.017 | 20% |
| 全部 | 546 | 16.5K | 0.017 | 0.087 | 15 | 0.23／0.32 | 0.016 | 30% |

- 同一站的 brain 個數（中位／平均／最大）：survey 1／1.1／6，verify 2／2.14／8，build 不計分組與收尾 1／1.43／7。
- 其他 agent 的開場（10-18 起）：reviewer 14.3K／$0.017，implementer 10.1K／$0.023，reader 9.1K／$0.014，verifier 9.2K／$0.013，判官（fable）9.2K／$0.119。
- 缺口：plan、audit、land 的 brain 樣本是 0，design 只有 1。`lib/stages.js:773` 規定 design、plan 的 brain 用 opus，所以這兩站我用 sonnet 實測值乘 2 換算：第 1 個 request $0.03–0.09、整個 brain 約 $0.46–0.64。這是推算，不是量到的。

### 4. 損益平衡

交出去的直接成本＝主對話殘留回合 C × $0.057 ＋ brain 本身 B；自己做＝N × $0.057。站內再派的 reader、reviewer 兩種做法都一樣。所以 N 大於 C ＋ B÷0.057 時交出去才便宜。

| 站 | C（10-01..08 實測） | brain 折合回合 | 損益平衡 N | 現況 N（p25／中位／p75） | 判讀 |
|---|---|---|---|---|---|
| design（opus） | 12 | 8–11 | 20–23 | 9／19／34 | 一半以上的 design 交出去較貴 |
| plan（opus） | 15–16 | 8–11 | 23–27 | 17／26／36 | 約一半一半 |
| audit（sonnet） | 6 | 4–6 | 10–12 | 12／22／32 | 約四分之三交出去較便宜 |
| land（sonnet） | 15–16 | 4–6 | 19–22 | 29／37／54 | 紙上便宜，但 C 不可信（見第 7 節） |

### 5. 堆疊與延續

主對話在一站裡增加的前綴（K，中位，排除壓縮）：

| 站 | 交出去（10-01..08） | 自己做（10-09..17） | 自己做（10-18 起） | 交出去少疊 |
|---|---|---|---|---|
| design | 14 | 51 | 50 | 36 |
| plan | 19 | 44 | 32 | 13–25 |
| audit | 11 | 23 | 38 | 12–27 |
| land | 8 | 0 | 8 | 0 |

後續各站開頭的主對話前綴（減掉任務起點，K，中位）：

| 做法 | build 開頭 | verify 開頭 | land 開頭 |
|---|---|---|---|
| 七站全交（n=33） | 44 | 107 | 139 |
| 只交 survey（約 40） | 80 | 94 | 119 |
| 交 survey、build、verify（118） | 97 | 113 | 91 |

延續效果有證據，但只到 build 開頭（低 36–53K）；到 verify、land 已經反過來或持平。原因是 build 自己不論哪種做法都再疊 52–85K，10-18 起又有 350K 的壓縮。主對話多疊 10K：之後每個 request 多 $0.002；design 結束後還有約 162 個 request、plan 後 144 個、audit 起 54 個。只算到 build（49 個 request）是 $0.10，算到任務結束是 $0.30。

### 6. 各站直接成本對照（每站中位總花費 $）

| 站 | 交出去（10-01..08） | 自己做（10-09..17） | 自己做（10-18 起） |
|---|---|---|---|
| design | 1.26（n=22） | 1.22（n=16） | 1.89（n=61） |
| plan | 3.49（28） | 3.51（24） | 3.54（71） |
| audit | 0.55（13） | 1.77（7） | 1.74–1.87（12） |
| land | 1.62（30） | 1.31（33） | 2.52（96） |
| survey（一直交出去，當對照） | 1.10 | 1.22 | 2.74 |

survey 三期都是站 agent，花費卻漲 2.5 倍、主對話回合從 11 漲到 27。這表示 10-18 之後的漲幅大多與模式無關。controller 估的每天 $6 正是「10-01..08 對 10-18 起」的中位差（我重算是 $5.76），其中 $3.46 來自 land、$1.54 來自 design，剛好是漂移最大的兩站。$21 用的是平均，被離群值拉高。改用相鄰的 10-09..17 當基準，四站全交是每天 −$0.64。

### 7. 每天預估（直接差 ＋ 少堆疊折算；每天站數 design 2.44、plan 2.84、audit 0.48、land 3.84）

| 做法 | 每天省 |
|---|---|
| 加 plan、audit（本判決） | $1.1–2.9 |
| 再加 design | $1.8–7.3 |
| 加 plan、audit、land | −$0.1 到 $6.4 |
| 只加 land、audit | −$0.6 到 $4.2 |
| 四站全交 | $0.6–10.8 |

每天總花費：session 紀錄算出 $124（25 天 $3,103）；brief 的 $151 沒有重現，它來自前一題判決的口徑。

為什麼 land 不加：它是最後一站，少疊的 token 沒有後續回合可省；相鄰時期交出去反而貴 $0.31；它有七種要問使用者的地方，又要提交、合併、推送，而 brain 不能 git commit、不能 Edit。build 是前例：build 交出去後主對話仍跑 49 回合（依進出站紀錄算是 83），其中 commit、cat、ledger 等 Bash 25 個、await 12 個、純文字 19 個。land skill 也沒有寫站 agent 模式下誰推送、誰更新 plugin。

為什麼 design 留給使用者決定：它少疊最多，錢上不吃虧；但 design skill 的一題一題問、逐段確認、畫面稿微調，在 brain 裡只剩「一次最多四題的 gate」。這是使用感受，不是成本。

### 8. 一週後的驗收數字（來源：`.fankeel/sessions/*.json` 的 `spend[stage]` 與進出站讀數）

| 項目 | 現況 | 通過門檻 |
|---|---|---|
| plan 中位總花費 | $3.54 | ≤ $3.9（高於即退回） |
| plan 主對話花費中位 | $2.08 | ≤ $1.0 |
| plan 主對話回合中位 | 26 | ≤ 16 |
| 主對話在 plan 站的增量 | 32–44K | ≤ 25K（沒降即退回） |
| build 開頭前綴（減任務起點） | 97K | ≤ 80K |
| audit 中位總花費（一週只有 3–4 筆，看兩週） | $1.74–1.87 | ≤ $1.2 |
| audit 主對話回合中位 | 22 | ≤ 10 |
| 對照：survey 中位總花費／回合 | $2.74／27 | 變動超過 20% 時，上面各數按同比例調整再判 |
| 護欄：plan 站耗時中位 | 這次沒量 | 不高於改之前的 1.2 倍 |

### 9. 比 stage.agents 更大的一塊

build 的主對話花費中位 $3.27，每天 3.96 個 build，約 $13。brain 本身只有 $0.28。把 build 裡主對話的轉交回合（commit、cat 交接檔、await、純文字）減半，每天約省 $6.5，比四站全交的中間值還多。10-18 的判決自己也寫過：若主對話回合多數是 gate 與 relay，「把 build 外派」那一項就無效（`docs/90-agent/judgements/2026-10-18-main-session-cost.md:89`）。這是推算，沒有試過。

### 10. 歷史與舊判決

- 10-09 縮回只交 survey 的原因是「唯一的對照只量了 survey，結果打平；build、verify 沒量過」（`docs/03-decisions/2026-10-09-workflow-review.md:8,15,34`，已抽查），當時定的加回門檻是主對話峰值低 30% 以上、花費不超過 1.1 倍。那個 $60 的對照實驗沒有跑。
- 10-18 加回 build、verify 只有一句話的理由（減少主對話回合），沒有量開場成本、relay 或損益平衡，也沒有提 design、plan、audit、land。
- 10-21 的判決寫「stage.agents 先不動」，條件是 plan brain 40 分鐘內完成且零 relay 才加 plan；這個條件至今沒有量過，所以這次把 plan 當試行並附退回門檻。
- 10-22 的判決：brain 本身 76 次都沒有停住，停住的是主對話結束回合後沒有東西叫醒它。
- 10-01..08 的事故表（reader 轉述，未抽查）：SendMessage 遺失 2 次、commit 檔放錯目錄 4 次、gate 格式錯 3 次、把活著的 agent 判成 lost 約 11 次。

### 11. 抽查

| reader | 抽查位置 | 結果 |
|---|---|---|
| 站 agent 開場 | `C:/Users/user/.claude/projects/F--ymlab-fankeel/00e02e3b-0423-4b5a-b47f-5fd542011de7/subagents/agent-a9e0cbf8e004481f6.jsonl:17` | 相符：sonnet，5m 寫 16,564、讀 0、輸出 154 |
| 主對話增量 | `C:/Users/user/.claude/projects/F--ymlab-fankeel/00e02e3b-0423-4b5a-b47f-5fd542011de7.jsonl:673` 與 :500 | 相符：1h 寫 166,841＋讀 36,283＝$1.35；讀 175,115＋寫 1,614＝$0.051 |
| session 表 | `F:/ymlab/fankeel/.fankeel/sessions/0461c799-7295-4d36-91f0-66f97a2d97fa.json:383` | 相符：land 20 個 request，我重算主對話 $1.32、子代理 $0.29 |
| 機制 | `F:/ymlab/fankeel-dist/lib/prices.js:46-56` | 相符 |
| skill | `F:/ymlab/fankeel-dist/lib/stages.js:765-781` | 內容相符；opus 那句在 :773，reader 標成 :769 |
| 四份判決 | `F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-18-main-session-cost.md:87-89` | 相符 |
| 歷史 | `F:/ymlab/fankeel/docs/03-decisions/2026-10-09-workflow-review.md:8,15,34` | 相符 |

### 12. 沒量到的

- 沒有同期對照：10-01..08 的 43 個 session 全交七站，10-18 起 0 個 session 交這四站。模式與時期完全混在一起。
- 10-01..08 的 transcript 已不存在，那一期的增量取自 session 紀錄的進出站讀數。
- opus brain 的開場與每 request 成本是換算。
- relay 一輪要等多久沒有量。
- audit 在 10-01..08 的子代理花費只有 $0.12，當時的 audit 可能比現在輕；三期各只有 13、7、12 筆。
- 整個任務的總花費對照太弱（七站全交 n=13 中位 $15.02，現況 n=11 中位 $41.59，任務類別不同），沒有採用。

已寫入 `F:/ymlab/fankeel/.fankeel/build/task-20261111T044538/context.md` 四條事實（站 agent 開場成本、主對話每 request 成本、design／plan 用 opus 與回話走 SendMessage、沒有同期對照與每天 $124）。

## 人類的回答

answered: 2026-11-11T05:40:07.075Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| plan 和 audit 兩站不管怎樣都會交給「站 agent」（另開一個乾淨的助手做完整站，做完就關掉）。只剩設計站要你決定：也交出去嗎？交出去後它不能直接問你。它的問題會集中成一批，一次最多四題，由主對話轉問。你每答一次，要等它讀完答案再回來；要等多久沒有量過。 | 設計站留在主對話，照現在一題一題問 | 近期的不是有一個是前端重設計嗎 我不是提了好幾次修改設計嗎 用那個SESSION 來當作參考吧? 他就是主要設計 在 主 SESSION 然後 再派新的 MOCKUP AGENT 去修改這樣 不過我不知道繪製的人 只要再 MOCKUP AGENT 做指定就好嗎? 這樣 然後問題 當然可以一批一批問 再先和我確認 走下一次 ASK 判官 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-11T05:41:46.701Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 我知道省TOKEN 這個很矛盾 但是今天就是我需要大量重構前端的情況下 總比單個對話不斷堆疊好吧?
decision: 重問 — 寫第二份 brief

