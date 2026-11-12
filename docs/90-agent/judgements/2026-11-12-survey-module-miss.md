---
judged: 2026-11-12T03:59:47.378Z
model: fable 5.2
agent: fankeel-judge
task: "survey 漏模組：分析怎麼補（只分析，不改程式）"
session: ae760e63-2a28-461e-b14b-0cce04b49a55
stage: survey
human: yes
---

# record: docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md

## Question

record: docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md

# 85 — survey 漏模組：該補在哪裡，以及 survey 掃完的內容怎麼拆給後面每一站

html: yes

## 問題

TODO「survey 漏模組：分析怎麼補」（`docs/90-agent/todo/survey-6.md`）。判決 84（上面 record:）的症狀二：survey 盤點會漏掉既有模組，8 個任務比對出 3 例，確定的 1 例。這次**只分析，不改程式**；分析完使用者要先討論、挑一個方向，再開任務規劃。

要判兩件事，最後收斂成一個 `pick:`：

1. **補漏**：下面哪個方向（或組合、或別的）最划算地讓 survey 不漏既有模組。
2. **拆分與注入**（使用者原話）：「這個掃描後 要拆分多少文字 因為我不想要很笨拙的 CONTEXT 交換 注入給下一個 每個 STAGE 要注入的文字一定不同」。也就是：survey 掃完之後，design、plan、build、verify、audit、land 各自該拿到哪一段、多少字（位元組或行數的上限），而不是把整份 survey.md 或同一份 context 原封不動丟給每一站。請說清楚每站拿什麼、從哪裡切出來、由誰（script 還是 agent）切、上限多少，以及和補漏方向的關係（例如 `modules:` 對帳列是不是只該注入給某幾站）。

## 選項（補漏）

1. 優化 map：讓 `.fankeel/map.md` 的模組列更完整、更貼近程式（例如由 script 從程式樹生成或對帳，而不是手寫）。
2. survey 報告加 `modules:` 對帳列：map 上每個模組標 touched／not touched／not checked。
3. `survey.js --affected` 改成必做（目前選做，`scripts/survey.js:550`、`:569`）。
4. audit 或 verify 後攔：實際改到的路徑對 survey 的清單，印 `survey-miss`。
5. survey brain 升 opus（花費約 ×2）。
6. 其他你查證後認為更好的，或以上的組合。

每個方向都要寫：對漏模組的效果、花費、`lib/stages.js` 位元組預算的影響、怎麼驗證。

## 背景（已確認）

- 判決 84 找到的機制：搜尋詞由 survey brain 自己選；`skills/fankeel-survey/SKILL.md:361` 一帶沒有對照專案地圖的對帳步驟；`survey.js --affected` 是選做；gate 前沒有第二眼；design 對的是 `.fankeel/map.md` 不是 survey.md，後面各站也不攔。
- survey brain 跑 Sonnet 5.5 medium（`agents/fankeel-brain.md:5-6`，`lib/stages.js:791` 只給 design、plan 明傳 opus），從 2026-09-22 起沒變。
- `lib/stages.js` 現在 54,205 bytes；每站規則各有位元組上限，測試在 `tests/stages.test.js:1241`（`stage.rules.join('\n')` ≤ `stage.budget`）。請算出每個方向會吃掉哪一站多少預算、剩多少。
- 既有的跨站交換：`scripts/context.js`——一份 `.fankeel/build/task-<started>/context.md`，每行一個事實 + path:line + sha，上限 40 行（`CAP = 40`），**所有站共用同一份**，brief 只給路徑。判決 `docs/90-agent/judgements/2026-10-21-stage-context-carry.md` 談過「survey 掃完要帶過去，讓 agent 少重讀」。使用者這次說的「笨拙的 CONTEXT 交換」很可能就是指這種一份共用、不分站的做法——請查它實際怎麼被各站讀、各站的 brief（`lib/stages.js`、`lib/handoff.js`、各 `skills/fankeel-*/SKILL.md`）實際注入了什麼、多大。
- 驗證門檻（TODO 與判決 84 的 would flip if）：對帳或 map 改善上線後，**八個任務仍有兩個以上**在後面的站冒出 survey 沒列的既有模組，或**使用者確定漏模組從九月下旬就開始**，才動 `lib/stages.js:791` 讓 survey 改用 opus。

