---
judged: 2026-11-26T09:43:00.671Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 7bbed529-3351-49f8-b22e-ef290f8ba5a7
stage: ask
human: no
sources: threads.com/@kaicheng.chang/post/Df4zpAOI6mh@2026-11-18
---

# Brief: 一篇 Threads 貼文的「5 輪重開 + spec + ADR 斷路器」，對照 fankeel 與 pstack，差距在哪、誰比較完整

## Question

sources: https://www.threads.com/@kaicheng.chang/post/Df4zpAOI6mh@2026-11-18

# Brief: 一篇 Threads 貼文的「5 輪重開 + spec + ADR 斷路器」，對照 fankeel 與 pstack，差距在哪、誰比較完整

## Question

使用者原話：「比較看看 他是怎麼做到的 和我們 FANKEEL PSTACK創作人 或是這些差距在哪裡 為甚麼可以做到自動化 還是我們做的比他完整」

拆成三問，答案收斂成一個 `pick:`：

1. 貼文的做法靠什麼機制「自動化」？（還是其實是人工紀律，不是自動化？）
2. 同一套概念，fankeel 現在對應到什麼（有就給 path:line，沒有就說沒有）？pstack（先前判決裡分析過的另一套框架）又對應到什麼？
3. 差距在哪：哪一邊更完整、fankeel 是否有值得借的一塊（若有，是什麼、多小）。

## Options

- A. fankeel 已涵蓋且更完整，不必動；只需在回報裡講清對應關係
- B. fankeel 涵蓋大部分，但有一塊值得借（判官說出是哪一塊，例如：每個 feature 結束強制寫「改了什麼／為什麼／否決了哪個替代」、或「答不出理由就判定漂移→重開」的觸發條件）→ 開一則 TODO
- C. 貼文的做法和 fankeel 方向不同（例如 fankeel 刻意不做某件事），借了反而衝突 → 說明為何不借

## Background

貼文（@kaicheng.chang，2026-11-18，Threads，21.9K 次瀏覽；無圖、無連結、無串文；fetch 只能轉述，開頭一句原文）：

> 「用 AI 寫程式超過 5 輪還不重開對話框，基本上你不是在開發，而是在幫 AI 擦它自己留下的屁股。」

轉述其餘：對話超過約 5 輪，context 被試錯污染，應開新對話。spec 驅動開發（以 .md spec 為起點）只是一半；另一半是「ADR 斷路器」——每做完一個 feature，AI 必須記下改了什麼、為什麼、否決了哪個替代方案。經驗法則：AI 給不出合理理由，代表邏輯已漂移；存檔、開新對話，只餵乾淨的 spec 與決策紀錄。結尾問讀者幾輪會重開。

注意：貼文沒有程式、沒有工具、沒有 hook——它所謂「自動化」可能只是提示詞紀律。請判官判斷這點，不要預設它有工具。

`seen.js find` 結果：`not seen: threads.com/@kaicheng.chang`（近似：threads.com/@pbw2049/post/DfvGttzAQ1T — 2026-11-25）。

`why.js ADR judgement handoff compaction rejected`：沒有命中。

fankeel 裡可能的對應（未驗證，讓 reader 確認或否定）：
- 決策紀錄：`docs/03-decisions/`（ADR 式頁）、`docs/90-agent/judgements/`（判官判決，含否決選項）、`scripts/rejected.js`、`scripts/why.js`
- 乾淨 context：stage agents（`fankeel:fankeel-brain` 在乾淨 context 跑整個 stage，寫 handoff 檔）、`scripts/compact-window.js`、`scripts/context.js`、`scripts/ctx.js`
- spec：design stage（`skills/fankeel-design`）→ plan → build ledger（`scripts/ledger.js`）
- 「答不出理由就漂移」：fankeel 是否有類似觸發？（verify 的 adversary reviewer？gate？）

pstack 先前判決（請 reader 讀，用來回答「pstack 怎麼做」）：
- `docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md`
- `docs/90-agent/judgements/2026-11-02-pstack-video-summary.md`
- `docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md`

相關的 fankeel 自身判決：
- `docs/90-agent/judgements/2026-10-12-compact-before-build.md`
- `docs/90-agent/judgements/2026-10-21-stage-context-carry.md`
- `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md`

## Paths to read

- F:\ymlab\fankeel\docs\90-agent\judgements\ 上列六份
- F:\ymlab\fankeel\docs\03-decisions\（列目錄，挑兩份看格式是否含「否決的替代」）
- F:\ymlab\fankeel-dist\skills\（各 stage SKILL.md，特別是 fankeel-design、fankeel-build、fankeel-land）
- F:\ymlab\fankeel-dist\agents\fankeel-brain.md
- F:\ymlab\fankeel-dist\scripts\rejected.js、why.js、compact-window.js、context.js、ledger.js
- F:\ymlab\fankeel-dist\hooks\（看是否有 hook 在某條件下強制寫紀錄或建議重開）

