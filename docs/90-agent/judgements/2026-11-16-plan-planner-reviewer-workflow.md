---
judged: 2026-11-16T20:24:48.444Z
model: fable 5.2
agent: fankeel-judge
task: "dispatch.workflow 補進 design 站第一張之後的 mockup 扇出"
session: 62039aea-061e-4930-9528-01fbe32b2f40
stage: build
human: no
---

# Brief: plan 站的 planner → reviewer 為甚麼不串成 Workflow pipeline（深度評估）

## Question

# Brief: plan 站的 planner → reviewer 為甚麼不串成 Workflow pipeline（深度評估）

## Question

使用者看著另一個正在跑的 session（`1f5af144-0c0f-4025-9cec-3eaa2275ed4f`，任務 task-20261116T163417「TODO 全表盤點」/ station React 重寫，現在在 plan 站；第一個 plan 站 agent 撞到預算上限，19:59 UTC 起了一個 relay 站 agent，現在還在跑）問：

> 剛剛就有 PLAN AGENT，那既然他寫完之後會需要另一個 REVIEWER，那為甚麼不用 WORKFLOW？

也就是：plan 站每組「planner 寫 → reviewer 審」本來就是一條固定的兩段，跟 build 的「implementer → reviewer」pipeline（`ledger.js workflow`）一樣，為甚麼 plan 站不把它串成 Workflow pipeline？深度評估：這次（本 session 稍早）給使用者的說法是「plan 的寫手要逐一回應每個結果，Workflow 跑完才回報，卡不進去；而且 planner 只回一行，省不到 context」——這個說法站不站得住？

## Options

- A. **維持現狀是對的**：plan 站的結構（跨組 lint 要等全部組寫完、relay 要即時補派、reviewer 要看 index 與其他組的承諾）讓 per-group pipeline 不成立或得不償失。
- B. **該改：每組一條 planner → reviewer pipeline**（像 build 的 `ledger.js workflow`），由 plan 站 agent 寫腳本、主對話開；跨組 lint 留在 pipeline 之後跑一次。
- C. **該改，但形狀不同**：例如兩段式——全部 planner 一支 Workflow（barrier）、lint、再全部 reviewer 一支 Workflow；或只把 reviewer 那一批改走 Workflow。
- D. 其他（說明）。

## Background

controller 在本 session 解析到的事實（請 reader 抽驗）：

- 那個 session 的 plan 站 agent transcript：`C:/Users/user/.claude/projects/F--ymlab-fankeel/1f5af144-0c0f-4025-9cec-3eaa2275ed4f/subagents/agent-aaffbb835d646415e.jsonl`（18:49–19:58 UTC）；relay 站 agent：同目錄 `agent-a146703b096b2f0b3.jsonl`（19:59 起，`plan stage agent (relay)`，opus effort high）。任務目錄 `F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/`：`plan-failed.md`（mode: timeout）、`relay-aaffbb835d646415e.md`、`plan.md.await`。
- 第一個 plan 站 agent 的派工時間線（去重後）：
  - 18:51 2 個 reader
  - 18:58 `ledger.js --plan …index… lint`
  - 18:59:05–19:01:53 一次回應 24 個 planner（每個間隔約 6–9 秒）
  - 19:26:43 lint（從最後一個 planner 派出到這次 lint 約 25 分鐘——等最慢的那個）
  - 19:29:23–19:31:22 一次回應 18 個 planner（Revise / Write / Rewrite，含新組 H1、J2、Y）
  - 19:54:43–19:55:00 4 個 planner（Revise S1、S2、S3、Y）
  - 19:57:56 lint；19:58 結束（撞預算 → relay）
  - **整段沒有派過任何 `fankeel:fankeel-reviewer`**：修訂輪是被 `ledger.js lint` 的結果驅動，不是 reviewer。reviewer 那一步（`skills/fankeel-plan/SKILL.md` "Then one reviewer per group plan, in one response"）在第一個站 agent 裡還沒到。