## 要讀的路徑

- `docs/90-agent/todo/survey-6.md`、判決 84 全文（`docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md`，特別是症狀二和那 3 個例子）
- `skills/fankeel-survey/SKILL.md`、`agents/fankeel-brain.md`、`lib/stages.js`（survey 段與 `:791`）、`scripts/survey.js`、`scripts/map.js`、`lib/map.js`、`.fankeel/map.md`
- `scripts/context.js`、`lib/handoff.js`，以及 design／plan／build／verify／audit／land 各站 brief 實際讀了 survey 的哪些東西（grep `survey.md`、`context.md`）
- 近期的 `.fankeel/build/task-*/survey.md` 與它們後面站的產出：數每份 survey.md 多大、哪幾段後面真的被引用、哪幾段沒人看
- `tests/stages.test.js:1241` 一帶的預算表
- 判決 `2026-10-21-stage-context-carry.md`

## 開放題的作法

這題是開放題。請先把名詞換成動詞（不是「survey」，而是「盤點、對帳、找漏、交接」；不是「context」，而是「挑出、裁切、遞交、核對」），再從其他領域借一兩個做法當候選，標明借的是哪個做法（例如會計的三方對帳、盤點的 cycle count、醫院交班的 SBAR、軍事簡報的 need-to-know 分發）。借的是做法，不是角色扮演。最後仍收斂成一個 `pick:`。

## 怎樣算回答

- 一張比較表：方向 × {對漏模組的效果、花費、stages.js 預算影響、驗證方法}，驗證沿用上面兩組數字。
- 一張注入表：站 × {從 survey 拿哪一段、上限多少位元組或行、誰切、現在實際注入多少}。
- `pick:` 給一個方向（可為組合），附：要改的檔案清單、先做哪一步、怎麼量「八個任務兩個以上」。
- 如果有問題只有使用者能答（例如漏模組是不是從九月下旬就開始），放在 `ask human:`，選項要讓使用者能直接挑方向。

## Answer