## For an open-ended question

把名詞換成動詞（「重開對話」→ 丟棄被污染的工作記憶；「ADR」→ 在交接點把理由外化；「答不出理由」→ 用一個可失敗的探針檢測漂移），再從別的領域借一到兩個候選做法並點名借的是哪種實務（例如：航空的 sterile cockpit / 換班 handover checklist、醫療的 SBAR 交班、工程的 post-mortem）。借實務，不角色扮演。仍收斂成一個 `pick:`。

## What counts as an answer

- 每一條「fankeel 有／沒有」都附 path:line，由 reader 讀出，判官抽查一行
- 明確回答「他為什麼能自動化」——若其實不是自動化，直說
- 明確回答「誰比較完整」，以及完整度差在哪幾個維度（觸發條件、紀錄格式、誰強制、跨 session 可查）
- 若選 B，借的那一塊要小到一則 TODO 能裝下，並說會改哪個檔

## Answer shape

judge 的七個欄位（`ask human:` 最後），接 `## 白話`（≤600 字，繁體中文），再 `## Summary`；Summary 內放一張對照表：維度 × 貼文 × pstack × fankeel。

## Answer

pick: A — fankeel 四件事都已有對應，而且由程式強制，比貼文（人工習慣）和 pstack（提示文字加一份 TSV）完整；不必動，也不開新 TODO。貼文多出來的那一小塊已經是待辦「濃縮｜不保留使用者糾正」。
why: 貼文不是自動化：研究員開了貼文與個人頁，只看到 adr.md 檔名和一套「SOP」，沒有工具、hook 或 repo（.fankeel/build/research/2026-11-26-threads-adr-breaker.md:9-10）。
重開：fankeel 看 token 不看輪數，主 session 350000 自動濃縮（hooks/compact.ts:10），子 agent 300000／450000（lib/context.js:48-49）；全庫沒有任何輪數觸發。
紀錄：land 紀錄的「做了什麼」「為什麼這樣做」缺了就拒收（scripts/record.js:49、:114）；「放棄了什麼」只在決策頁由 docs-check 強制（skills/fankeel-land/SKILL.md:185-192）。
漂移：沒有「答不出理由就重開」這條；有外部探針：第三輪前寫下共同前提並驗它（skills/fankeel-build/SKILL.md:528-529）、findings 不縮就換新 agent（:695-696）、五輪上限（:522）。
每件事都強制寫否決方案會撞上刻意的設計（skills/fankeel-design/SKILL.md:24；land SKILL.md:186-188）。
would flip if: 抽查發現新任務重提了前一次 land 已放棄的做法，而那句只藏在「為什麼這樣做」裡 → 改 B，把「放棄了什麼」在 scripts/record.js:49 獨立成一欄（可填「沒有」）。
作者在未讀的 52 則留言裡點名了強制工具 → 第 1 問的答案要改，pick 不變。
unread: brief 點名的路徑全部交給讀者。沒讀到的：pstack repo 本身（只讀了三份舊判決）；貼文的 52 則留言（登入牆）；skills/fankeel-build/SKILL.md 只讀了約 222-241、346-371、513-547、564-585、633、693-697；scripts/ledger.js 只 grep（列格式在 lib/ledger.js）；hooks/inject.js 與 hooks/stop.js 沒讀完；compact-window.js、ctx.js、context.js 各只讀前段。
delegated: docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md（sonnet，只讀 104-136、159、169-218）；2026-11-02-pstack-video-summary.md、2026-11-04-review-findings-pstack-compose.md（sonnet）；2026-10-12-compact-before-build.md、2026-10-21-stage-context-carry.md（sonnet）；2026-11-03-pace-workflow-vs-fankeel.md 加整個 judgements 目錄的 grep（sonnet）；docs/03-decisions/ 列目錄加兩頁（sonnet）；skills/fankeel-design/SKILL.md、skills/fankeel-plan/SKILL.md（sonnet）；skills/fankeel-build/SKILL.md、lib/ledger.js、agents/fankeel-implementer.md（sonnet）；skills/fankeel-land/SKILL.md、scripts/rejected.js、scripts/why.js、scripts/record.js、lib/plain.js（opus）；skills/fankeel-verify/SKILL.md、skills/fankeel-audit/SKILL.md、agents/fankeel-reviewer.md、agents/fankeel-verifier.md（sonnet）；agents/fankeel-brain.md、scripts/compact-window.js、scripts/context.js、scripts/ctx.js、lib/context.js（sonnet）；hooks/ 全目錄（sonnet）；docs/90-agent/todo/ 的 64 則未結案、docs/90-agent/reference/plain-language.md（sonnet）；網路查證（fankeel-researcher，sonnet）。
checklist: 1 pstack 是什麼、靠什麼強制 — answered；2 pstack 對四件事的做法 — answered；3 pstack review/compose 有無留理由 — answered（有 TSV，沒有否決替代欄）；4 fankeel 濃縮的觸發與被否決的選項 — answered；5 跨站帶什麼丟什麼 — answered；6 pace 比較與先前 Threads 判決 — answered（沒有同題判決）；7 03-decisions 格式與誰寫 — answered；8 design/plan 的 spec 與替代方案 — answered；9 build 每個 task 記什麼、上限 — answered；10 land 是否強制「否決了哪個替代」 — answered（否，只有模板提示）；11 漂移探針 — answered；12 乾淨 context 與濃縮的單位 — answered（token）；13 hooks 強制什麼 — answered；14 待辦是否已立案、白話規則 — answered（已立案）；15 網路：作者有無工具 — answered，留言未讀。cold read: 沒有派，因為 ask human 沒有題目。context.md 沒有新增，因為 pick A 沒有後續 stage。
ask human: nothing