- 主對話等 plan 站 agent 等到 30 分鐘逾時一次（`plan-failed.md`）。
- 規則：`skills/fankeel-plan/SKILL.md:91-108`（每組一個 planner、一次回應派出、回一行；"A group's lint lists the other groups' promises"；budget cap → `relay-<id>.md` → fresh writer；"Then one reviewer per group plan, in one response, the index path added to its brief"）。
- `lib/render.js:685` `FANOUT_STAGES = ['survey','verify','audit']`，plan 站 agent 的 brief 寫 "You cannot run Workflow. Dispatch … with the Agent tool"（`:748-751`）。plan 站 agent 本身沒有 Workflow 工具（`agents/fankeel-brain.md`），只能經 `fanout.js write` → `workflow:` 行 → 主對話開（`scripts/await.js:175-179`）。`lib/workflow-fanout.js` 只產扁平分批，沒有 pipeline；build 的 pipeline 在 `ledger.js workflow` / `lib/plantasks.js`（約 `:548-560`）。
- 11-16 的取捨：`F:/ymlab/fankeel/docs/90-agent/records/task-20261116T045731/survey-2.md:17`「不適合的是 build 的實作加每個 task 的 commit、plan 的寫手接審查，因為派出的人要逐一回應每個結果」。spec `docs/99-archive/2026-11-16-dispatch-workflow-design.md:10,:35`。決定頁 `docs/03-decisions/2026-11-16-dispatch-workflow.md`。
- 但 build 已經有 implementer → reviewer 的 Workflow pipeline（`docs/01-guide/design.md:192-206` 的表：「腳本裡每任務一條 pipeline：實作→審查，不等別人」；為甚麼要有 Workflow：10 月 9 日 plan 階段站 agent 逐份讀回傳，context 漲到 439,419）。
- 本 session 稍早另一份判決（未歸檔，brief 在 `.fankeel/build/ask/1-other-session-no-workflow-brief.md`）判 plan 排除「照設計」；本題是使用者對那個理由的質疑。
- 另：本 session 正在 build 一個任務，把 design 第一張之後的 mockup 扇出納入 `dispatch.workflow`（`.fankeel/build/task-20261116T194526/design.md`）；若本題的 pick 是 B 或 C，那是另一個任務，不併進現在這個。
- why.js 對「plan 的寫手 / ledger.js workflow / fankeel-planner」只回 `survey-2.md:17`；聊天裡的決定沒掃。

## Open-ended: how to think about it

先把名詞換成動詞：不是「planner」「reviewer」，而是「寫一組計畫」「對照共用介面查別組的承諾」「審一組計畫」「補派撞上限的寫手」「彙總 lint 再發修訂」——看哪些動詞只依賴自己這一組、哪些依賴所有組都寫完。再借一到兩個別的領域的做法當候選並說出借了甚麼，例如：CI 的 per-job pipeline 與最後一個 fan-in job；MapReduce 的 map → shuffle barrier → reduce；出版社的分章編輯與統稿。借的是做法，不是角色扮演。最後仍收斂到單一 `pick:`。

## Paths to read

- 那個 session 的兩個 plan 站 agent transcript（上面兩個 jsonl）——數清楚每輪 planner 回了甚麼（一行？多長？）、lint 印了甚麼、修訂是因 lint 還是因別的；relay 站 agent 目前在做甚麼、會不會派 reviewer
- `F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/relay-aaffbb835d646415e.md`、`plan-failed.md`
- `F:/ymlab/fankeel-dist/skills/fankeel-plan/SKILL.md`（全文，特別是 80-110 與 review 的部分）、`agents/fankeel-planner.md`、`agents/fankeel-reviewer.md` 的 plan review 部分
- `F:/ymlab/fankeel-dist/scripts/ledger.js` 的 `workflow` 子命令與 `lint`、`lib/plantasks.js`（pipeline 產生器）、`lib/workflow-fanout.js`、`scripts/fanout.js`、`scripts/await.js`
- `F:/ymlab/fankeel/docs/90-agent/records/task-20261116T045731/survey-2.md`、`docs/99-archive/2026-11-16-dispatch-workflow-design.md`、`docs/03-decisions/2026-11-16-dispatch-workflow.md`、`docs/01-guide/design.md:180-215`
- `F:/ymlab/fankeel/docs/90-agent/reference/subagents.md`（Workflow 的開法與花費）

## What counts as an answer