pick: 組合（選項 6）分三步——先做「量漏」（選項 4 改成程式三方對帳，只印不擋）；再做「鄰居對帳」（選項 2＋3 合併：程式一次列出要改的檔的直接 require 者與提到它的文件，survey 逐列標 touched／not touched／not checked，沒交代就過不了 gate）；最後做「分站裁切」（程式按各站手上的檔案從 survey.md 與 context.md 挑列）。map 不擴寫，survey 不升 opus。
why: map 對不了帳：模組列是手抄的（lib/map.js:118-201），lib 115 檔只點名 34、scripts 67 只點名 21；三例中只有 lib/station.js 在 map 上（.fankeel/map.md:72）卻照樣漏。底冊改用程式算的鄰居（require 圖＋文件提及），事前可抓三例中的兩例。
why: 選做的不會被跑：`--affected` 一次只收一個 .js、只印直接 require 者（scripts/survey.js:575、:594），近 10 份 survey 0 份跑過。所以要由程式批次跑，並由 `--check-report` 與 gate 擋沒交代的列。
why: 門檻現在沒有尺：粗量 109 個任務，各期 64–94% 有「design 點名而 survey 沒列的既有檔」，最近 8 個是 8/8，抽 5 個約半數是雜訊。9/22 以前 0 個任務可比，升 opus 沒有證據，所以第一步先做窄定義的量漏。
why: 交接現況是一份不分站：context.md 整份 inline 進每個 subagent brief（lib/render.js:830），實測 2–24 行、0.3–4.7 KB，六站 SKILL 都沒叫人開 survey.md。改由程式挑列後，規則只動 survey（736→約 886／2,760）與 audit（479→約 579／2,790），其餘站 0 bytes。
why: 抽查有三處出入：預算測試只跑 verify 與 land（tests/stages.test.js:1239），brief 說的「每站都有」不成立；opus 那句在 lib/stages.js:791，reader 報成 :785；9/19–21 的 15 個資料夾我數到都有 survey 檔，reader 報 13 個，design 檔兩邊都是 0。
would flip if: 窄定義的量漏回跑既有任務後，最近 8 個只有 0–1 個真漏 → 鄰居對帳不做，只留量漏與分站裁切。
would flip if: 鄰居對帳上線後的 8 個任務仍有 2 個以上窄定義的漏（已扣掉使用者在 gate 追加的範圍）→ lib/stages.js:791 把 survey 列入 `model: opus`。
unread: brief 點名的路徑全部交給 reader，我自己沒有通讀任何一份。reader 也沒讀到的有：scripts/survey.js:1-479；design／plan／build／verify／audit／land 六份 SKILL 只做關鍵字 grep；hooks/gate.js、hooks/inject.js、lib/context.js、scripts/record.js 沒開；最近 10 個以外的任務資料夾只做機械計數；各任務當時的 .fankeel/map.md（git-ignored，沒有歷史）；實際送出的 brief 位元組沒有量。
delegated: docs/90-agent/todo/survey-6.md、docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md、三個例子的任務資料夾、scripts/survey.js:520-620（opus）；skills/fankeel-survey/SKILL.md、scripts/survey.js:480 以後、agents/fankeel-brain.md:1-20（sonnet）；lib/stages.js、tests/stages.test.js:1225-1260（sonnet）；scripts/map.js、lib/map.js、.fankeel/map.md（sonnet）；scripts/context.js、lib/handoff.js、lib/render.js 與 hooks/brief.js 相關段、scripts/ledger.js:487-519、docs/90-agent/judgements/2026-10-21-stage-context-carry.md（sonnet）；最近 10 個 .fankeel/build/task-*/survey.md 與其後各站產出（sonnet）；109 個任務資料夾的 survey.md 對 design*.md 回溯計數（opus）；ask human 冷讀（sonnet）。
checklist: 1 survey-6.md 的範圍與門檻——answered；2 判決 84 的三個例子與可否機械抓到——answered；3 survey SKILL 的步驟、搜尋詞、對帳、報告欄位——answered；4 `--affected` 做什麼、為何沒人跑——answered；5 survey 的模型與 :791——answered；6 各站 budget 與餘額——answered（我自己重跑過）；7 map 怎麼產生、漏多少——answered；8 context.js 與 handoff 怎麼交接——answered；9 各站實際從 survey 拿到什麼——answered（實際 brief 大小未量，只有 context.md 與 survey.md 的檔案大小）；10 survey.md 多大、哪段被用——answered（方法是檔名重現，不是使用證明）；11 10-21 判決判了什麼——answered；12 漏模組是否 9/22 才開始——not answered（磁碟上沒有換模型前的可比資料，改問使用者）；cold read: 重寫一次。
ask human:
  - q: survey（開工前先盤點專案裡已經有哪些程式的那一站）從 9 月 22 日起改用較便宜的模型 Sonnet。你印象中，它漏掉既有程式這件事，是那之後才開始的，還是更早就有？
    option: 確定是 9 月下旬才開始 → 下面三步照做，另外現在就把 survey 換成較貴的模型 Opus，不等量完。三步是：量漏（程式比對 survey 列了哪些檔和最後真的改了哪些檔，印出漏了幾個）、鄰居對帳（程式列出直接引用這些檔的程式和提到它們的說明文件，survey 要逐一交代看過沒有）、分站裁切（之後每一站只收到跟它手上檔案有關的幾行，不再收整份）
      pro: 如果真的是換模型造成的，下一個任務起漏掉的情況會直接變少。
      con: survey 這一站每次的花費大約變成兩倍；如果原因不在模型，錢花了，漏的還是一樣多。
    option: 不確定，或更早就有 (assumed)
      pro: 不多花錢，三步照做，先拿到程式自動算出來的「這個任務漏了幾個檔」，再決定要不要換模型。
      con: 要再跑完八個任務（上一份判決訂的觀察數量）才知道夠不夠，這段期間仍可能漏。
    reason: 9 月 22 日以前的任務紀錄沒有一份留下設計階段的檔案，當時的對話紀錄也已經不在電腦上，換模型前後比不出來，只剩你的印象能回答。
  - q: 你說的「笨拙的 context 交換」，指的是下面哪一種情況？這裡的「共用清單」是每個任務一份的事實清單，各站把查證過的事實一行一行記進去，最多 40 行。
    option: 這份共用清單原封不動貼給每一站、每個幫手（主程序派出去讀檔或寫程式的小 agent），不管它用不用得到 (assumed)
      pro: 三步都做；之後每一站只會收到跟它手上檔案有關的幾行，由程式自動挑，你不用多做任何事。
      con: 除了補漏，還要多改負責組裝交接內容的三支程式，這題變成兩件事一起做，時間較長。
    option: survey 寫出來的報告太長，後面的站要自己翻 → 量漏和鄰居對帳照做，另外只把 survey 報告改成固定欄位並限制長度，分站裁切不做
      pro: 改動最小；survey 報告會變短，同一種資訊每次都在同一個位置。
      con: 後面每一站、每個幫手收到的共用清單還是整份一模一樣。
    option: 交接方式這次先不動，只補漏 → 只做量漏和鄰居對帳兩步，分站裁切另開任務
      pro: 這次範圍小，比較快做完。
      con: 每個幫手仍會收到整份共用清單，要等下一個任務才會改。
    reason: 「笨拙」是你實際使用時的感受；檔案裡只查得到現在是怎麼交接的，查不到你在意的是哪一點。