## 白話

結論：我們做得比他完整，這次不用改 fankeel，也不用開新待辦。
他那套不是自動化，是習慣。就像廚師靠自律每做完一道菜就擦檯面；貼文和他的個人頁都沒有任何工具，只有一個 adr.md 檔。
fankeel 把同樣的事做成機關：對話裝太滿會自動濃縮，每個小任務都交給一個從檔案開工的新助手，收工沒寫「做了什麼、為什麼」程式就不收。
pstack 在中間：幾乎全是提示文字加一份決策表，沒有程式擋人。
他多出來的只有「重開後別走回被否決的路」。我們昨天已經為這件事立了待辦「濃縮｜不保留使用者糾正」，把這篇貼文補進那則的來源就夠了。
「超過 5 輪」沒有研究支持。研究說變笨跟對話裝了多少內容有關，不是聊了幾輪，所以我們量內容量是對的。

## Summary

版本：fankeel 文件 @eb7009bb5，fankeel-dist @624f1e3b8。13 個讀者都回來了，我各抽一處打開，引文全部相符；下面標「讀者引」的行我沒有親自打開。

### 三問的答案

**1. 他為什麼能「自動化」？他沒有自動化。**
研究員實際開了貼文與個人頁（research 檔 :9-10）。貼文沒有點名任何工具、hook 或 repo；個人頁只提到 adr.md 這個檔名、Google Antigravity IDE 和一套「SOP」。所以那是人照著做的紀律：人自己數輪數、人叫 AI 寫紀錄、人開新對話再貼檔案。缺口要講清楚：52 則留言被登入牆擋住，作者若在留言裡點名工具，這裡看不到。「ADR 斷路器」這個詞在研究員開過的來源裡都沒出現（research 檔 :38）；把 ADR 給 agent 當 context 是常見做法，但開過的工具（decision-cli、tessl adr-skill）都靠 agent 配合，沒有一個會擋人（:14-15、:24）。「5 輪」沒有證據：Chroma 的 context rot 研究把變差綁在輸入長度上，Laban 等人量到多輪平均掉 39% 但沒有輪數門檻（:11-12、:28）。

**2. 對應關係**（見下表）。

**3. 誰比較完整。** fankeel 在四個維度都比貼文和 pstack 完整，差別在「誰強制」：貼文靠人，pstack 靠文字，fankeel 靠 hook 與會拒收的腳本。fankeel 唯一比貼文薄的地方是「否決了什麼」這一格，而且薄得有理由（見「為什麼不是 B」）。

### 對照表