一個 pick（A/B/C/D），附決定它的 path:line 與實測數字（那個 session 每輪等了多久、planner 回傳多長、lint 驅動了幾次修訂、context 漲多少）。說清楚「逐一回應」這個理由在 plan 站具體指哪一步、是否成立；若 B/C，畫出 pipeline 的形狀（哪些步驟在 Workflow 內、barrier 在哪、relay 怎麼辦、誰開腳本），並估計比現在省甚麼（時間、context、主對話逾時）、多甚麼風險。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文），再 `## Summary`。

## Answer

pick: 維持不串：plan 站不把「寫一組→審一組」串成每組一條 Workflow pipeline（brief 的第一個選項）。但先前給的兩個理由都不成立；真正的理由是「寫」與「審」之間夾著一個要看全部組的統稿步驟。
why: 1.「逐一回應」照字面不成立：三份 transcript 都沒有在整批回來前動手，回報是整批一起送達（19:25:53、19:52:06、19:57:46），Agent 批次本來就是跑完才回報。
2.「planner 只回一行」不成立：43 份回報每份 2,059–4,884 字、我重算合計 136,116 字（reader 報 161,098，對不上；它引的 T:287 是請求紀錄、T:212 是指令不是輸出），brain 從 139,494 漲到 306,194 token，撞 30 萬上限才交棒。
3. 真正擋住串接的是中間那步：第一輪寫完 index lint 50 條、48 條跨組，之後又派 13＋4 個 planner 改稿或補組，index 在 20:01:47 再改一次才 `lint: clean`；審查接在初稿後，就是審一份馬上要改的稿、對一張還在變的 index。
4. 審完也不是直接修：brain 逐條打開引用行，27 份審查留 21 條、丟其餘；跨組的要先改 index（只有 brain 能寫）再派修訂（relay-aaffbb835d646415e.md:25）。
5. 省得到的很少：審查整段 6 分鐘，約佔全站 91 分鐘的 7%，回傳合計 21,909 字；代價是審查從 27 次增到約 41 次，否則約 14 次改稿沒人審（後兩個數是我從派工數推的）。
would flip if: 多量幾次分組計畫，第一輪寫完 index lint 通常就乾淨（這次 50 條）→ 初稿審查不會白做，改選「每組一條 planner → reviewer pipeline」。
planner 回傳壓成一行後 brain 仍撞 30 萬上限，或決定用 Workflow 根治主對話 30 分鐘假逾時 → 改選「兩段式平鋪扇出」，並接受每次開腳本都要使用者確認。
unread: `.fankeel/build/ask/1-other-session-no-workflow-brief.md`（只在 Background 提到；扇出指令被迫縮短時拿掉）。`scripts/await.js` 只開 :168-183 與 :195，「甚麼算有動靜」沒讀。`lib/render.js` 只看 :685、:749、:751。`docs/99-archive/2026-11-16-dispatch-workflow-design.md:10` reader 沒引。`agents/fankeel-reviewer.md` :40-280 reader 沒讀。Workflow 平台的 `pipeline` 語意、腳本內並行上限與時限：repo 裡查不到。
delegated: agent-aaffbb835d646415e.jsonl（opus）；agent-a146703b096b2f0b3.jsonl、relay-aaffbb835d646415e.md、任務目錄清單含 plan.md.await（opus）；plan-failed.md、主對話 1f5af144-….jsonl 18:49Z 之後、2026-11-17-station-react-index.md（sonnet）；skills/fankeel-plan/SKILL.md、agents/fankeel-planner.md、agents/fankeel-reviewer.md 部分、agents/fankeel-brain.md 部分（sonnet）；scripts/ledger.js、lib/plantasks.js、lib/planindex.js:100-166、lib/workflow-fanout.js、scripts/fanout.js（sonnet）；survey-2.md、2026-11-16-dispatch-workflow-design.md、2026-11-16-dispatch-workflow.md、2026-10-16-build-workflow-script.md、design.md:180-215、git log（sonnet）；subagents.md、skills/fankeel-build/SKILL.md（sonnet）；c4ec5cd5-…/subagents/agent-a28fb520171d664bd.jsonl（sonnet）
checklist: 1 第一個 plan 站 agent 的回傳長度、lint、修訂起因、context、等待 — answered（兩個引用行對不上，數字我重算）
2 relay agent 做了甚麼、有沒有派 reviewer、怎麼處理審查結果 — answered（reader 讀到 20:14；我補查到 20:20:30 結束、plan.md 已寫出）
3 relay 檔、plan-failed.md、主對話等待 — answered（await 把甚麼算成有動靜：not answered）
4 plan skill 的步驟順序、哪步只靠一組、誰修審查結果 — answered
5 build pipeline 的形狀、lint 哪些檢查跨組 — answered（平台 `pipeline` 語意：not answered）
6 fanout 只有平鋪批次？來回怎麼走？ — answered（併進第 5 個 reader；await.js:175-179、render.js:685 我自己抽看）；逾時值與來回次數上限：not answered
7 11-16「逐一回應」指哪一步、跟 build pipeline 矛盾嗎 — answered（沒有指名任何步驟；不矛盾，是另一條路）
8 Workflow 的限制與花費、build 怎麼處理審查退件 — partly（花費沒有對照量測；腳本內上限查不到）
9 過去 plan 站怎麼處理各組審查 — answered（11-15 一例）
cold read: 不適用，`ask human:` 沒有題目，沒有可冷讀的區塊
ask human: nothing

