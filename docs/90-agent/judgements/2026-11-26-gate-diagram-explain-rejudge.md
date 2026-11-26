---
judged: 2026-11-26T10:27:29.756Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 08fa3b5a-a542-44ea-ae38-066bdefc6e04
stage: ask
human: yes
sources: toeverything/AFFiNE@a580c92f7284779a65eea282649c86e7d0b75f7d
---

# 重問：三種 AFFiNE 式的圖（白板、心智圖、Mermaid 流程圖）各在哪種 gate 幫使用者看懂——拿真實 session 套進去

## Question

record: docs/90-agent/judgements/2026-11-26-gate-diagram-explain.md

sources: toeverything/AFFiNE@a580c92f7284779a65eea282649c86e7d0b75f7d

# 重問：三種 AFFiNE 式的圖（白板、心智圖、Mermaid 流程圖）各在哪種 gate 幫使用者看懂——拿真實 session 套進去

## Question

第一份判決（上面 `record:`）的 pick：gate 的圖由程式從既有狀態自動生成 `.board`，沒有圖的 gate 由 `readGate` 擋下，顯示照 11-25 board-mermaid 設計（Mermaid＋pele），AFFiNE 只借做法；第一刀做 build gate。它問使用者「你喜歡 AFFiNE 的哪一種圖」，選項是白板手繪風、AI 心智圖、Mermaid 預覽、都不是。

使用者的回答（原話，不在任何選項裡）：「這三個有的話當然好 如果能幫助我理解是最好的」

追問時使用者選了重問，並補充（原話）：「你深度看看有什麼 到時候拿我們一些真實session去套入裡面 可能要解釋什麼流程 或是概念」

所以這次要判的是：**不是三選一，而是三種圖各自適合解釋哪一種「流程或概念」**，判準是「能不能幫使用者理解」。拿真實 session 的 gate 套進去，逐個說：這個 gate 當時要使用者懂的是什麼（一個流程？一個結構？一個拆解？一次變更？），哪一種圖最能讓他懂，圖上會有哪些塊（用那個 session 的真實內容寫出來，不是虛構），資料從哪裡由程式取得。

收斂到一個 pick：每種 gate／每種「要解釋的東西」對應哪一種圖，第一刀做哪一個，第一份判決哪幾條照留、哪幾條改。

## Options

- A. 第一份判決照舊（只用 Mermaid 流程圖），三種圖只先做一種，其他以後再說。
- B. 依「要解釋的東西」分配：流程／路線 → Mermaid 流程圖；任務拆解／概念樹 → 心智圖式（由上往下的樹，避開「太寬」）；結構與變更範圍 → 白板式的分區＋圈出變更（revision cloud）；全部仍由程式生成、同一份 `.board` 資料、同一個 server 端渲染。
- C. 其他（判官提出）。

## Background

- 第一份判決全文、比較表、gate 帶圖機制、reader 事實：`docs/90-agent/judgements/2026-11-26-gate-diagram-explain.md`（已讀過 AFFiNE 原始碼，不必重讀 AFFiNE；只有需要確認心智圖排版或手繪筆觸能不能由上往下／在 SVG 裡做時才回去看）。
- 17 個 reader 的原始結果：`C:\Users\user\.claude\projects\F--ymlab-fankeel\08fa3b5a-a542-44ea-ae38-066bdefc6e04\subagents\workflows\wf_3a2f03a6-de3\journal.jsonl`。AFFiNE 稀疏 clone 還在 `.fankeel/build/task-20261126T091533/scratch/`。
- 使用者 11-25 的標準與評語：`.fankeel/build/research/2026-11-25-diagram-decisions.md`——由上到下不撐寬、箭頭不重疊、長標籤換行、不要只有效果；excalidraw-cli 手繪被評「只是噱頭」，d2-elk／agentic-mermaid 被扣「太寬」。這次使用者說三種都要，判官要說清楚怎麼做才不踩到這兩條評語（例如手繪只當變更標記、心智圖改由上往下），或明說哪一種會踩到。
- 現行設計：`docs/90-agent/plans/2026-11-25-board-mermaid-design.md`（design-intent，未 build）。
- 零依賴、離線可畫是硬規矩（`docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:57-59`）；已 vendored `assets/station/vendor/pele.js`；自有排版在 `lib/chartroom/geometry/`、`lib/diagram/`、`lib/board.js`。
- 使用者偏好：先畫 mockup 再問設計題；設計從使用者（誰、user story、驗收）開始。

## Paths to read（真實 session，逐個套）

每個 stage 至少套一個，含 gate 報告與使用者當時的回答：

- survey：`docs/90-agent/records/task-20261126T085711/survey.md`、`survey-answer.md`（TODO 全表盤點）
- design：`docs/90-agent/records/task-20261125T124742/design.md`；`docs/90-agent/records/task-20261124T130719/design.md`
- plan：`docs/90-agent/records/task-20261125T124742/plan.md`；`docs/90-agent/records/task-20261125T080438/plan-2.md`
- build：`docs/90-agent/records/task-20261124T130719/build.md`、`build-2.md`、`build-3.md` 與各 `-answer.md`
- verify：`docs/90-agent/records/task-20261125T124742/verify.md`、`verify-answer.md`；`docs/90-agent/records/task-20261125T080438/verify-2.md`
- audit：`docs/90-agent/records/task-20261124T070856/audit.md`
- 判決類 gate（ask）：第一份判決本身，以及 `docs/90-agent/judgements/` 最近任意兩份。
- 判官可再自選 `docs/90-agent/records/task-*` 裡最難懂的一到兩個 gate（例如使用者回答在選項外、或追問過的），因為那正是「看不懂」的證據。
- 程式可取的狀態：`.fankeel/sessions/*.json`、各任務的 `progress.md`／ledger、plan index 的 Groups 表、verify 列（第一份判決 §4 已列）。

## What counts as an answer