## 白話

建議分三步做：先做一把量漏的尺，再讓程式列出鄰居檔案給 survey 逐一交代，最後讓每一站只收到跟自己有關的幾行。
這像倉庫盤點：不用每次清點整座倉庫，只清點這次要動的貨架和它旁邊那幾格。
專案地圖不適合拿來對帳，因為它是手抄的，lib 資料夾 115 支程式只點名了 34 支。
三個漏掉的例子裡，程式列鄰居可以事前抓到兩個；第三個是範圍後來變大，只能事後量到。
現在每個被派出去的小 agent 都收到同一份事實清單，最多 4.7 KB；改成程式按各站手上的檔案挑，每站 200 到 2,000 位元組。
模型先不換，因為換模型前的資料一份都沒留下；有兩題要你決定，寫在上面的提問裡。

## Summary

### 一、把名詞換成動詞，再借做法

這題要做的動作是四個：盤點（survey 列出要動的檔）、對帳（拿一份獨立的底冊核對這份清單）、找漏（事後比對真的動了什麼）、交接（挑出、裁切、遞交給下一站）。借了三個做法，借的是做法本身：

- 會計的三方對帳（訂單、驗收單、發票由第三人核對）→「量漏」。三份獨立紀錄是 survey.md 列的檔、design／plan 說要改的檔、git diff 真的改到的檔；由程式核對，不由寫 survey 的 agent 自己核對。
- 倉庫的循環盤點（cycle count，加 ABC 分級）→「鄰居對帳」。不清點整座倉庫（整份 map 或 228 個檔），只清點這次要動的貨架旁邊那幾格：直接 require 這些檔的程式，以及提到它們的 skill／guide 文件；超過 20 列的部分合成一列 `+n more — not checked`。
- 軍事簡報的 need-to-know 分發，加醫院交班 SBAR 的固定欄位 →「分站裁切」。每個單位只收自己要執行的附件；survey 的列有固定形狀，程式才切得動。

### 二、各 reader 查到什麼

三個例子（opus reader）
- 例一 task-20261111T131810：漏 lib/station.js，是使用者在 design gate 追加的範圍（docs/99-archive/2026-11-11-plan-handover-design.md:22）。它在今天的 map 上（.fankeel/map.md:72、:133），survey.md 0 次提到；`--affected lib/stages.js` 會列出它（16 個直接 require 者之一）。
- 例二 task-20261111T232250：漏 lib/board.js、lib/flows.js、lib/gatepage.js。flows 與 gatepage 不在 map 上，board 只出現在「最常被 require」清單；`--affected` 對 survey 列的 7 個檔都列不到它們。判決 84 自己寫「部分是使用者決定後範圍變大」（:167）。
- 例三 task-20261110T230858：漏 skills/fankeel-land/SKILL.md 與 docs/01-guide/what-runs.md。兩者都不在 map 上；`--affected` 只收 .js，碰不到 .md。reader 指出判決 84 說它在 audit 才冒出來（:168），但該任務 design.md:32、:46 已點名兩者；這一點我沒有自己開檔核對。
- 判決 84 的門檻原文在 :87，我開過，與 brief 一致。map 是 git-ignored，所以各任務當時的 map 長怎樣查不到。