## 白話

建議維持現狀，不把「寫一組、審一組」串成一條龍；但先前跟你說的兩個理由是錯的，真正的理由不一樣。
好比出一本 27 章的書：各章寫完，總編要先統一全書的名詞表、叫作者改稿，改定了才送校對。校對若緊接在初稿後面，校的是馬上要改的稿。
這次實測：第一輪寫完，跨章對不上的地方有 48 處，之後又派了 17 次改稿或補章；校對整段只花 6 分鐘，約佔全程 91 分鐘的 7%，串起來幾乎省不到，還得多校五成。
先前說錯的兩點：寫手不是一個一個回應，是整批一起回來；寫手也不是只回一行，每份兩千到五千字，43 份把主持的代理塞到上限才換手。
真正該修的是三件小事，都不必靠 Workflow：寫手的筆記寫進檔案、只回一行；一次最多派 20 個（這次有 6 個被擋）；等待時別把「還在寫」當成逾時（這次誤報兩次）。

## Summary

### 一、把名詞換成動詞後，每一步靠誰

| 動詞 | 只靠自己這組？ | 依據 |
|---|---|---|
| 寫一組計畫 | 是 | F:/ymlab/fankeel-dist/skills/fankeel-plan/SKILL.md:94-97 |
| 對照共用介面查別組的承諾（index lint） | 否，要全部組寫完；別組改稿，本組結果會變 | SKILL.md:85-89；reader 引 lib/planindex.js:150-166（我沒開） |
| 彙總 lint 與寫手筆記、改 index、發修訂 | 否，只有 brain 能寫 index | relay-aaffbb835d646415e.md:25 |
| 審一組計畫 | 只讀自己的計畫，但要對著 index | SKILL.md:103-104 |
| 篩審查結果、發修訂 | 否，brain 逐條查證；跨組的要先改 index | relay 檔 :25 |

所以這條線是「寫 → 統稿 → 審 → 篩 → 修」，不是「寫 → 審」。寫與審之間、審與修之間，各有一步只有站在中間的 brain 能做。

### 二、那個 session 的實測時間線（UTC，2026-11-16）

- 18:49:00 主對話派出 plan 站 brain；20:20:30 relay brain 最後一筆、`plan.md` 寫出。全站約 91 分鐘。
- 我自己數的派工：第一個 brain 是 reader 2、planner 24（18:59–19:01）、18（19:29–19:31）、4（19:54–19:55），沒有 reviewer。relay brain 是 reviewer 20（20:03–20:04）、8（20:07），planner 13（20:10）、1（20:13）。
- 第一批 24 個裡 5 個（S1–S5）被平台擋下，我開了那一筆：`Concurrent subagent limit reached. You can run 20 subagents at once.`（transcript 第 165 筆）。reviewer 第一批的第 20 個（W）也被擋。共 6 個。
- 等待：第一批牆上時間 26.8 分鐘，planner 單個 462／876／1,439 秒；中位數完成到最後一個完成差 9.4 分鐘。第二批 22.7 分鐘，第三批 3 分鐘。
- lint：18:58 `lint: clean`（組還沒寫）；19:26:43 有 50 條，48 條跨組；19:57:56 有 7 條，全跨組；relay 改 index 後 20:01:55 `lint: clean`；審查修訂後 20:13:48 又 1 條。
- 修訂起因：reader 判斷主要是 planner 回報裡的筆記，其次才是 lint。H 拆成 H1、H2 與 J 拆出 J2 是因為超過 800 行；Y 是 X 的回報提出的；A 接手 `vite.config.ts`。
- reviewer：27 份，9 份 clean；每份 5／1,032／1,410 字，合計 21,909 字；單個 42／58／171 秒；兩批共約 6 分鐘（20:03:13–20:09:15）。
- 審完之後：brain 留 21 條、分給 13 組，一批重派；沒有再審；W 另補一次。
- context：第一個 brain 17,449 → 派第一批前 139,494 → 第一批後 197,657 → 第二批後 271,117 → 結束 306,194。relay 檔第 3 行寫明停在 `300000-token soft budget`。relay brain 18,190 → 派 reviewer 前 84,709 → 最後約 160,897。
- 主對話：await 兩次「30 分鐘沒動靜」（19:19:15、19:49:27），`plan-failed.md` 寫 `mode: timeout`、`count: 2`、`stop retrying and ask the user — two failures in a row`，而當時 brain 正常在等 planner。這段期間主對話沒有開過 Workflow。