- 一張「要解釋的東西 × 圖種」表：流程、結構、拆解、變更範圍、決定分支、證據對照……各配哪一種圖，為什麼那種最好懂。
- 至少六個真實 gate 的套用：每個寫出 gate 名、當時使用者需要懂什麼、選哪種圖、圖上的塊（用該 session 的真實字）、每塊的資料來源（程式讀哪個檔哪一欄，或「只能 agent 寫」）。在 `## Summary` 用 ```chartroom 圍欄實際畫出其中至少兩張（一張流程類、一張拆解或變更類），用 `lib/board.js` 的 `checkBoard` 驗過。
- 三種圖的可行性：在零依賴、server 端出 SVG 的限制下，心智圖式樹、白板式分區＋變更圈各要多做什麼（排版、筆觸），粗估大小；哪一種現有 `lib/chartroom` 已能畫。
- 第一份判決的哪幾條照留、哪幾條改；第一刀還是不是 build gate。
- 若有使用者才答得了的事，放 `ask human:`，選項用白話、附 pro／con；能由檔案回答的不要問。

## Answer shape

標準七欄，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文，寫給沒看過程式的使用者），然後 `## Summary`（可長）。

**這是開放題**：先把名詞換成動詞（不是「哪種圖」而是「讓使用者看懂這一步在做什麼流程、牽涉哪個概念」），再從別的領域借一到兩個做法當候選並寫明借的實務（例如：教科書的概念圖 concept map、地鐵路線圖、手術前 time-out 白板、建築 revision cloud、新聞資訊圖表的「一張圖一個重點」），借做法不是角色扮演；最後收斂到單一 `pick:`。

## Answer

pick: C 其他（以 B「照要解釋的東西分配」為底，改三處）— 一關一張圖，圖種由程式照「這一關要使用者懂的那件事」決定：走到哪與選了去哪用由上往下的流程圖，拆成哪幾塊用子項收進父框往下排的樹，動了哪裡與驗到哪裡用分區板加變更圈；三種都從同一份 `.board`、server 端出 SVG；第一刀改做 plan 關卡的拆解樹，build 關卡第二刀沿用同一棵樹加完成記號與變更圈。
why: 真實 gate 的主要需求照站別很穩定：讀過的 plan gate 都是拆解，audit、build-2、兩個 design 是變更範圍，verify 是證據加選項去向；四個 build gate 的主要需求各不相同，所以 build 不適合當第一刀。
程式拿得到資料：plan index 的 Groups 表、`depends on`、`build order:` 行（docs/90-agent/plans/2026-11-25-todo-patrol-index.md:42-57），survey 有 `parseSurvey`（hooks/pane-survey.ts:163），選項去向在 gate 的 json（docs/90-agent/records/task-20261125T124742/verify.md:97-100）。
現有 `renderBoard` 今天就畫得出三種：同一份 plan 內容，一般分層 1162px 寬，子項收進父框 700px 寬；三張實畫的板子 `checkBoard` 都是 ok、0 個問題。只有雲形變更圈還沒有，reader 估 50–80 行。
兩條評語都避得開：樹不往左右長（AFFiNE 的心智圖只有 RIGHT／LEFT／BALANCE，照搬就會太寬）；手繪筆觸只留在變更圈，因為那一圈本身就表示「這裡動過」。
抽查 18 個 reader 各一處都對得上，兩處要註記：reader 引的 layout.js:88 實際在 :83；plan-2.md:3 指的 index 檔已不在原路徑。
would flip if: design 的 mockup 上，使用者看了雲形變更圈仍說是噱頭 → 白板式只留分區、粗框與＋～－字頭，不畫雲形。
前三個帶圖的真 gate 使用者說沒幫助 → 照第一份判決的翻案條件只留路線條；pele 實測畫樹與分區比自有排版窄 → 這兩種也交給 pele。
unread: AFFiNE 原始碼除了心智圖排版與 rough 目錄以外的部分（brief 說不必重讀）；pele 沒有在 Node 實跑，它的 mindmap 往哪個方向長沒查；三張板子沒有用眼睛看成圖，只跑了 `checkBoard` 與量 SVG 尺寸；`parseSurvey` 與 `lib/plantasks.js` 的函式本體；`.fankeel/sessions/*.json` 只看兩份；land gate 沒套（brief 沒列）；五個 gate 沒有回答檔可讀（124742 的 design 與 plan、130719 的 design、080438 的 plan-2、070856 的 audit）；從別的領域借的做法來自一般知識，沒有派人上網查證。
delegated: docs/90-agent/judgements/2026-11-26-gate-diagram-explain.md（opus）；.fankeel/build/research/2026-11-25-diagram-decisions.md 與 docs/90-agent/plans/2026-11-25-board-mermaid-design.md（sonnet）；lib/board.js、lib/chartroom/core/ 的 fields、format、validate、tests/fixtures/lanes-fork.board（sonnet）；lib/chartroom/geometry/、lib/diagram/（sonnet）；assets/station/vendor/pele.js（grep）與 judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:40-80（sonnet）；第一輪的 journal.jsonl 與 scratch 裡的 AFFiNE clone（sonnet）；records/task-20261126T085711 的 survey 與回答（sonnet）；records/task-20261125T124742 的 design（sonnet）、plan 加 plan index 加各回答檔（sonnet）、verify 與回答（sonnet）；records/task-20261124T130719 的 design（sonnet）、build 三份與回答（sonnet）；records/task-20261125T080438 的 plan-2、verify-2 與回答（sonnet）；records/task-20261124T070856/audit.md（sonnet）；judgements/2026-11-26-todo-skill-injection.md 與 2026-11-26-station-desktop-replan.md（sonnet）；records/task-202611* 底下 61 個回答檔（sonnet）；.fankeel/sessions 最新兩份、lib/ledger.js、.fankeel/build/2026-11-26-todo-patrol-i-reports/progress.md、plans/2026-11-26-todo-patrol-index.md 與 j-askpage.md、lib/handoff.js（sonnet）；docs/90-agent/reference/plain-language.md、lib/judgepage.js、scripts/judge.js、lib/plain.js、lib/askhuman.js（sonnet）；冷讀只給 ask human 區塊（sonnet）。
checklist: 1 第一份判決的結論、§4、ask human — answered；2 使用者 11-25 的標準與評語 — answered；3 board-mermaid 設計涵蓋哪些形狀 — answered（與 2 同一個 reader）；4 `.board` 文法與 `checkBoard` — answered，三張板子實跑通過；5 自有排版能畫什麼、要新做什麼 — answered（行數是 reader 推估）；6 零依賴規矩與 pele — answered（Node 實跑未驗）；7 AFFiNE 心智圖方向與手繪筆觸 — answered；8 survey gate — answered；9 design gate 124742 — answered（無回答檔）；10 plan gate 124742 — answered（無回答檔）；11 verify gate 124742 — answered；12 design gate 130719 — answered（無回答檔）；13 build 三個 gate — answered；14 plan-2、verify-2 — answered（第一輪的 plan.md、verify.md 不存在，「為什麼有第二輪」沒找到）；15 audit gate — answered（無回答檔）；16 兩份判決當 ask gate — answered（第二份對使用者沒有題目）；17 最難懂的 gate — answered（80 題裡 4 題是選項外回答，沒有任何一題回「看不懂」）；18 程式可讀的狀態 — answered（build 的完成行樣本沒找到）；19 白話規則與判決頁怎麼畫圍欄 — answered（每個圍欄都會畫）；cold read: 重寫一次（冷讀把四個選項都複述對了，照它指出的四處改了用字：「第二輪」、「你現在看的這一頁」、理由與題目的關係、每一站都差不多時怎麼答）。
ask human:
  - q: 哪一站的報告你讀起來最吃力？第一張圖會先做在那一站。如果每一站都差不多，就照判官排的，先做計畫那一站。
    option: 計畫那一站（plan），報告在講一件事拆成幾組、幾個工作 (assumed)
      pro: 你下一次在計畫關卡會先看到一棵往下長的樹狀圖，一眼看出拆成幾組、誰要等誰。
      con: 動手寫程式和檢查成果那兩站，要等計畫這一站的圖上線之後才輪到。
    option: 動手寫程式那一站（build），寫到一個段落就回報做完幾個 → 第一張圖改做在動手寫程式那一站，畫哪些工作做完了、哪些還沒，並圈出動過的檔案
      pro: 你最常被問到的一站先有圖。
      con: 這一站每次要你懂的事都不一樣，圖有時會沒答到你想問的。
    option: 寫完之後逐項檢查那一站（verify） → 第一張圖改做在檢查那一站，畫驗過、沒過、沒驗三區，加上每個選項會走到哪
      pro: 你會先看到哪些還沒驗，再決定要不要往下走。
      con: 這張圖要多等一段時間才做得出來，因為驗過與否現在只寫在文章裡。
    option: 判官的判決頁，也就是判官先替你回答、再把剩下的題目留給你的那種頁面 → 第一張圖改做在判決頁，畫每個選項選了之後結論會變成什麼
      pro: 遇到開放題時，你會先看到每個選項各走到哪。
      con: 判決頁本來就有題目到選項的小圖，多出來的幫助最少。
    reason: 紀錄只記下你選了哪個選項，沒有記下你讀報告時卡在哪裡。最近 80 題有 76 題是直接選了選項，所以從紀錄分不出哪一站最吃力，只有你自己知道。

