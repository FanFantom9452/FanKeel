---
judged: 2026-11-29T09:29:07.973Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# design 站「Cut whatever the stated ask does not require. Reach for what is here before adding anything.」刪、改寫或留？

## Question

design 站「Cut whatever the stated ask does not require. Reach for what is here before adding anything.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:264，design 站本站規則。design 不是受控站，每輪注入主 session（design 本站目前 1606/1750 bytes）。這句約 101 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：skills/fankeel-design/SKILL.md:72-83（Cut ruthlessly 與六級階梯）；SKILL.md:26 的 Not a defect 表引用這句與 `lib/stages.js:266`（行號已舊）。
- skills/registry.json:19 的 Done when 要求 `costliest:` 行，但 design 輸出模板（lib/stages.js:275-285）沒有 `costliest:` 格。
- enforcement.md:39 design.1：none — prose only。
- 候選改寫：把這句換成模板一格 `costliest: <part> — without it the user <sees or does what instead>`（skill 第 2 步原文），讓「砍掉沒要求的」變成每次都要寫出來、看得到的一行。
- 要從語料查：design 站的 session 裡，方案是否常加了沒被要求的東西、被使用者砍；design 回報有沒有寫 `costliest:` 行；design skill 有沒有被讀。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-design/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-500.tsv

## Answer

pick: 改寫 — 刪掉 lib/stages.js:264 整句，在 design 輸出模板加一格 `costliest: <part> — without it the user <sees or does what instead>`（69 bytes；每輪淨少 25 bytes，1606 → 1581，上限 1750）
why: 語料 287 個主 session（不足 500）裡，這句在 97 個 session、952 個 design 輪的 context 中；使用者因「提了沒要求的東西」而砍的只有 1 個 session 的 2 句（48329a6a:498、:749），要求多做的約 62 句，看不出這句在擋什麼。
  不能直接刪：第二載體 design skill 在 97 個 design session 只被載入 42 個（gate 前 36 個），55 個從沒讀。
  skill 與 registry 要求的 `costliest:` 行，11-27 之後 5 個獨立 design session 的回報 0 個有寫，因為每輪注入的模板沒有這格。
  換成模板一格後每份回報都看得到這行，gate 解析器可以認它，還省 25 bytes。
  沒有測試引用這句；eval 沒有任何 grader 對應它，前後跑 eval 只能證明骨架沒壞。
would flip if: 對 11-27 以前的 91 個 design session 補查，找到多筆「模型引用這句後真的砍掉東西」→ 改成「留這句並加這一格」（約 1676/1750，仍在上限內）。
  lib/gatereport.js 不能只加一個標籤就接受新行（我只看了 :44）→ 先留，這格另案處理。