survey 怎麼盤點（sonnet reader）
- skills/fankeel-survey/SKILL.md 共 474 行、26,510 bytes。搜尋詞由 agent 自己選（:109、:137）；map 只用來定範圍（:56-64、:117-120），沒有任何對帳步驟。
- 報告模板（:454-470）有 findings 列、`planned, not built:`、`not found:`、`unknown:`、`skipped:`、`users:`、`considerations:`、`class:`、`route:`，沒有 modules 或 affected 欄位；自己的話限 120 字（:472）。
- `--affected` 在 skill 裡只出現一次，是指令清單裡的一行（:174），不屬於任何步驟。跑 `--affected lib/map.js` 花 1,794 ms、印 17 行。
- gate 前只有機械檢查：沒有 survey.md 就擋（:474-475），`--check-report` 只查 considerations 列（scripts/survey.js:554、:612）。
- agents/fankeel-brain.md:5-6 是 `model: sonnet`、`effort: medium`。

預算（sonnet reader，我重跑過同一段 node）

| 站 | budget | rules 現用 | 剩 |
|---|---|---|---|
| survey | 2,760 | 736 | 2,024 |
| design | 2,790 | 688 | 2,102 |
| plan | 2,760 | 980 | 1,780 |
| build | 2,760 | 957 | 1,803 |
| verify | 2,790 | 814 | 1,976 |
| audit | 2,790 | 479 | 2,311 |
| land | 2,840 | 722 | 2,118 |

- lib/stages.js 是 54,205 bytes，沒有找到限制整檔大小的測試。
- tests/stages.test.js:1239-1241 的迴圈只跑 `['verify','land']`；我 grep 整份測試檔，沒有別的 budget 斷言。survey、audit 等站有 budget 欄位，但這份測試不會擋它們（其他測試檔沒查）。
- lib/stages.js 沒有任何一行提到 survey.md、context.md 或 `--affected`。