## 白話

三種圖都做，但不是三選一：每一關由程式照「這一關要你懂的那件事」自動配一張圖。
就像地鐵圖只畫站序，建築圖只把改過的地方圈起來。問「走到哪、選了會去哪」配由上往下的流程圖；問「拆成哪幾塊」配心智圖式的樹；問「這次動了哪裡、哪些驗過」配白板式的分區，改過的地方畫一圈。
我把十幾個真的關卡套進去看。計畫那一關每次都是在看「拆成幾組」，資料也最齊，所以第一張圖先做在那裡，再做動手寫程式那一關。
你扣過分的兩件事都避開了。樹不往左右長，子項收進父框往下排，同一份內容的寬度從 1162 縮到 700。手繪筆觸只用在圈出改過的地方，不當裝飾。
下面有三張用真實關卡內容畫的圖。要你回答的只有一題：哪一站的報告你讀起來最吃力。

## Summary

路徑都相對於 F:/ymlab/fankeel。標「reader」的是 reader 回報、我沒有親自開的行；標「我開過」的是抽查過的行；標「推估」的不是檔案裡的字。

### 1. 把題目從名詞換成動詞

題目不是「選哪一種圖」。題目是：讓使用者在按下選項之前看懂這一關，而每一關要他懂的只會是這幾件事之一——現在走到哪、這件事拆成哪幾塊、這次動了哪裡、哪些驗過、選了會去哪。圖種是跟著這件事走的，所以由程式決定，不由 agent 挑，也不讓使用者三選一。

### 2. 從別的領域借的做法

這一節來自一般知識，這一輪沒有派人上網查證。

- 建築圖的 revision cloud。改版時整張圖不重畫，只在改動處畫一圈雲形線，旁邊標編號，圖框的修訂表逐號寫改了什麼。借的實務：沒改的部分留著當背景，眼睛直接落在圈上；圈的意思是「這一版動過」，它是記號不是風格。
- 地鐵路線圖。丟掉實際距離，只留站序與轉乘，車廂裡的版本標出「你在這裡」。借的實務：流程圖只畫順序與分岔，固定由上往下，現在這一站加粗。
- 教科書的概念圖。最一般的概念在最上面，越往下越具體，連線上寫動詞。借的實務：樹由上往下；箭頭要寫字，同一種箭頭不能有兩個意思。
- 新聞資訊圖表的「一張圖一個重點」。借的實務：一關一張，圖的標題就是它回答的那個問題。

收斂後，前兩個是主幹（變更圈、路線加現在位置），後兩個是規則（由上往下加箭頭寫字、一關一張）。

### 3. 要解釋的東西 × 圖種