| 維度 | 貼文 | pstack | fankeel |
|---|---|---|---|
| 用什麼做的 | 習慣加一個 adr.md，沒有工具（research :9-10） | 31 個 slash skill、24 個 principle skill、2 個 agent，沒有 hooks（judgements/2026-10-18-cursor-plugins-pstack.md:130，讀者引）；「No hooks, no planning skills by design」（2026-11-04-…-compose.md:34-37，讀者引） | hook、腳本、skill 三層 |
| 丟棄被污染的工作記憶：觸發條件 | 約 5 輪，人自己數 | 沒有輪數規則；只有 session-pickup、pause-safely 兩份可選 playbook，而且是同一個聊天視窗自己跑（10-18:132、:134，讀者引） | 主 session 到 350000 token 自動濃縮（hooks/compact.ts:10）；子 agent 300000 提醒、450000 拒絕工具（lib/context.js:48-49）；每個 plan task 交給只拿 brief 的新 implementer（skills/fankeel-build/SKILL.md:225-237，讀者引）；stage agent 在乾淨 context 跑整站，但只限 profile 點名的站（agents/fankeel-brain.md:3，讀者引）。scripts、hooks、lib 裡 grep 不到任何輪數觸發 |
| spec 起點 | 人寫 .md spec | multi-phase-plan 加一支 check-plan.mjs lint，「等 operator 說 go」是文字（10-18:134，讀者引） | architectural 才寫 spec 檔（skills/fankeel-design/SKILL.md:12、:282，讀者引）；gate 沒帶 json gate 區塊就拒絕（:307，讀者引）；下一站從檔案開工，「never sees this chat」（:292-293，讀者引）；plan 的 lint 必須乾淨（skills/fankeel-plan/SKILL.md:434，讀者引） |
| 交接點把理由寫下來：格式 | 改了什麼、為什麼、否決了哪個替代，每個 feature 一筆 | show-me-your-work TSV，只增不改，由另一家族的模型審（10-18:183）；沒看到「否決的替代」欄 | land 紀錄六欄（scripts/record.js:49）；「做了什麼」「為什麼這樣做」空了就拒收（:114）；「放棄了什麼」只是模板上的提示字（skills/fankeel-land/SKILL.md:144），`problems()` 只查有沒有填、句寬、裸代號（record.js:109-121）。決策頁有 `## 決定`、`## 為什麼`、`## 放棄了什麼` 三節，docs-check 的 decision-shape 會拒收缺節的頁（land SKILL.md:189-192；lib/plain.js:138）。另有 ledger ruling 的 what／why／costs if wrong（lib/ledger.js:121-122）與判決檔 |
| 誰強制寫 | 人 | 文字 | land gate 沒有 land 紀錄就不放行（hooks/gate.js:557，讀者引）；record.js 拒收缺欄；docs-check 拒收缺節 |
| 漂移探針 | AI 答不出合理理由（AI 自述） | attack-the-premise：兩次共前提的修法都失敗就先寫下前提（10-18:176，讀者引）；interrogate 每個模型一個 reviewer（11-02:162，讀者引）；都是文字 | 沒有「答不出理由就重開」這條（skills、agents、hooks 都 grep 不到；最近的是 design rules/operate.md:14 的一句設計守則，讀者引）。有的是外部探針：reviewer 拿 diff 對 brief 與 Coverage 列查 Missing／Extra／Misunderstood（build SKILL.md:346-368，讀者引）；第三輪前寫下前兩輪共同的前提並先驗它（:528-529）；findings 不再縮小就換高一階的新 agent（:695-696）；修補最多五輪（:522）；verify 的「Could it have failed?」與突變測試（skills/fankeel-verify/SKILL.md:253、:58，讀者引） |
| 跨 session 查得回來 | 人把 adr.md 貼進新對話 | TSV 檔 | why.js 搜決策頁、判決、ask brief 與 git log，由 ask 與 survey 呼叫（scripts/why.js:4、:51，讀者引）；binding 決策列在 map，design 第 5 步會讀（land SKILL.md:181-183）；context.md 的事實會塞進每個新子 agent 的開場（lib/render.js:1026，讀者引） |
| 重開後餵什麼 | 乾淨的 spec 加決策紀錄 | 沒有對應 | 濃縮的保留清單只有 session、task、stage、plan 路徑、未回來的 agent、handoff 與 commit 路徑（hooks/compact.ts:48-57）；沒有失敗過的做法與使用者糾正。這個缺口已是待辦 docs/90-agent/todo/compact-9.md（state: ready，:4-5、:15） |

### 把名詞換成動詞，再向別的行業借

- 「重開對話」是丟棄被污染的工作記憶。借航空的「穩定進場標準」：高度到了還沒穩就重飛，條件事先訂好、量得出來，不靠機師當下的自我感覺。fankeel 的觸發（token 數、findings 不再縮小、五輪上限）屬於這一種；貼文的「AI 答不出理由」屬於自我感覺那一種。語言模型幾乎總能湊出一個聽來合理的理由，所以這支探針很少真的失敗，答得出來不代表沒漂移。
- 「ADR」是在交接點把理由寫到腦袋外面。借醫院交班的 I-PASS：交班的人寫結構化紀錄，接班的人要複述一遍。fankeel 的 handoff 檔由 hook 驗格式，design gate 前還有一個新讀者冷讀（design SKILL.md:304，讀者引），這一塊已經有。
- 「否決了哪個替代」是實驗室筆記裡的負面結果：記下走不通的路，下一班才不會重走。這是 fankeel 最薄的一格，也是 compact-9 已經在處理的事。