map（sonnet reader）
- 模組列是從 docs/02-architecture/layout.md 的樹抄進來的（lib/map.js:118-201），只有 orientation 與文件分桶是算出來的。
- map.md 是 12,185 bytes、203 行。點名數：lib/*.js 115 中 34、scripts/*.js 67 中 21、lib 子目錄 22 檔 0、skills 16 個 0（個別）、agents 17 中 11、hooks 28 中 11。scripts/survey.js、scripts/context.js、scripts/judge.js、lib/judgepage.js 都不在上面。
- 新鮮度只比 commit 數（MAP_BEHIND_MAX = 10，lib/map.js:389，我開過）；沒有「列對磁碟」的檢查，最接近的是 lib/onboard.js:71，只比頂層。
- 可重用的程式：lib/requires.js:51 `requireGraph`、lib/tracked.js:375 `trackedFiles`。

交接現況（sonnet reader）
- scripts/context.js：一行一個事實，沒有站別或對象標記，`show` 不能按站篩；`CAP = 40`（:24，我開過）。
- context.md 的內容整份 inline 進 subagent brief（lib/render.js:830-838 `pushContext`，我開過）；整份 brief 的牆是 9,500 字（:858），超過時最舊的事實先掉。主 session 只拿到路徑。build 的 implementer 由 scripts/ledger.js:487-519 `prefix()` 拿到整份 context.md，沒有上限。
- brain 另外拿到上一站報告的路徑和它的 `reads:` 行，最多 8 行（render.js:647-661、:720）。所以 survey.md 只有 design 的 brain 拿得到路徑；六站 SKILL 沒有一站叫 agent 開 survey.md 或 context.md。
- 10-21 判決留一份共用檔，提議過 `prefix --stage plan|design` 的分站包，沒有比較過按對象拆 context.md。現在 inline 已實作，分站包沒有做。reader 指出該判決「brief 只給路徑」的描述已過時。

survey.md 的大小與重用（sonnet reader）
- 386 個任務資料夾中 305 個有 survey.md。最近 10 份是 3.7–11.2 KB，中位數約 7.1 KB。context.md 在 10 個中 8 個存在，2–24 行、281–4,716 bytes，沒有一份接近 40 行。
- 5 份是不分段的一整塊，其餘用各自取的標題（Ready／Decision／Blocked／Watch 等），所以按標題切不可靠，要按列的形狀切。
- 單一發現型 survey 的檔名在 design 重現 9/13、9/16、9/15，在 plan 重現 7/13、9/16。Watch 段佔該類 survey 的 60–70%（5.3–7.3 KB），下游重現很低；Decision 與 Blocked 幾乎是 0。audit 與 land 只重現 1–2 個路徑。
- 10 份裡沒有一份有 modules 或 affected 清單；305 份中只有 7 份出現 affected 這個字。

回溯計數（opus reader）
- commit 549f65d93 是 2026-09-22 06:42 +0800。同時有 survey.md 與 design*.md 的任務共 109 個，最早是 task-20260923T032052；9/22 以前是 0 個。
- 粗量的定義是「design 點名、survey 沒點名、任務開始時已存在、不在 tests／docs/90-agent／docs/99-archive」。有漏的任務比例：9/22–30 是 16/17（94%），10/01–15 是 26/37（70%），10/16–31 是 14/22（64%），11/01–12 是 26/33（79%）。最近 8 個是 8/8，其中 6 個漏 2 個以上。
- 三個已知例子都被標出，例二的 lib/flows.js 沒被標出（原因沒查）。抽 5 個讀原文，3 個是順帶引用，不是漏。

### 三、抽查結果

- .fankeel/map.md:72 確實是 station.js 那一列。
- scripts/survey.js:569-597 與 reader 說的一致：一個 tracked .js、直接 require 者。
- tests/stages.test.js:1239-1241 確實只跑 verify 與 land。
- lib/stages.js 的 opus 那句在 :791（reader 報約 :785）。
- 9/19–21 的 15 個資料夾，我列出來每個都有 survey 開頭的檔（reader 說 13 個有 survey.md），design 檔都是 0，結論不變。
- task-20261110T021506 被粗量標出 hooks/gate.js，我開 design.md:27，原文是「`hooks/gate.js:417` 不用改」。這是雜訊的實例，也是量漏必須用「真的改到」而不是「提到」的理由。
- .fankeel/build/task-20261111T020658/design.md:4 確實只把 survey.md 當出處引用。

### 四、比較表

| 方向 | 對漏模組的效果 | 花費 | stages.js 預算 | 怎麼驗證 |
|---|---|---|---|---|
| 1 優化 map | 單做是 0/3：station.js 本來就在 map 上仍漏。map 補齊後才可能對到 flows、gatepage 這類 | 補齊約 190 列，map.md 從 12 KB 到約 25 KB（估算），六站都讀它 | 0 | 新增列對磁碟的檢查印 0 個未點名；八個任務兩個的門檻 |
| 2 `modules:` 對 map | 最多 1/3，只有在 map 上的對得到；樹約 50 列逐列交代，多數會是照抄 | survey.md 加約 50 行，約 3 KB（估算） | survey +約 150，剩約 1,870 | `--check-report` 沒有 modules 列就退 |
| 3 `--affected` 必做（照現在的形式） | 1/3：只抓到 station.js；一次一檔，.md 不收 | 每檔 1.8 秒、約 17 行；改 6 檔約 100 行進 brain；靠 agent 記得跑 | survey +約 110，剩約 1,910 | survey.md 裡要有該區塊 |
| 4 audit 後印 `survey-miss` | 不預防，事後抓；是唯一能自動量門檻的工具。粗版在三例上標出 3 例中的全部任務 | 純程式，0 token，一行輸出 | audit +約 100，剩約 2,210；掛在 gate hook 則 0 | 對三個已知例子回跑；基準見下 |
| 5 survey 升 opus | 沒有證據：9/23 起各期 94%、70%、64%、79%，沒有換模型前的資料 | survey brain ×2 | rules 0 bytes；:791 是主控句，檔案 +約 9 字元 | 同一把尺前後比 |
| 6 本判決的組合 | 事前 2/3（require 者＋文件提及），第三例事後量到 | 程式一次約 2 秒；survey.md 加至多 20 列，約 1.2 KB；模型不變 | survey +約 150、audit +約 100，其餘站 0 | 窄定義的 `survey-miss` 寫進 audit 與 land，數 8 個任務 |

rules 的增量都是我估的句子長度，不是量出來的。

### 五、注入表

切的人一律是程式：一個函式吃「站」和「這一站手上的檔案」，從兩個來源挑列——survey.md 裡固定形狀的列（`- path:line — …`、`modules:` 列、具名欄位）和 context.md 的事實列（`context.js add` 時由程式自動蓋上是哪一站加的）。agent 不裁切，各站規則不用加字。上限的依據是 brief 的 9,500 字牆減去 brain 空白 brief 約 7,500（lib/render.js:856-858），inline 的空間約 2,000；各站數字是提案，要用實測的 brief 大小再調。

| 站 | 從 survey 拿哪一段 | 上限 | 誰切 | 現在實際注入 |
|---|---|---|---|---|
| design | 確認過的一行需求、findings 列、全部 `modules:` 列（含 not checked）、`unknown:`、`planned, not built:`、`users:`、`considerations:` | 24 行／2,000 bytes | 程式（render.js 進站時） | survey.md 的路徑＋最多 8 行 `reads:`；context.md 整份（0.3–4.7 KB）；自己開 survey.md 是 3.7–11.2 KB |
| plan | findings 的路徑、`modules:` 中 touched 與 not checked 的列、`planned, not built:` | 16 行／1,200 bytes | 程式 | 不拿 survey；context.md 整份；另讀 design 與 map.md 12 KB |
| build（每個 implementer） | 只有路徑落在該任務 `Files:` 內的事實列 | 8 行／600 bytes | 程式（ledger.js `prefix()`） | context.md 整份，無上限（實測最多 24 行／4.7 KB），加該組 Files／Interfaces |
| verify | touched 模組的直接相依測試清單、`not touched — 理由` 的列（給它去反證） | 10 行／800 bytes | 程式 | context.md 整份 |
| audit | 不給 survey 原文；只給 `survey-miss` 的結果，加路徑落在 diff 內的事實列 | 8 行／600 bytes | 程式（三方對帳） | context.md 整份 |
| land | 一行 `survey-miss: n`，寫進紀錄 | 1 行／200 bytes | 程式 | context.md 整份 |

`modules:` 對帳列和各站的關係：整份只給 design，因為 not checked 的列是要它決定範圍的題目；plan 拿 touched 與 not checked 來補齊 `Files:`；verify 拿它導出的測試清單；audit 拿對帳後的結果而不是列本身；build 與 land 不拿。

### 六、pick 的細節

要改的檔案
- scripts/survey.js：加批次的鄰居清單（重用 lib/requires.js:51 的 `requireGraph`，圖只建一次；加上 skills、agents、docs/01-guide 裡提到檔名的 .md）；加量漏；`--check-report`（:554、:612）多查每個鄰居都有一列。
- skills/fankeel-survey/SKILL.md：步驟 4 加跑鄰居清單；模板（:454-470）加 `modules:`；120 字上限（:472）排除這些列。
- lib/stages.js：survey rules 加一行（約 150 bytes）、模板加一行；audit rules 加一行（約 100 bytes）。:791 不動。
- hooks/gate.js：survey gate 連同新的列一起檢查（這支沒人開過，接點要在規劃時確認）。
- scripts/context.js、lib/render.js（`pushContext`，:830）、scripts/ledger.js（`prefix()`，:487-519）：加站別戳記與按站、按檔挑列。
- skills/fankeel-audit/SKILL.md 與 land 的紀錄程式：引用 `survey-miss` 那一行（scripts/record.js 沒人開過）。
- tests：鄰居清單、量漏、挑列各一組；tests/stages.test.js 的預算斷言可順便涵蓋 survey 與 audit。

先做哪一步
量漏。它是純程式、不佔規則位元組、不改任何站的行為，而且先拿它回跑既有的 109 個資料夾，才有基準數字。基準出來若最近 8 個只有 0–1 個真漏，第二步就不必做。

怎麼量「八個任務兩個以上」
- 一個漏的定義：任務的 commit 真的改到的檔，同時符合三件事——任務開始時已存在；survey.md 的 findings 列與 `modules:` 列都沒出現；不在 tests／、docs/90-agent／、docs/99-archive／ 之下。
- 每個任務在 audit 印一行 `survey-miss: <n> — <路徑>`，land 的紀錄留同一行。
- 數法：鄰居對帳上線後依序過 audit 的 8 個任務，數 `survey-miss` 不是 0 的任務；使用者在 design gate 追加的範圍要先扣掉。達到 2 個才動 :791。
- 缺口：現在沒有欄位能自動認出「使用者追加的範圍」，例一和例二都屬於這種。規劃時要決定由 design 報告標出追加的檔，或維持人工看 gate 對話。
- 粗量的 79% 與 8/8 不能當基準，因為「提到但不改」也被算進去。任務資料夾的時戳是 UTC，回跑時要用它對 git log。

### 七、沒查到的

- 9/22 以前沒有可比的任務，所以「是不是換模型才開始漏」只能問使用者。
- 實際送出的 brief 多大沒有量，注入表的「現在」欄是 context.md 與 survey.md 的檔案大小。
- 鄰居清單對例二的三個檔無效是用今天的 require 圖跑的，當時的圖沒查；兩跳之內是否碰得到也沒查。
- 重用率是檔名重現的比例，不能證明後面的站真的讀了 survey。

已寫進 context.md 的三條事實：預算測試只管 verify 與 land（tests/stages.test.js:1239）；context.md 整份 inline、沒有站別篩選（lib/render.js:830）；`--affected` 的限制（scripts/survey.js:575）。

相關檔案
- F:/ymlab/fankeel/.fankeel/build/ask/85-survey-module-miss-brief.md
- F:/ymlab/fankeel/docs/90-agent/todo/survey-6.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-21-stage-context-carry.md
- F:/ymlab/fankeel/scripts/survey.js
- F:/ymlab/fankeel/skills/fankeel-survey/SKILL.md
- F:/ymlab/fankeel/lib/stages.js
- F:/ymlab/fankeel/tests/stages.test.js
- F:/ymlab/fankeel/lib/map.js
- F:/ymlab/fankeel/.fankeel/map.md
- F:/ymlab/fankeel/lib/requires.js
- F:/ymlab/fankeel/scripts/context.js
- F:/ymlab/fankeel/lib/render.js
- F:/ymlab/fankeel/scripts/ledger.js
- F:/ymlab/fankeel/.fankeel/build/task-20261112T033902/context.md

## 人類的回答

answered: 2026-11-12T04:02:16.036Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| survey（開工前先盤點專案裡已經有哪些程式的那一站）從 9 月 22 日起改用較便宜的模型 Sonnet。你印象中，它漏掉既有程式這件事，是那之後才開始的，還是更早就有？ | 不確定，或更早就有 | 確定是 9 月下旬才開始 | 下面三步照做，另外現在就把 survey 換成較貴的模型 Opus，不等量完。三步是：量漏（程式比對 survey 列了哪些檔和最後真的改了哪些檔，印出漏了幾個）、鄰居對帳（程式列出直接引用這些檔的程式和提到它們的說明文件，survey 要逐一交代看過沒有）、分站裁切（之後每一站只收到跟它手上檔案有關的幾行，不再收整份） |
| 你說的「笨拙的 context 交換」，指的是下面哪一種情況？這裡的「共用清單」是每個任務一份的事實清單，各站把查證過的事實一行一行記進去，最多 40 行。 | 這份共用清單原封不動貼給每一站、每個幫手（主程序派出去讀檔或寫程式的小 agent），不管它用不用得到 | 這份共用清單原封不動貼給每一站、每個幫手（主程序派出去讀檔或寫程式的小 agent），不管它用不用得到 | 照 pick: |
decision: 照 確定是 9 月下旬才開始 → 下面三步照做，另外現在就把 survey 換成較貴的模型 Opus，不等量完。三步是：量漏（程式比對 survey 列了哪些檔和最後真的改了哪些檔，印出漏了幾個）、鄰居對帳（程式列出直接引用這些檔的程式和提到它們的說明文件，survey 要逐一交代看過沒有）、分站裁切（之後每一站只收到跟它手上檔案有關的幾行，不再收整份）