| 要解釋的東西 | 使用者心裡的問句 | 圖種 | 為什麼這種最好懂 | 資料誰給 |
|---|---|---|---|---|
| 流程／路線 | 現在走到哪、下一站是什麼 | 由上往下的流程圖（Mermaid 流程圖那一種） | 順序是一條線，直排不會寬；現在這一站加粗 | 程式：session 檔的 route、stage、moves（reader 18） |
| 決定分支 | 我選這個會發生什麼 | 同一張流程圖上的菱形與分岔；建議的走法粗線，其他虛線 | 每個選項的去向畫在線的另一頭；退回上一站的選項真的畫一條往回的線 | 程式：gate json 的 options 的 label、description（verify.md:97-100，我開過）；判決頁的 ask human 欄位 |
| 拆解 | 這件事拆成哪幾塊、各有幾個、誰等誰 | 心智圖式的樹，但由上往下：一組一個框，子項收在框裡往下排 | 包含關係用框表達、不用線，所以不寬也不密；只有等待關係才畫箭頭並寫字 | 程式：plan index 的 Groups 表、`depends on`、`build order:`（index.md:42-57，我開過）；各組 plan 的 `## Task N:`；survey 的 `parseSurvey` |
| 結構／概念 | 有哪些部分或狀態、誰允許誰 | 白板式分區（概念圖）：一區一個部分，連線寫動詞 | 概念題卡住的是「不知道有哪幾種狀態」，把狀態排出來就是答案 | 只能 agent 寫，沒有檔案列這些 |
| 變更範圍 | 這次動了哪裡、哪裡沒動 | 白板式分區加變更圈：一區一個目錄或功能區，動過的畫圈 | 沒動的留著當背景；整區都沒圈也是訊息 | 程式：`progress.md` 的 `Plan: [a..b]` 加 git diff（progress.md:2，我開過）；design.md 的 file｜change 表 |
| 證據對照 | 哪些驗過、哪些沒過、哪些沒驗 | 白板式分區：成立、不成立、沒驗三區，數字寫在區名 | 這是清點不是流程；分區讓「沒驗」那一堆不會埋在文章裡 | 一半程式（suite.json、對照表），一半是報告文章（成立與否） |
| 畫面長相 | 做出來長什麼樣 | 不是圖，是 mockup | 使用者原話「mockup給我看」（records/task-20261120T223132/survey-answer.md:79，我開過） | 現有的 mockup 規則 |

換成站別來看，取代第一份判決 §4 的表（judgements/2026-11-26-gate-diagram-explain.md:158-167，我開過）：

| gate | 圖 | 程式讀什麼 | agent 要寫什麼 |
|---|---|---|---|
| 每個 gate 共通 | 流程：路線加現在位置加選項去向 | session 檔的 route、stage；gate json 的選項 | 無 |
| survey | 樹：這輪清單分成哪幾類 | `parseSurvey` 讀 survey.md | 無（分類標題已在報告裡） |
| design | 有畫面照舊用 mockup；沒畫面用分區板加變更圈 | design.md 的 file｜change 表、任務目錄的 `.board` | 沒畫面時的架構板（照第一份判決） |
| plan | 樹：組是框、task 收在框裡、誰等誰是箭頭 | plan index 與各組 plan | 無 |
| build | plan 的那棵樹加完成記號加變更圈 | progress.md 的 groups 區塊、完成行、`Plan: [a..b]` | 無 |
| verify | 分區板三區，上面接流程的選項去向 | suite.json、對照表 | 每列的成立與否要寫成固定欄 |
| audit | 分區板加變更圈 | 發現清單行尾的「→ 已修」「→ TODO」、修正 commit 的 diff | 無（清單最好改成表格） |
| ask | 流程：每個選項選了 pick 變成什麼 | ask human 的固定欄位 | 無 |
| 概念澄清題 | 分區板（概念圖），最多 8 塊 | 沒有 | 只能 agent 寫，不強制 |

### 4. 十個真實 gate 套進去

**(1) plan 關卡，Pane TODO 分頁（records/task-20261125T080438/plan-2.md）— 已畫，第 5 節第一張**
- 當時要懂：拆解。「3 組 6 個 task」，A2 等 A1，B 與 A1 同時（plan-2.md:3-8，我開過）。
- 圖種：樹，組是框。
- 塊：根「Pane TODO 分頁＋流程表入口綁頁名：3 組 6 個 task」；框「A1 survey 讀法（2 task）」裡是「T1 survey 報告 → Survey」「T2 TODO 條目檔 → TodoEntry」；框「A2 TODO 分頁（3 task）」裡是「T1 分頁列與字」「T2 Desktop 繪製」「T3 讀報告與 TODO 檔、按鍵、pane-todo 頁」；框「B 流程表入口（1 task，與 A1 同時）」；虛線箭頭「A2 等 A1」。
- 來源：組名、task 數、誰等誰 → plan index 的 Groups 表與 `depends on` 欄（程式）；task 標題 → 各組 plan 的 `## Task N:`（程式）。
- 註記：plan-2.md:3 指的 index 檔現在不在那個路徑，所以這張圖的字取自 plan-2.md 報告。B 那個 task 的標題報告沒寫，框裡放的是它擁有的檔名。

**(2) plan 關卡，TODO 全表盤點（records/task-20261125T124742/plan.md）**
- 當時要懂：拆解加順序。12 組 32 個 task（plan.md:1，reader）；「A, B, D, E, G, H, J and L at once; then C (after A, B), F (after E), I (after G) and K (after A, B) at once」（index.md:57，我開過）。
- 圖種：樹。12 組加 32 個 task 是 44 塊，超過 11-25 設計一個 view 20 塊的上限，所以上層只畫兩個框，task 收進 `detail` view。
- 塊：框「第一波同時做」裡是 A picks、B pane、D ask、E foreign、G land、H guard、J review、L docs；框「第二波」裡是 C station、F preflight、I borrow、K match；四條寫字的箭頭：C 等 A、B；F 等 E；I 等 G；K 等 A、B。另標一塊「兩個 task 要你動手：B Task 3（Desktop 按 chip）、J Task 3（判一對規則）」（plan.md:27，reader）。
- 來源：框與箭頭全部是程式（index.md:42-57）；「要你動手」目前是報告文章，只能 agent 寫，或在 plan 的 task 上加固定標記。