### 為什麼不是 B

可以借的候選只有一個：把「放棄了什麼」從「為什麼這樣做」裡拆成獨立、必填的一欄。我不建議，理由有三。

1. fankeel 明文決定過不這樣做。design 的「Not a defect」表寫著只提一個做法、沒有被否決的替代不算缺陷，因為第二個做法只是型錄（skills/fankeel-design/SKILL.md:20-24）。land 也寫明 TODO 巡邏和一批修補只留報告，因為決策桶是給決策用的（land SKILL.md:186-188）。每個任務都逼出一個被否決的方案，會逼人編稻草人。
2. 真的有選擇的任務已經有強制的那一格：決策頁的 `## 放棄了什麼`。我打開最新一頁，三節都在，放棄的做法寫得出來（docs/03-decisions/2026-11-25-pane-todo-tab.md:12、:21、:28-30）。這個目錄有 137 頁（讀者數的）。
3. 模板提示實際上有人在填。我在 docs 下數了「為什麼這樣做」這一行：195 行裡有 87 行出現放棄、改用、而不是這類字眼。這個數字很粗：關鍵詞抓得寬，也混進了兩行模板與設計稿。

貼文真正指到的缺口是另一件事：重開或濃縮之後，被否決的做法有沒有留下來。compact-9 的說明就寫著「又走回被否決的做法」（compact-9.md:4），昨天才立案。所以不開第二則；最多把這篇貼文補成 compact-9 的第二個來源，這是可做可不做的一行。

先前的判決走的是同一條線：PACE 那次只借一句話、不開 TODO（judgements/2026-11-03-pace-workflow-vs-fankeel.md:63）；pstack 那次的結論是 hook 強制的閘門正是 pstack 沒有的東西，決策日誌那一列評為「fankeel 已有」（10-18:183）；11-04 那次只借 pstack 的文字瘦身，hook 一個不動（2026-11-04-review-findings-pstack-compose.md:125-128）。judgements 目錄裡沒有任何一份談過 ADR 斷路器或 N 輪重開；11-25 那篇 Threads（pbw2049）是另一個題目。

一個巧合值得一提：fankeel 也有一個「五」，但它數的是同一個 task 修補失敗的輪數，不是聊天輪數（build SKILL.md:522）。

### 沒查到、不能當真的地方

- pstack 的事實全部來自三份舊判決的轉述，這次沒有人打開 pstack repo。舊判決記的製作者是 Cursor（cursor/plugins，commit 0148b78），沒有點名個人；「pstack 創作人怎麼說」只有使用者貼的影片摘要，判決裡註明作者不在紀錄內（11-02:153、:186，讀者引）。
- 貼文的 52 則留言沒讀到。
- 10-12 那份判決建議「plan 進 build 時不看 token 直接濃縮一次」（2026-10-12-compact-before-build.md:87）；這條後來有沒有實作，這次沒查。
- why.js 的搜尋範圍有沒有包含 land 紀錄，沒確認。這正是 would flip if 第一條的前提。
- hooks/gate.js:557、verify SKILL.md 各行、why.js 各行、budget.js 各行都是讀者引，我沒有抽查到。
- 岔出去的一點：brief 寫的 scripts/ledger.js 不是列格式所在，格式在 lib/ledger.js:115-122。

### 相關檔案

- F:\ymlab\fankeel\.fankeel\build\ask\123-threads-adr-restart-brief.md
- F:\ymlab\fankeel\.fankeel\build\ask\123-threads-adr-restart-workflow-result.json
- F:\ymlab\fankeel\.fankeel\build\research\2026-11-26-threads-adr-breaker.md
- F:\ymlab\fankeel\docs\90-agent\todo\compact-9.md
- F:\ymlab\fankeel-dist\scripts\record.js
- F:\ymlab\fankeel-dist\skills\fankeel-land\SKILL.md
- F:\ymlab\fankeel-dist\skills\fankeel-design\SKILL.md
- F:\ymlab\fankeel-dist\skills\fankeel-build\SKILL.md
- F:\ymlab\fankeel-dist\hooks\compact.ts
- F:\ymlab\fankeel-dist\lib\context.js
- F:\ymlab\fankeel-dist\lib\ledger.js
- F:\ymlab\fankeel-dist\lib\plain.js