### 三、先前那個說法站不站得住

**「寫手要逐一回應每個結果」——照字面不成立。**
- 第一個 brain、relay brain、11-15 的 stall-watch（5 組）三份紀錄裡，沒有任何一次在整批回來之前對單一結果動手。
- 我開了第 189 筆：是 19:25:53 的 `queued_command` 附件，裡面是 `[Subagent hand-back]`，回報確實被攢到最後一起送。
- 所以「Workflow 跑完才回報，卡不進去」不是差別；現在的 Agent 批次就是這樣。
- 這句話的出處是 docs/90-agent/records/task-20261116T045731/survey-2.md:17，我開過，逐字相符。它沒有點名任何步驟，是 survey 裡的一句話。reader 回報決定頁 2026-11-16-dispatch-workflow.md:26-29 的否決清單裡沒有 plan 的寫手（這行我沒開）。

**若寬鬆地讀成「brain 要對每份結果下判斷才能走下一步」——成立，而且這才是真理由。** 見第一節的表。11-15 那次也一樣：brain 在審查前（02:26:14）與審查後（02:28:37）各改一次 index，再派 5 個修訂。

**「planner 只回一行，省不到 context」——前提不成立。**
- 規則是一行（agents/fankeel-planner.md:43，我開過）。
- 實測 43 份回報（41 planner、2 reader）每份 2,059–4,884 字，中位數 3,249，合計 136,116 字，是我直接算附件欄位的結果。reader 報的是 41 份、2,905／4,076／4,460、合計 161,098，我重現不出來，可能是位元組與字元的差別。
- 同一份 planner.md:35-39 又叫寫手把「缺介面」「塞不下」寫在回傳裡。兩句互相打架，長回報有一半是規則自己要來的。
- 但結論的後半「Workflow 省不到」大致仍對：這些筆記正是 brain 用來拆組、補組的材料，換一條運輸路線它還是得讀。

### 四、借來的兩個做法

- **MapReduce 的 map → shuffle barrier → reduce**：借的是「需要跨全部 mapper 視角的步驟，不能直接接在單一 map 後面」。index lint 就是那道 barrier，審查吃的是 barrier 之後的 index。
- **CI 的每個 job 一條 pipeline，加最後一個 fan-in job**：借的是反方論點。審查主要是單組檢查，像單元測試，理論上可以緊接在寫完之後。但整合修正會改到套件，單元測試就得重跑；這次約 14 次改稿，全都要重審。這是我算「27 次變約 41 次」的依據（19＋18＋4 次 planner 執行各跟一次審查）。
- 出版社「先統稿再校對」是同一件事的日常版本。

### 五、若將來翻案，形狀與估計

**每組一條 pipeline（寫 → 審）**
- 機制上做得到。build 的產生器就是 `pipeline(TASKS, implement, review)`，回 `{ n, implementer, review }`，沒有修正步驟（F:/ymlab/fankeel-dist/lib/plantasks.js:528-531，我開過）。但它寫死成 build 任務，plan 要另寫。
- 最多省審查那 6 分鐘與之後約 4 分鐘修訂的一部分，約 7–11%。
- 代價：審查次數加五成，或改稿沒人審；審查對著未定的 index，跨組發現會是雜訊；腳本跑完前不回主控（docs/01-guide/design.md:200），統稿也不能提早開始。