**(3) survey 關卡，TODO 全表盤點 11-26（records/task-20261126T085711/survey.md）**
- 當時要懂：拆解。「這輪要做的 21 條，分三種」（survey.md:9，我開過）。
- 圖種：樹，三個框。
- 塊：框「只關閉（程式已做完）」裡是「評測不問哪裡難用」「mockup 比對沒有 script」「find 放行全碟」「閒置 agent 等重量、stage 等子逐個喚醒」；框「拍圖確認後關閉」裡是「Pane TODO 其餘畫面」「頁首大字溢出」「手機離開列 305 寬破版」；框「要動手」12 條，其中三條標「你選的」（survey.md:32-34）。
- 這張圖還要交代一件事：三類加起來是 19，報告靠一句括號補到 21（survey.md:36「第 4 條算兩條、第 8 條算兩條」）。圖上把那兩條畫成兩格，數字就對得上。
- 來源：三個標題與編號條目是 survey.md 的固定寫法，`parseSurvey`（hooks/pane-survey.ts:163）已經在讀這份報告。函式本體沒讀，所以「三類是不是已經是欄位」沒確認；reader 的判斷是分類只在文章裡。

**(4) build 關卡第二次（records/task-20261124T130719/build-2.md）**
- 當時要懂：變更範圍。這一輪補修了哪些檔。
- 圖種：分區板加變更圈。
- 塊：區「tests/」裡是「tests/resume.test.js +1/-1 — renderResume 上限 2840 改 2880」（build-2.md:6）；區「lib/」裡是「lib/probes/a11y.js — probe 跳過關著的 `<details>` 裡的控制項」（:10）、「lib/askimages.js — EXT、trackedName 從 exports 拿掉」（:7）；區「station-ui」裡是 GatePage.tsx、Mobile.css、assets/station-v2 重建（:11）；區外一塊「還沒判：11 個 tap-spacing」（build-2.md:24，reader）。
- 來源：檔名與加減行數 → git diff（程式）；每個檔「為什麼改」是報告文章，只能 agent 寫，或取 commit 訊息。

**(5) audit 關卡，worktree gc（records/task-20261124T070856/audit.md）— 已畫，第 5 節第三張**
- 當時要懂：變更範圍。「8 條發現裡 5 條是本分支造成或漏寫，3 條是之前就錯的；四頁已修好…記成 TODO」（audit.md:56，我開過）。
- 圖種：分區板加變更圈。
- 畫出來才看得到的事：沒修的 3 條全在 skills/，修了的 5 條全在 docs/。報告把原因放在最後「land skill 兩處因 33400 byte 上限沒在這裡修」（audit.md:50）。清單看不出這個分布，分區一畫就看到。
- 來源：每條的路徑與行尾的「→ 已修」「→ TODO land-19」（audit.md:34-41）是固定寫在行尾、但不是表格欄；修正 commit 32efe9058 的 diff 是程式可讀。要讓程式穩定讀，發現清單得改成表格。

**(6) verify 關卡，TODO 全表盤點（records/task-20261125T124742/verify.md）— 已畫，第 5 節第二張**
- 當時要懂：決定分支加證據。「21 of 22 範圍驗過，進 land？」四個選項各去哪（verify.md:94-100，我開過）。
- 圖種：流程圖。
- 塊：四條線上的字就是選項標籤；去向節點的字取自選項說明。「Back to Build」畫成一條回到 build 的線。
- 來源：選項標籤與說明 → gate json（程式）；「21 個對得上、1 個沒過」→ plain.result（位置程式讀得到，內容是 agent 寫的，verify.md:87）；站序 → session 檔的 route（程式）。選項對到哪一站，靠標籤的固定寫法 Go to、Back to、Stay in、暫停。

**(7) verify 關卡第二次，Pane TODO 分頁（records/task-20261125T080438/verify-2.md，以下行號為 reader）**
- 當時要懂：證據對照。哪些是這次驗過的、哪些紅是之前就有、哪些沒驗。
- 圖種：分區板三區。
- 塊：區「過」裡是「# tests 182 / # pass 182」（:50）、「walk F1: ok」「walk F2: ok」、「adversary: nothing defeated」（:72）；區「之前就紅」裡是「the index says as many pages as docs/ has — docs/ holds 39」（:55）、「the committed seen.md is current」（:56）；區「沒驗」裡是「Pane 在 live 引擎上跑過 — did not hold（沒驗）」（:68）、「沒檢查：live Pane；FANKEEL_BROWSER 沒設」（:75）。
- 來源：suite 數字 → suite.json（程式）；held 或 did not hold → 報告文章，只能 agent 寫，除非 verify 報告把結論寫成固定欄。

**(8) design 關卡（records/task-20261124T130719/design.md）**
- 當時要懂：變更範圍加結構。14 條 TODO 各動哪些檔，四個流程對到四個畫面。
- 圖種：有畫面的四個流程照舊用 mockup；其餘用分區板加變更圈。
- 塊：「F1 在手機回答 gate → GateSheet（重排）」「F2 看 survey gate 的 TODO 清單 → gate 頁加 TODO 清單區塊（新區塊）」「F3 在手機用語音 → 麥克風鈕（區塊內改狀態）」「F4 在 Pane 看本輪 TODO → tasks 分頁加本輪 TODO 區塊」（design.md:37-40，我開過）。
- 來源：流程表有一欄就叫 screens on the flow (new / merged / removed)（design.md:35），變更記號直接從這一欄來（程式）。