unread: nothing（brief 點名的四個路徑都有人讀；沒查到的範圍列在 Summary 最後一段）
delegated: worktree lib/stages.js、lib/render.js、tests/、evals/、.fankeel/profile.json — code（sonnet）
  worktree skills/fankeel-design/SKILL.md、skills/registry.json、docs/90-agent/reference/enforcement.md、git log、四份 related 判決、design.md、survey.md — skill-judgements（sonnet）
  corpus-500.tsv 的 287 個 jsonl 與 corpus-subagents.tsv 的 7898 個 — counts（sonnet）
  corpus-500.tsv 中 mtime 在 11-27 之後的 11 個 session、.fankeel/build/*/design.md 153 份、docs/90-agent/records 的 design 92 份 — authored（sonnet）
  corpus-500.tsv id 開頭 0-7 的 144 個 — cuts-0-7（opus）；id 開頭 8-f 的 143 個 — cuts-8-f（opus）
checklist: 1 vague-common.md 共通背景 — answered（自己讀）
  2 stages.js:264 原文、design 規則與模板 — answered
  3 模板算不算進 1750、三種做法各幾 bytes — answered
  4 skill 是否帶這句兩半、costliest 原文 — answered
  5 costliest 有沒有程式或測試在查 — answered（沒有）；誰讀 registry 的 Done when — not answered
  6 這句與 costliest 何時為何加入 — answered
  7 enforcement.md:39 — answered
  8 四份判決、design.md、survey.md 對這句的說法 — answered（四份都沒點名這句）
  9 這句在 context 的 session 數與輪數 — answered
  10 回報有沒有寫 costliest — answered，但樣本只有 11-27 之後 5 個 session
  11 design skill 被讀到幾次 — answered
  12 使用者砍掉沒要求的東西（id 0-7）— answered
  13 同上（id 8-f）— answered
  14 模型引用或照這句做事的痕跡 — 部分：只查了 11-27 之後 5 個 session，之前 91 個沒查
  15 哪些測試釘住這句、eval 有無 grader — 部分：scripts/docs-check.js 與 scripts/ledger.js 的命中沒讀
  spot-check：6 位 reader 各查一處，全部相符
  cold read: 不適用（ask human: nothing，沒有題目可讀）
ask human: nothing

## 白話

建議改寫：把這句口號拿掉，換成設計回報裡固定要填的一格「最貴的部分是什麼、不做的話你會看到什麼」。
就像裝潢報價：與其在牆上貼「不要多做」，不如規定報價單一定有一行寫「最貴的一項是哪個、不做會怎樣」，由你當場決定。
語料只有 287 個 session，不足 500。其中 97 個進過設計站，這句都在場。你因為「多做了沒要求的東西」而砍的只有 1 個 session 的 2 句話，要求多做的反而約 62 句，看不出這句口號在擋什麼。
不能直接刪：設計技能檔有同樣內容，但 97 個裡只有 42 個讀了它。
技能檔要求的那一行，11-27 之後 5 個 session 的回報一次都沒出現，因為模板沒有這格。
改完每輪少 25 bytes（1606 → 1581，上限 1750）。

## Summary

### 語料範圍

- 主 session 用了 287 個（2026-10-11 到 11-29），不足使用者要求的 500 個；這台機器上只有這麼多。
- 子 agent transcript 7898 個只做了這句的字串計數，沒有逐檔讀。
- 三位語料 reader 對「design session」的定義略有不同，分母因此是 97 或 94–95，下面逐項標明。

### 規則在 context 的次數（counts）

- 這句出現在 97 個主 session 的 hook 注入裡，共 952 個 design 輪。沒有任何一個檔案是「只在工具結果裡出現」。
- 專案分布：fankeel 58、SBIR-ProjectWorkspace 32、fankeel worktree 3、Jussay-ASR 2、fork-Quick-IME 1、claude-kit 1。
- 措辭改過一次：a1f9b8b88（10-29）把後半句從 `Reach for what is already here before adding anything new.` 縮成現在的樣子。舊措辭 56 個 session（10-14 到 10-28），新措辭 41 個（10-30 到 11-29）。前半句從 a2930da39（08-21）起沒變。
- 子 agent 語料有 53 個檔含這句（reader 13、brain 13、implementer 10、reviewer 9、judge 3、general-purpose 3、mockup 2），多半是 brief 引用或讀 stages.js，不是 design 輪。
- Spot-check：47bc7b65 第 334 行確實是 `hook_additional_context`，表頭 `FANKEEL ACTIVE — … @ design  (2 of 7)`。相符。

### 違反或被糾正的次數（cuts-0-7、cuts-8-f，兩位都是 opus）

| 半邊 | design session | 讀過的使用者訊息 | 真的超出要求而被砍 | 要求多做 |
|---|---|---|---|---|
| id 0-7 | 50（49 個不重複） | 約 222 則，全讀 | 2 則，同一個 session | 約 38 |
| id 8-f | 45 | 204 則全讀；另 337 則純選 Recommended 沒讀 | 0 則已做進設計的；2 則是設計自己列成選項、使用者沒勾 | 約 24 |

- 最清楚的一案：48329a6a:498（11-27，SBIR）「維持原本的 我主要是要修改 FSC 下拉選單的部分」。要求是前端微調，設計畫了四個方向並推薦整頁重排。同 session :749「FSG 不要特別寫好不好 不然整體視覺上太混亂了」。這個 session 在 97 個清單裡，所以這句當時在 context。
- 8553caae:224（11-03，SBIR）是設計自己把加項列在「還有哪些要一起納入？（這些會加重範圍）」下面，使用者只勾了一項。這是把範圍交給使用者決定，不算違反。
- 「用現成的」只有一案而且邊緣：4db9cc71:384「我們不是把資料夾Link好了嗎 怎麼會沒有」，一部分是資料查錯。
- 其餘幾案是畫面太密、內容重複（33a02218:762、47bc7b65:549、:2996、:3072），屬呈現，不是範圍。
- 「沒叫你」「多餘」在 8-f 半邊 541 則訊息裡出現 0 次。
- 要求多做的例子：9f66b885:930「怎麼不修 順便修啊」、d2a48637:1120「這兩個都要做」、59c296b4:552「三個一起設計」、47bc7b65:2396「全部一起改」。
- Spot-check：48329a6a 第 498 行與 8553caae 第 224 行的原文都和 reader 引的一致。

分母對不上的地方：cuts 兩位用表頭判定，合計 94–95 個；counts 用「注入文字含這句」判定，得 97 個。我對過 id 清單，4db9cc71、8553caae、c7486226 三個不在 97 個裡。這三個 session 表頭是 design，但主 session 的注入裡可能沒有這句（例如當時 design 由 brain 代跑），所以上面 8553caae 與 4db9cc71 兩案不能算「這句在場仍違反」。

### 第二載體有沒有被讀到（counts、skill-judgements）

- skill 確實帶著這句的兩半：skills/fankeel-design/SKILL.md:72-74 的 Cut ruthlessly，:78 第 1 階 `It need not exist — the ask does not require it`，:79 第 2 階 `It is already in this repository`。Spot-check 相符。
- 但 97 個 design session 只有 42 個載入過 design skill（Skill 工具 24、Read 18）；55 個（57%）從沒載入。
- 42 個裡，33 個在第一個 design 輪之前，3 個在 gate 之前，6 個在 gate 之後才讀。也就是設計回報出來前讀到的只有 36 個。「回報前後」用第一個 design 輪後的第一次 AskUserQuestion 當代理。
- 這發生在 lib/stages.js:268 `Read the fankeel-design skill on entry` 每輪都注入的情況下。
- 所以「刪掉、靠 skill」等於約六成 design session 失去這條。這和 2026-11-26-todo-skill-injection.md:207「21 次探測 20 次漏掉只寫在 skill 的規則」方向一致。

### 模型引用或照做的痕跡（authored）

- 只查了 11-27 之後有 design 輪的 6 個 session，扣掉本任務自己（728e91cb）剩 5 個：7f59036c、57db84e3、868c2de0、ee8818a3、48329a6a。
- 引用或改述這句、或階梯的：0 個。最接近的是 868c2de0:1111「金標不必重建」，沒有引用這句。
- 11-27 之前的 91 個 design session 沒有做這項搜尋。這是我第一輪發問時把範圍寫窄造成的缺口。

### `costliest:` 行有沒有寫（authored、skill-judgements）

- `costliest` 在 7f8dccb8d（11-27，「design names its costliest part at the gate」）進 skill，定義在 SKILL.md:66-70；skills/registry.json:19 的 Done when 要求這行「on screen」。
- lib/stages.js 從來沒有這個字（`git log -S costliest -- lib/stages.js` 無結果），模板 :274-286 沒有這格。Spot-check 相符。
- 聊天裡的設計回報：5 個獨立 session 裡 0 個有這行。Spot-check：ee8818a3 第 379 行的回報照模板寫了做法、檔案表、怎麼算完成、和 map 有無衝突、還沒驗過、spec，沒有 costliest。
- 磁碟上的 design.md：11-27 之後 6 份有 4 份帶這行（例：.fankeel/build/task-20261128T145612/design.md:19，已查證）；11-27 之前 147 份 0 份。
- 這 4 份 design.md 是哪些 session 寫的，reader 沒對上；我也沒查。能確定的只有：使用者在 gate 看到的回報沒有這行，而 skill 寫的是「The user answers it at the gate, not you」。

### 程式與 bytes（code）

- 這句是 lib/stages.js:264，字串 92 bytes，注入後佔 97 bytes。brief 寫的約 101 是估值。
- 模板算進本站上限：lib/render.js:895 `STAGE_CAP = 1750`，:919 取 ALWAYS 之後的全部。

| 做法 | 有 mockup | 沒 mockup |
|---|---|---|
| 現況 | 1606 | 1444 |
| 刪這句 | 1509 | 1347 |
| 換成 costliest 一格 | 1581 | 1419 |
| 留這句並加一格（我推算，沒量） | 約 1676 | 約 1514 |

- 沒有測試引用這句。我另外 grep 了 worktree 的 tests/，`Cut whatever` 與 `Reach for what` 都是 0 筆。
- tests/stages.test.js 釘了 design 模板的部分行（:690、:706 的 `spec:`，:791-794）。
- lib/gatereport.js:44 的 design 標籤表只有 `proves it done`、`against the map`、`unverified`、`spec`。新增一格要在這裡加一個標籤，tests/gatereport.test.js:287 要跟著改。
- design 不是受控站（.fankeel/profile.json 的 `stage.agents` 是 survey、build、verify），所以這句每輪進主 session。
- eval：evals/ 沒有 design 站的 case，沒有 grader 會注意到少了 `costliest:` 或設計做太多。

### 先前判決（skill-judgements）

- 四份 related 判決都沒有點名這句或 design.1。
- 2026-11-29-inject-cut-or-segment.md:25 把「砍掉沒要求的」列為該搬進 skill 或模板的模糊原則；:147 列的「不能直接刪」清單不含這句。
- 2026-11-29-inject-regression-eval.md:154：eval 只是骨架檢查。
- 本任務 design.md:15 的 B 列已經打算把這句改寫成模板的 `costliest:` 格。
- 7f8dccb8d 的 commit 訊息提到「judgement 124」是加 costliest 的理由；那一頁我沒有打開，路徑未知。

### 三個選項怎麼比

- 刪：省 97 bytes，但第二載體在回報前只被讀到 36/97。沒有任何檢查能發現它不見了。
- 留：不動也不超上限。但這句沒有判準、沒有東西查它；語料裡看不到它被違反，也看不到它被引用。已經量到的缺口（gate 上沒有 costliest 行）它補不了。
- 改寫：把「砍掉沒要求的」變成每份回報都要寫出來的一行，由使用者在 gate 決定。這和語料方向一致：使用者要求多做（約 62）遠多於砍（1 個 session），範圍該由使用者在看得到的一行上決定，而不是模型自己默默縮或加。

後半句「Reach for what is here before adding anything」換掉後沒有每輪的對應句。我判斷可以接受：語料裡只有一個邊緣案例；檔案表的 change 欄本來就會顯示「新增」；模板的 `against the map:` 格逼模型先看現有的東西。另外 fankeel-implementer 的代理說明寫著「reusing what the repository already has」，但我只看到派工清單上的描述，沒有打開代理檔確認。

### 改寫要一起動的地方

1. lib/stages.js:264 刪除；模板加一行 `costliest: <part> — without it the user <sees or does what instead>`，文字和 SKILL.md:66 一字不差。建議放在檔案表之後、`proves it done:` 之前；位置不影響 bytes。
2. lib/gatereport.js:44 的 design 標籤表加 `costliest`，tests/gatereport.test.js:287 與 tests/stages.test.js 的模板斷言跟著改。
3. docs/90-agent/reference/enforcement.md:39 的 design.1 列改成指向模板這格。
4. skills/fankeel-design/SKILL.md:26 的 Not a defect 表目前引用這句和過期的 `lib/stages.js:266`，要改指向。
5. docs/90-agent/reports/inject-segment-measure.md:22 也引用這句，會變舊。
6. 前後各跑一次 eval 仍照任務規定做，但它對這條規則沒有鑑別力，結果「same-or-better」不能當成這次改寫安全的證據。

### 沒查到或沒查的

- 11-27 之前 91 個 design session 有沒有模型引用這句的痕跡：沒搜。
- 8-f 半邊 337 則純選 Recommended 的回答：沒讀（接受提案不會是砍）。
- 5 個沒寫 costliest 行的 session 是否讀過 design skill：沒查。
- lib/gatereport.js 除 :44 以外的解析邏輯：沒讀，加一個標籤是否就夠是推測。
- tests/enforcement.test.js 是否會動態比對 enforcement.md 的列與 stages.js 的規則：沒讀；reader 只確認沒有測試直接引用這句。
- scripts/docs-check.js 與 scripts/ledger.js 對 `costliest`、`unverified` 的命中：沒讀。
- 誰讀 registry 的 Done when、拿來做什麼：沒回答到。
- 「留這句並加一格」的 1676 是我用 1606 + 70 推算的，沒有實測。

### 已寫進 context.md 的事實

三筆（第 29–31 筆）：模板沒有 costliest 格與三種做法的 bytes（lib/stages.js:264）；gate 解析器的 design 標籤表（lib/gatereport.js:44）；語料的 97／952／42／0-of-5 數字（skills/fankeel-design/SKILL.md:66）。檔案在 F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/context.md。

### 過程中的一件事

fanout 的第一版 reader 提示寫了 10 位、約 35 KB，Bash 指令在這台機器上會被截斷（三次都是引號配不上的錯誤），所以改成 6 位、每位先讀 brief 與 vague-common.md 的短提示。工作流程檔是 F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/workflow-ask-7.js。