**兩段式平鋪扇出（planner 一支、lint 與統稿、reviewer 一支）**
- 不需要 pipeline 產生器，現有的 `fanout.js` 平鋪批次就夠。
- 要改：`FANOUT_STAGES` 加 plan（lib/render.js:685）、plan brief 的文字（:749-751）、brain 在 plan 站的寫檔限制。由 brain 寫腳本、主對話開（scripts/await.js:179）。
- 這次會是 5–6 次來回：三輪 planner、一輪 reviewer、兩輪修訂。
- 省到的：主對話兩次假逾時。時間不省，barrier 一樣；context 本身不省。
- 多的風險：每次開腳本平台都要使用者確認（design.md:203），一個 plan 站 5–6 次，人不在就卡住。腳本內撞上限的 planner 能不能接力、並行上限與時限，subagents.md 都沒寫。Workflow 的花費在 subagents.md:420 自己標明沒有對照量測（reader 引，我沒開）。

### 六、這次真正的損失，與不靠 Workflow 的修法

這三項是觀察與建議，不在 pick 之內，要做的話是另外的小任務。
1. **回傳太長**：約 13.6 萬字進了 brain，撞 30 萬上限。10 月 9 日那次 439,419 也是 plan 站讀回傳（design.md:206，我開過）。修法是讓 planner 把筆記寫進檔案、回傳守住一行，並解掉 planner.md:35-39 與 :43 的矛盾。
2. **一次派超過 20 個**：6 個被擋；S1–S5 晚了一整輪（約 27 分鐘）才開始寫。skill 寫「in one response」，沒寫上限；relay 檔已經自己寫了「20 then 7」。
3. **假逾時**：兩次 30 分鐘、`plan-failed.md` 叫主對話停下來問人。該讓 await 看得到「planner 還在寫」；它現在看甚麼我沒讀。

### 七、抽查結果

**相符的**
- relay 檔 :3 與 :25。
- `plan-failed.md` :1-5。
- plan SKILL.md:91-106。
- planner.md:43。
- plantasks.js:500-531。
- survey-2.md:17。
- design.md:197-206。
- build SKILL.md:316-334。
- subagents.md:386。
- render.js:685 與 :749-751。
- await.js:175-179。
- 三份 transcript 的派工數與時間。

**不符或要補充的**
- 第一個 reader 引的 T:287 不是 S1 的回報本身，而是一筆請求紀錄。裡面有回報的代稱與 `duration_ms: 84231`，佐證 84 秒，但不是它說的那段文字。
- 它引的 T:212 是 lint 指令那一筆，不是輸出；50 條這個數我沒有開輸出驗。
- 回報總字數如第三節所述對不上，我採自己算的。
- 第二個 reader 讀到 20:14 說還在跑；我查到 20:20:30 已結束，之後沒有再派 reviewer，「沒有再審」成立。
- 第三個 reader 數 index 有 28 列，relay 檔列的是 27 個組計畫，沒有對起來。

### 八、這次執行碰到的工具問題

- `fanout.js write --items -` 用 heredoc 餵入時，指令約 17K 字與約 7.8K 字兩次都在 bash 就失敗（`unexpected EOF`），縮到約 6.7K 字才成功。原因我沒驗，推測是 Windows 的指令長度上限。
- 改用 `cat <<'EOF' | node …` 會被 guard 以「寫入磁碟」拒絕，因為它把 heredoc 內文當 shell 指令讀（F:/ymlab/fankeel-dist/lib/guard.js:431、:639）。
- 影響：reader 從 9 個併成 8 個，每個提示縮到約 700 字。
- 對翻案的意義：24 份 planner brief 合計約 4.4 萬字，同一條路塞不進去。
- 已用 `context.js add` 記進 F:/ymlab/fankeel/.fankeel/build/task-20261116T194526/context.md（第 10 條）。

### 九、沒查到的

- await.js 的逾時值在哪設、甚麼算動靜。
- 平台 `pipeline` 的並行與 barrier 語意。
- Workflow 內的並行上限與時限。
- reviewer brief 的原文。
- 為甚麼有 5 條審查發現沒發修訂。
- 聊天裡的決定（`why.js` 不掃）。