**(9) 判決頁（judgements/2026-11-26-todo-skill-injection.md）**
- 當時要懂：決定分支。三題，每個選項選了結論會變成什麼。
- 圖種：流程圖，pick 的順序加每題的分岔。
- 塊：「① TODO 收斂 64→55」「② 桌面版任務」「③ 注入先量後切」「④ main 不 push」（:99，reader）；分岔「關掉，每條留一行「事情發生再重開」 → TODO 收斂後的未結數從 55 條變成 42 條」（:272，我開過）。
- 來源：選項與「→」後面的後果在 ask human 的固定欄位（程式）；pick 的順序是文章。
- 註記：這份判決有兩題使用者答在選項外（:270-271）。原因是選項不互斥，他一次講了兩個再加一個觀點。這種情況圖救不了，要改的是題目。

**(10) 概念澄清題「Pane 遠端 chip 被拒時要怎麼處理？」（records/task-20261119T011018/survey-answer.md:73，我開過）**
- 使用者回：「所以如果是停下來或是ask狀態都可以嗎 還是不能 如果不能就讓它變成一個顯示是否連結的工具…」。他不知道哪幾種狀態可以遠端。
- 當時要懂：概念。session 有哪幾種狀態，哪些允許遠端。
- 圖種：白板式分區（概念圖）。三區「執行中」「停下來」「ask」，各寫可以或不行。
- 來源：沒有檔案列這些，只能 agent 寫。這是「概念」類唯一要人畫的。

另外兩個邊界：配色題使用者回「mockup給我看」，要的是畫面不是圖。Desktop 六個 tab 那題他回「六個tab之前就測試過了 可以 程式碼相同應該都一樣吧」（records/task-20261121T050038/survey-answer.md:57，reader），他要的其實是「上次測完之後動了什麼」，這是變更範圍，git 給得出。

數字要老實講：reader 用 script 數了最近 61 個回答檔的 80 題，76 題是直接選選項，4 題是選項外的文字，沒有一題回「看不懂」。所以紀錄證明不了哪一站最難懂，這是 ask human 那一題的來源。

### 5. 三張用真實內容畫的圖

三張都用 `lib/board.js` 的 `checkBoard` 驗過，結果都是 `ok: true`、0 個問題（連 warning 都沒有）。`renderBoard` 畫出來的 SVG 是 700×656、704×583、752×554。我沒有用眼睛看成圖，只確認了檢查結果與尺寸。變更圈目前用粗橘框加「～」字頭代替，因為雲形還沒做。

第一張，拆解類（plan 關卡）：

```chartroom
{"chartroom":1,"title":"plan 關卡（拆解）：Pane TODO 分頁拆成 3 組 6 個 task","root":"p"}
{"view":"p","title":"拆成哪幾塊、誰等誰","dir":"TB"}
{"node":"root","in":"p","label":"Pane TODO 分頁＋流程表入口綁頁名：3 組 6 個 task","icon":"fk:gate","to":["A1","B"]}
{"node":"A1","in":"p","shape":"frame","label":"A1 survey 讀法（2 task）","w":300,"h":120}
{"node":"A2","in":"p","shape":"frame","label":"A2 TODO 分頁（3 task）","w":300,"h":120}
{"node":"B","in":"p","shape":"frame","label":"B 流程表入口（1 task，與 A1 同時）","w":300,"h":120}
{"node":"a1t1","in":"p","frame":"A1","label":"T1 survey 報告 → Survey","icon":"fk:step"}
{"node":"a1t2","in":"p","frame":"A1","label":"T2 TODO 條目檔 → TodoEntry","icon":"fk:step"}
{"node":"a2t1","in":"p","frame":"A2","label":"T1 分頁列與字","icon":"fk:step"}
{"node":"a2t2","in":"p","frame":"A2","label":"T2 Desktop 繪製","icon":"fk:step"}
{"node":"a2t3","in":"p","frame":"A2","label":"T3 讀報告與 TODO 檔、按鍵、pane-todo 頁","icon":"fk:step"}
{"node":"bt1","in":"p","frame":"B","label":"lib/plantasks.js、tests/plantasks-flow-budget.test.js","icon":"fk:step"}
{"edge":"dep","in":"p","from":"A1","to":"A2","label":"A2 等 A1","dash":true}
```

第二張，流程類（verify 關卡）。粗框是現在這一站，粗線是建議的走法，虛線是其他選項：

```chartroom
{"chartroom":1,"title":"verify 關卡（流程）：21 of 22 範圍驗過，每個選項走到哪","root":"v"}
{"view":"v","title":"現在在哪一站、選了會去哪","dir":"TB"}
{"node":"build","in":"v","label":"build：22 個有 ledger 範圍的 task","icon":"fk:step","to":["verify"]}
{"node":"verify","in":"v","label":"verify（現在這一站）：21 個的程式與測試都對得上，1 個沒過","icon":"fk:gate","strokeWidth":3,"to":["q"]}
{"node":"q","in":"v","shape":"diamond","label":"21 of 22 範圍驗過，進 land？"}
{"node":"wait","in":"v","label":"等 28889-28897 的 fixture 起來，補 render ship 證明","icon":"fk:external"}
{"node":"pause","in":"v","label":"停在 verify，回來看 verify.md 的清單","icon":"fk:store"}
{"node":"land","in":"v","label":"land：跑整套 suite，紅了就停","icon":"fk:step"}
{"edge":"e1","in":"v","from":"q","to":"land","label":"Go to Land (Recommended)","strokeWidth":3}
{"edge":"e2","in":"v","from":"q","to":"build","label":"Back to Build：補壓縮量測紀錄檔","dash":true}
{"edge":"e3","in":"v","from":"q","to":"wait","label":"Stay in Verify","dash":true}
{"edge":"e4","in":"v","from":"q","to":"pause","label":"暫停 Verify","dash":true}
{"edge":"e5","in":"v","from":"wait","to":"land","label":"再進 land"}
```

第三張，變更類（audit 關卡）。粗橘框加「～」是這一輪改過的：

```chartroom
{"chartroom":1,"title":"audit 關卡（變更範圍）：8 條發現，哪裡修了、哪裡記成 TODO","root":"a"}
{"view":"a","title":"這次動了哪裡、哪裡沒動","dir":"TB"}
{"node":"docs","in":"a","shape":"frame","label":"docs/：5 條已修，commit 32efe9058","w":340,"h":120}
{"node":"skills","in":"a","shape":"frame","label":"skills/：3 條沒在這裡修，記成 TODO","w":340,"h":120}
{"node":"d1","in":"a","frame":"docs","label":"～ reference/profile-keys.md:62（本分支造成）","stroke":"#c2410c","strokeWidth":3}
{"node":"d2","in":"a","frame":"docs","label":"～ 02-architecture/pipeline.md:1286（本分支造成）","stroke":"#c2410c","strokeWidth":3}
{"node":"d3","in":"a","frame":"docs","label":"～ reference/registry.md:966（漏寫）","stroke":"#c2410c","strokeWidth":3}
{"node":"d4","in":"a","frame":"docs","label":"～ 02-architecture/pipeline.md:1290（舊錯）","stroke":"#c2410c","strokeWidth":3}
{"node":"d5","in":"a","frame":"docs","label":"～ reference/rationale-audit.md:57（舊錯）","stroke":"#c2410c","strokeWidth":3}
{"node":"s1","in":"a","frame":"skills","label":"fankeel-land/SKILL.md:489 → TODO land-19（本分支造成）"}
{"node":"s2","in":"a","frame":"skills","label":"fankeel-land/SKILL.md:462-463 → TODO land-20（漏寫）"}
{"node":"s3","in":"a","frame":"skills","label":"fankeel-audit/SKILL.md:88-92 → TODO audit-14（舊的漏寫）"}
```

「太寬」的實測：第一張的同一份內容，我另外用一般的分層畫法跑了一次（組和 task 都是普通方塊、全用線連）。10 塊就寬到 1162px，因為 6 個 task 排成一橫排。把 task 收進組的框裡之後是 700px。兩種畫法 `checkBoard` 都過，差別只在寬度。

判決頁會把這三個圍欄都畫出來：lib/judgepage.js:371 用全域比對找每一個 chartroom 圍欄，一個圍欄呼叫一次 `renderBoard`（:375，我開過）。

### 6. 三種圖的可行性（零依賴、server 端出 SVG）

| 圖種 | 現在已有 | 要新做 | 粗估 |
|---|---|---|---|
| 流程圖 | 由上往下的分層與直角繞線（lib/chartroom/geometry/layout.js:277、route.js:1，reader）；菱形、虛線、粗線；`renderBoard` 經 `toSVG` 出純字串，不碰 DOM（lib/board.js:98-103、geometry/svg.js:11，reader） | 沒有。「現在這一站」先用粗框 | 排版 0 行 |
| 心智圖式的樹 | 框，以及框內子項自動換列（layout.js:83-99，我開過） | 框的 w、h 現在是必填（lib/chartroom/core/validate.js:24，我開過），生成器要自己給；手機單欄需要「一層太多就換列」的上限 | 0 行就能畫到 700 寬；單欄上限 reader 估 60–100 行（推估） |
| 分區板加變更圈 | 框就是區；粗框可當記號 | `.board` 沒有變更欄位（reader），要加 11-25 設計已定的 `change: new｜changed｜removed`；雲形圈是一條扇貝形路徑 | 雲形 reader 估 50–80 行（推估） |

不搬的東西：
- AFFiNE 的手繪筆觸是一份 rough.js 式的程式，1657 行，主路徑走 canvas（reader）。只為了一圈雲形，自己寫 50–80 行就夠。
- AFFiNE 的心智圖排版只有 RIGHT、LEFT、BALANCE 三種（scratch 裡的 gfx/mindmap/src/view/layout.ts:194-198，我開過），沒有由上往下，而且綁它自己的資料層。借的只有做法：巢狀清單變成樹。fankeel 的 plan index 本來就是這種巢狀資料。

pele 的現況（reader）：1.10.0、MIT、709,352 bytes；解析 flowchart、subgraph、classDef、mindmap；文字寬度靠 canvas，沒有就退回估算；lib/ 與 scripts/ 目前沒有任何地方載入它。在 Node 裡實跑這一輪沒驗，pele 的 mindmap 往哪個方向長也沒查。

零依賴規矩的出處更正：brief 寫 :57-59，實際那句在 judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:58「零依賴是硬規矩」（我開過）。

### 7. 兩條評語怎麼避開

使用者 11-25 的原話在 .fankeel/build/research/2026-11-25-diagram-decisions.md（我開過）：excalidraw-cli「只是噱頭」（:16），整理成標準是「好看但只是效果的不要」（:23）；agentic-mermaid「有點太寬」、d2-elk「一樣太寬，不好閱讀」（:13-14），標準是「由上到下，寬度不能撐開」（:20）。

- 手繪。被扣的是「只有效果」。所以手繪筆觸只用在一個地方：圈出這一輪動過的東西。那一圈有意思，拿掉它圖就少一個訊息。其他線條一律是普通直線。如果使用者在 mockup 上看了仍覺得是噱頭，就退回粗框加＋～－字頭，資訊不會少。
- 太寬。心智圖照 AFFiNE 的畫法會踩到，因為它只往左右長。所以樹改成由上往下、子項收進父框，實測 1162 變 700。700 在手機上仍然偏寬，手機要單欄，這是上表「單欄上限」那一項要做的事。
- 還有一條沒被問到但相關：自有排版當時被扣的是「箭頭太密，不知道到哪裡」（:12）。樹與分區板用框表達包含關係，箭頭很少，剛好避開它的弱點。箭頭多的流程圖才是 Mermaid 加 pele 的強項。

### 8. 第一份判決哪幾條照留、哪幾條改

照留：
1. 圖由程式從既有狀態生成，agent 不多寫（:160-167、:171）。
2. `readGate` 加 `at: 'board'`，生不出圖或 `checkBoard` 不過的 gate 擋下（:172-174）。
3. 先用現有的 `renderBoard` 畫；板子是資料，畫法之後可以換（:219、:227）。
4. AFFiNE 只借做法，不搬程式。
5. 手機 /m 加一張唯讀 SVG（:179）。
6. 翻案條件：前三個帶圖的真 gate 沒幫助，就只留路線條。現在三種圖各自套用這一條。
7. 動手前先畫 mockup 再問（:233）。

改：
1. 「只做 Mermaid 流程圖一種」改成三種，照第 3 節的表分配。
2. 「顯示全交給 Mermaid 加 pele」改成：箭頭多的流程圖等 11-25 設計落地後交給它；樹與分區板先留在自有排版。落地時拿第 5 節這三張各跑一次 pele，哪個窄用哪個。
3. §4 的表換成第 3 節的站別表。survey 不再「只有路線條」；verify 多一個報告格式要求（成立與否寫成固定欄）；audit 的發現清單最好改成表格。
4. 第一刀從 build gate 改成 plan gate（見下一節）。
5. 新增「一關一張，標題就是這張圖回答的問題」。
6. 新增概念澄清題可以由 agent 寫一張最多 8 塊的小板，不強制，因為程式分不出哪一題是概念題。
7. 新增變更欄位與雲形變更圈。

### 9. 第一刀為什麼從 build 改成 plan

第一份判決選 build 的理由是「build 的 answer 檔最多…狀態全在磁碟上」（:223）。套完真實 gate 之後有三個相反的事實：
- 讀到的四個 build gate，主要要懂的事各不相同：進度、變更範圍、帶著風險要不要往下、數字清點（reader 的判斷，推估）。一張固定的圖很容易答非所問，最先觸發翻案條件的會是它。
- plan gate 每次都是同一件事：幾組、幾個 task、誰等誰。資料全在表格裡（index.md:42-57）。
- build 的圖就是 plan 的那棵樹加上完成記號與變更圈。先做 plan，build 是接著加兩樣東西；先做 build，還是得先讀 plan index。reader 也沒找到 progress.md 完成行的樣本，build 的資料比 plan 少確認一項。

順序：第一刀 plan gate 的樹（心智圖式），上面帶路線條（流程式的最小版）。第二刀 build gate 沿用同一棵樹，加完成記號與變更圈（白板式）。第三刀 verify、audit 的分區板與 ask 的選項去向。兩刀之後三種圖都在真 gate 上出現過。

第一刀的驗收，改寫自第一份判決 :229-232：
1. 一個真的 plan gate，agent 沒寫任何 `.board`，站台 gate 頁有一棵樹：框數等於 Groups 表的列數，每個框裡的塊數等於該組 plan 的 `## Task N:` 數，`depends on` 每一格對一條寫字的箭頭。
2. 刪掉生成的板子再跑 gate-check，exit 1 且 `at: board`。
3. 拿 2026-11-25-todo-patrol-index.md（12 組）當固定輸入，`checkBoard` ok，上層 view 不超過 20 塊，SVG 寬度不超過訂好的上限。
4. 終端在問題上方印出一行路線條。
動手前的 mockup：三種圖各一張真實 gate，第 5 節的三張可以當起點；雲形圈要不要手繪筆觸，在 mockup 上給使用者看，不用文字問。

如果使用者在 ask human 選了別站，第一刀就換站，其餘不變。

### 10. reader 找到什麼、抽查結果、沒查到的

- 18 個 reader 全部有回，沒有空的。第一次送出時命令列超過長度被截斷，沒有任何東西執行；改用產生器重送，原本 19 行的清單裡第 2、3 行併給同一個 reader。
- 抽查每個 reader 一處，內容都對得上。兩處註記：reader 把框內換列引在 layout.js:88，實際在 :83-99；plan-2.md:3 指的 docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-index.md 現在不存在。
- 第一份判決的 reader（opus）確認：判決沒有直接否決手繪或心智圖，只在選項的 con 裡引了使用者 11-25 的評語；判決裡沒有任何工作量估計。
- 11-25 設計的 reader 確認：設計只涵蓋流程圖一種，框與 lane 變 subgraph，`change` 變＋～－字頭加 classDef；沒有樹，沒有手機上 SVG 寬度的規則，也沒有任何檢查在管箭頭重疊與寬度。
- 程式狀態的 reader 確認：session 檔有 route、stage、moves、inflight，沒有 ledger；`branch.base` 是分支名不是 commit；base 到 head 的範圍在 progress.md 的 `Plan: [a..b]`。任務目錄裡找不到任何真的 `.board`，現在只有 design 的 agent 會寫。
- 規則的 reader 更正了一個前提：`judge.js record` 不會回傳 A–H 代號，它是遇到選項代號就整份拒收。ask human 區塊已照這個寫。
- 已記進 context.md 的四個事實：框內換列與 1162 對 700 的實測（layout.js:83）、框必填 w 與 h 且沒有變更欄位（validate.js:24）、plan index 的欄位（index.md:42）、判決頁每個圍欄都畫（judgepage.js:371）。

相關檔案（絕對路徑）：
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-gate-diagram-explain.md
- F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-diagram-decisions.md
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-25-board-mermaid-design.md
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-25-todo-patrol-index.md
- F:/ymlab/fankeel/lib/board.js
- F:/ymlab/fankeel/lib/chartroom/geometry/layout.js
- F:/ymlab/fankeel/lib/chartroom/core/validate.js
- F:/ymlab/fankeel/lib/judgepage.js
- F:/ymlab/fankeel/hooks/pane-survey.ts
- F:/ymlab/fankeel/.fankeel/build/task-20261126T091533/context.md

## 人類的回答

answered: 2026-11-26T10:30:37.955Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 哪一站的報告你讀起來最吃力？第一張圖會先做在那一站。如果每一站都差不多，就照判官排的，先做計畫那一站。 | 計畫那一站（plan），報告在講一件事拆成幾組、幾個工作 | 計畫那一站（plan），報告在講一件事拆成幾組、幾個工作 | 照 pick: |
decision: 照 pick:

