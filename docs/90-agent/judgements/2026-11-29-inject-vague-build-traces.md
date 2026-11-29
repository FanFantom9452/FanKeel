---
judged: 2026-11-29T09:22:45.057Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# build 站「Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your o…

## Question

build 站「Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your own change orphaned.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:319，build 站本站規則。build 是受控站：這句只進 fankeel-brain 的 brief，不在主 session 每輪注入。約 128 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：skills/fankeel-build/SKILL.md:222（implementer brief 的規則原文）、:366（reviewer 模板的 `Extra:` 檢查）；SKILL.md:28 Not a defect 表引用 `lib/stages.js:323`；agents/fankeel-implementer.md（看有沒有同義句）。
- 釘它的測試：tests/stages.test.js:96。enforcement.md:56 build.3：none — prose only。
- 要從語料查（子 agent 語料為主）：build reviewer 回報裡 `Extra:`（改了沒被要求的鄰近程式）出現幾次；implementer 有沒有留下自己造成的孤兒；brain brief 裡這句在不在、brain 有沒有把它轉進 implementer brief。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-build/SKILL.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/agents/fankeel-implementer.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-subagents.tsv

## Answer

pick: 刪 — 把 lib/stages.js:319 整句拿掉，靠 fankeel-build SKILL.md:220-223 與 reviewer 模板的 `Extra:`；同一個 commit 把 tests/stages.test.js:94-98 改去釘 skill 裡那一句。
why: 語料用了全部 287 個主 session（不足 500）與 7898 份子 agent transcript。R 在 527 次 build brain 的啟動 hook 裡出現 526 次，但其中 521 次 brain 也讀了 fankeel-build SKILL.md（515 次整檔），那裡有更完整的同一句，所以對 brain 是重複。
  寫程式的 implementer 幾乎收不到 R：1905 次派工，啟動 hook 帶 R 0 次，派工訊息帶到同義字 64 次（3.4%）；scripts/ledger.js:163-172 的 brief FOOTER 六條沒有這三件事。
  違反很少，而且是 reviewer 抓到的：逐任務審查 758 次，`Extra:` 指出東西 5 次（0.7%）；2620 份結案報告裡孤兒 3 次（0.1%）；287 個主 session 使用者為「多改」糾正 0 次；2432 份 transcript 引用 R 原文 0 次。
  沒有東西檢查這句（enforcement build.3 是 none），eval 也沒有對應的 grader，前後 eval 量不出差別，只能靠語料判斷。
  抽查更正兩處：reader 說派工「0/1902 帶 R」，它舉的三個「沒有」的例子有兩個其實寫著 `every changed line traces to the brief; no adjacent cleanup`，我重數是 64/1905；另一位把 lib/plantasks.js:566-568 說成 plan reviewer，那一段其實是逐任務 build reviewer 的 brief。
would flip if: build 改回由主 session 自己跑成為常態 → 留（R 被 hook 注入的 44 個主 session 只有 30 個讀過 build skill；10-19 之後這種 session 只剩 7 個）。
  刪後 `Extra:` 或孤兒比率明顯高過 0.7%／0.1% → 在 reviewer 模板加一行孤兒檢查，不是把注入句補回來。
unread: nothing
delegated: F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js（sonnet）；同 worktree 的 lib/render.js、tests/stages.test.js、tests/pipeline-doc.test.js、tests/enforcement.test.js、docs/90-agent/reference/enforcement.md、docs/02-architecture/pipeline.md（sonnet）；skills/fankeel-build/SKILL.md（sonnet，三位 reader 各讀一段）；agents/fankeel-implementer.md、agents/fankeel-reviewer.md、agents/fankeel-brain.md、scripts/ledger.js、lib/plantasks.js（sonnet）；F:/ymlab/fankeel/docs/90-agent/judgements/ 的 2026-11-26-todo-skill-injection.md、2026-11-29-inject-verdicts.md、2026-11-29-inject-cut-or-segment.md、2026-11-29-inject-regression-eval.md、2026-10-26-karpathy-skills.md（sonnet）；F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/design.md 到約第 31 行、survey.md（sonnet）；F:/ymlab/fankeel/.fankeel/build/ask/corpus-subagents.tsv（sonnet，四位 reader）；F:/ymlab/fankeel/.fankeel/build/ask/corpus-500.tsv（sonnet，三位 reader）
checklist: 1 stages.js build 規則全文、R 的位置與 bytes — answered（:319，128 bytes；build 規則共 894/1750；:323 只是 `],`）
  2 受控站規則是否只進 brain brief、build 何時起受控 — answered（render.js 是推論，renderBrainBrief 沒人打開；語料證實：build brain 526/527 有 R，其他站的 brain 0 次）
  3 哪些測試與文件釘住 R — answered（tests/stages.test.js:96-98 我抽查過；pipeline.md、enforcement.md、另兩支測試是 reader 回報，沒抽查）
  4 R 何時加入、有無事故 — answered（2d0ee2b55，2026-08-22；測試註解 :90-93 記了拔 skill 後留下五個孤兒檔）
  5 SKILL.md 三個子句各由哪行承載 — answered（實際是 :220-223 與 :366-367，brief 寫的 :222 只是其中一行）
  6 implementer、reviewer、brain 代理檔有無同義句 — answered（implementer 與 reviewer 都沒有；brain.md:25-27 要求先讀 skill）
  7 先前判決對 R 怎麼判 — 部分 answered（inject-verdicts 沒有 R 這一列；11-26 那 21 次探測是測主 session 還是子 agent，沒確認）
  8 R 出現在哪、brain 有沒有轉給 implementer — answered（我重數過）
  9 reviewer `Extra:` 次數與分類 — answered（只搜英文 `Extra`，只寫「多做」的中文回報會漏）
  10 孤兒被抓到與自己清掉的次數 — answered（只掃每份的最後一則訊息，分不出 build、verify、audit 的 reviewer）
  11 使用者為多改糾正的次數 — answered（0 次；搜尋詞以外的說法沒涵蓋）
  12 第二載體被讀到的次數、照 R 做事的痕跡 — answered
  cold read: 沒有題目可讀（ask human: nothing），沒派
ask human: nothing

## 白話

這句可以刪。

它像貼在工頭辦公室牆上的「別順手改別的、自己弄出來的殘渣自己清」：動手的工人不進這間辦公室，而工頭的作業手冊裡本來就有同一句，寫得還更完整。

我查了這台機器上全部的紀錄（主對話 287 個，不到 500 所以全用；幫手的對話 7898 份）。工頭開工 527 次，有 521 次翻過那本手冊。工人接單 1905 次，只有 64 次聽過這句的轉述。驗收的人檢查 758 次，說「多做了」的只有 5 次，殘留沒清的 3 次，你自己為「多改」開口糾正 0 次。

所以行為好不是靠這句，是靠任務單寫明能動哪些檔，加上驗收表裡本來就有「多做」這一格。

刪的同時要做三件事：把原本釘這句的測試改去釘手冊裡那一句、修掉手冊裡一個指錯行的引用、更新兩份照抄這句的文件。

前後跑的自動測驗量不到這句，分數不會告訴你刪對了沒；之後要看的是驗收回報裡「多做」和殘留有沒有變多。

## Summary

### 判的是什麼

R 是 `F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js:319`：「Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your own change orphaned.」128 bytes。build 站七條規則共 894 bytes，上限 1750，刪後 766。這次不是被上限逼的。

語料：主 session 287 個（`corpus-500.tsv`，不足 500，全用），子 agent 7898 份（`corpus-subagents.tsv`）。代理類型靠每份 jsonl 旁的 `.meta.json` 的 `agentType` 分。

### R 實際送到誰手上

| 收件者 | 次數 | 來源 |
|---|---|---|
| build 站 brain 的啟動 hook | 526 / 527 | reader；我抽查 `agent-a7124c665c297428e.jsonl:2`，是 `hook_success` attachment，R 原文在內 |
| 其他站的 brain（survey 170、verify 216、land 27、plan 20、design 10、audit 7） | 0 | reader |
| implementer 的啟動 hook | 0 / 1905 | 我自己數 |
| implementer 的派工訊息帶到同義字 | 64 / 1905（3.4%） | 我自己數 |
| reviewer transcript 出現 R 原文 | 11 / 2074 | reader |
| 主 session 由 hook 注入 | 44 / 287，10-19 之後 7 個 | 我自己數 |

派工訊息的 64 次分期：10-18 前 0/203、10-18 到 10-31 16/695、11-01 到 11-19 38/730、11-20 之後 10/277。這些是 brain 手寫的轉述（例：`Rules: every changed line traces to these findings; no adjacent improvements`），分不出它是從 brief 裡的 R 還是從 skill 那一句來的。

主 session 的 44 個裡，hook 注入共 1025 行 `UserPromptSubmit` 加 151 行 `PostToolUse`。最後一次是 11-18（SBIR-ProjectWorkspace）。這表示 build 不受控的跑法在別的專案還偶爾出現，但 10-19 之後只有 7 個 session，同期 build brain 是 527 次。

### 第二載體有沒有被讀到

- `skills/fankeel-build/SKILL.md:220-223`（我抽查過）：「every changed line traces to the plan's task, follow the repository's patterns, do not improve adjacent code, comments or formatting on the way past, and remove what your own change orphaned — dead code you did not create gets mentioned, not deleted.」三個子句都在，比 R 多了「註解、格式」和「不是你造成的死碼只提不刪」。
- 527 次 build brain 裡 521 次 Read 了這個 SKILL.md，515 次整檔。6 次用 offset/limit，都沒蓋到這一段；6 次完全沒讀。所以 12/527（2.3%）的 brain 只靠 brief 裡的 R。
- `agents/fankeel-brain.md:25-27`（抽查過）要求「Read the skill first」。
- R 被 hook 注入的 44 個主 session 裡，30 個載入過 fankeel-build skill 或 Read 過它的 SKILL.md，14 個沒有。
- reviewer 這邊有兩處，都跟 stages.js 無關：
  - `skills/fankeel-build/SKILL.md:366-367`：`Extra: a change no line of the task asks for — adjacent code improved, a file outside the Files block touched.`
  - `lib/plantasks.js:566-568`：腳本組的逐任務 reviewer brief，Part 1 有 Extra，Part 3 是「every changed line traces to the task's text, and the patterns already in the repository are followed」。
- 第三個子句（清自己造成的孤兒）在 reviewer 模板裡沒有對應的一行，只在 `SKILL.md:222-223` 和 `:28` 的 Not a defect 表。
- implementer 自己拿到的東西裡沒有這三件事：`scripts/ledger.js:163-172` 的 FOOTER 六條（抽查過）講的是能讀哪些檔、鄰居、不 commit、先寫失敗測試、回報格式。`agents/fankeel-implementer.md` 只有「No comment or docstring added to code you did not change」沾到邊。
- `.fankeel/build/*/task-*-brief.md` 共 2596 份，含 orphan／adjacent／traces to 任一字的 73 份（2.8%）。

### 違反與糾正

- **`Extra:`**：逐任務 build reviewer 758 次，結案報告提到 Extra 的 104 份，94 份說沒有，10 份人工讀過，真的指出東西的 5 份（0.7%）。
  - `agent-aee1f59b90d38658e.jsonl:63`（10-22，抽查過）：「The `HOLD_MAX` clamp is Extra and not justified … Cut it」。這是唯一一件被要求砍的，有沒有真的砍掉沒驗證。
  - 10-19 兩件、10-20 一件：多加了 try/catch、動了 Files 以外的測試檔、多了一節，三件都被 reviewer 自己判為可接受。
  - 11-19 一件（SBIR）：沒有裁決。
  - 其中四件 fankeel 的 brief 檔和派工訊息都不含 R 的任何字。
- **孤兒**：reviewer 與 verifier 共 2620 份結案報告，真的指出 build 留下孤兒的 3 件（0.1%）。
  - `agent-a76f1a7676dea0aa2.jsonl:56`（抽查過，時間戳 2026-11-14T21:05Z）：「These keys no longer have a reader」。這一件的 implementer brief 裡其實寫了「remove only what you orphaned」，照樣留下了。
  - implementer 自己回報清掉孤兒的 2 件，是窄 regex 的下限。
- **使用者糾正**：287 個主 session，只留使用者親手打的訊息後命中 24 筆，真的是「多改」糾正的 0 筆。我抽查 `47011129…:385`（10-26）「其他不要動到」，是 Windows 鍵盤設定的指示，不是糾正；reader 一併列的 `:353` 是「照備份還原」，同樣不是。
- **照 R 做事的痕跡**：2432 份 implementer 與 build brain 的 transcript，引用 R 原文 0 次。有 56 段「I did not touch…」之類的話，沒有一段提到這條規則。
- **反例 1 件**：`agent-acc777c1dbd0da8f6.jsonl:535`（11-19，抽查過），一個 brain 寫「另一處 … 註解順手改了」，沒有 reviewer 另外指出。

### 先前判決

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-29-inject-verdicts.md` 沒有 R 這一列（reader grep 0 筆）。R 是從 design.md `## Situation` 的 C 列進候選的，那裡的處理寫「刪」。
- `2026-11-29-inject-cut-or-segment.md:147` 的「只在每輪規則、skill 沒有」清單不含 R。R 有 skill 版本，不在不能直接刪的那一類。
- `2026-11-29-inject-regression-eval.md` 約 :154：沒有 grader 對應任何模糊原則。本批的成功條件是 eval「同樣或更好」，這對 R 等於沒有檢驗力。
- `2026-11-26-todo-skill-injection.md:207` 的「21 次有 20 次漏掉只寫在 skill 的規則」：頁面沒說測的是主 session 還是子 agent，reader 確認不了。這次語料對 brain 給了相反的數字（521/527 讀了 skill），對不受控的主 session 則是 30/44。
- brief 的 related 沒列、但最直接相關的一頁是 `F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-26-karpathy-skills.md`：
  - `:57`（抽查過）的 would flip if 寫著「lib/stages.js:312 were ever cut — then B, one sentence back into the design skill」。
  - `:94`、`:99` 列 R 的承載時已經同時列了 build SKILL.md 與 reviewer 的 `Extra:`、Part 3，說「有，且由 reviewer 執行」。
  - `:98` 孤兒那一列只列了 stages.js。
  - 這次刪掉後，孤兒子句的承載變成 `SKILL.md:222-223`，覆蓋還在。但那一頁的翻轉條件字面上被觸發了，land 時該在那一頁或這一頁留一句。

### 為什麼是刪，不是留或改寫

- **不留**：R 送到的地方是 brain，brain 不寫程式，而且 98.9% 的時候手上已經有 skill 裡更完整的同一句。寫程式的 implementer 96.6% 收不到任何形式的 R，違反率卻只有 0.7% 與 0.1%，使用者糾正 0 次。行為是 Files 區塊加 reviewer 的 `Extra:` 撐住的，不是這句。留著的代價不大（每份 brain brief 128 bytes，不受控時每輪 128 bytes），但它確實是沒人檢查、沒人引用、對收件者重複的一句。
- **不改寫**：注入位置換什麼字，收件者都還是 brain。能讓第三個子句「可被檢查」的地方是 reviewer 模板（`SKILL.md:366` 與 `lib/plantasks.js:566` 各加一行孤兒檢查），那不是注入文字。以 0.1% 的發生率，現在也沒有證據要加。唯一一件 brief 裡有寫「remove only what you orphaned」的，照樣留下孤兒，說明對 implementer 多寫一句也不是解法。

### 刪的時候要一起改的地方

除第 1、2 項的行號我抽查過，其餘是 reader 回報。

1. `lib/stages.js:319` 刪掉。
2. `tests/stages.test.js:94-98` 的三個 regex 改成讀 `skills/fankeel-build/SKILL.md`，釘 `do not improve adjacent code`、`remove what your own change orphaned` 與 `Extra: a change no line of the task asks for`，保留 `:90-93` 的事故註解。`every changed line traces to the plan's task` 在 :220-221 跨行，regex 要容許換行。這樣「搬走的規則要有第二個載體」就有測試釘住。
3. `docs/02-architecture/pipeline.md:129` 與 `:216` 逐字照抄 R，`tests/pipeline-doc.test.js:99` 會比對。
4. `docs/90-agent/reference/enforcement.md:56` 刪列，`:57-59` 的 build.4-6 重新編號（`tests/enforcement.test.js:27` 以 `<stage>.<i>` 加開頭字為鍵）。
5. `skills/fankeel-build/SKILL.md:28` 引用的 `lib/stages.js:323` 現在就已經指錯（323 是 `],`），刪後改成不引 stages.js。

### 抽查結果

- 對得上：stages.js:313-323、SKILL.md:220-223 與 :366-367、ledger.js:163-172、brain.md:25-27、karpathy-skills.md:57/:69/:94-99、四個 transcript 行。reader 給的行號有一到兩行的偏移（SKILL.md 說 :222-225，實際 :220-223；測試註解說 :89-92，實際 :90-93）。
- 對不上，已更正：
  - 語料那位 reader 說 implementer「0 of 1902」帶 R、regex 14 次，並舉 `agent-a7666589524f89b52`、`agent-a0a1b987373373df1` 為「沒有」的例子。這兩份的派工訊息寫著「every changed line traces to the brief; no adjacent cleanup」。它的 regex 只認原文，我放寬後是 64/1905。
  - 載體那位 reader 說 `lib/plantasks.js:568` 是「plan reviewer」。那一段開頭是「You are reviewing ONE task's change」，是逐任務 build reviewer。
  - 使用者糾正那位把「其他不要動到」標在 :353 與 :385 兩行，實際只在 :385。

### 沒查到或查不了的

- 沒有對照組：527 次 build brain 只有 1 次 brief 裡沒有 R，無法比較有 R 與沒有 R 時的行為。
- `Extra:` 的搜尋只認英文 `Extra`；孤兒只掃每份的最後一則訊息；reviewer 分不出 build、verify、audit。
- 使用者糾正只搜了約 29 個詞，「你又加了…」「這不是我要的」之類的說法沒涵蓋。
- `renderBrainBrief` 沒人打開，「受控站規則只進 brain brief」是程式推論加語料印證。
- 11-06 那 21 次探測的原始頁沒打開；inject-verdicts 的 HTML 版沒打開；design.md 只讀到約第 31 行。
- aee1f 那件被要求砍的 `HOLD_MAX` 有沒有真的砍掉，沒驗證。

已寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/context.md` 五條（21 到 25/40）：ledger.js:163、SKILL.md:220、plantasks.js:566、tests/stages.test.js:94、karpathy-skills.md:57。

備註：第一次用 heredoc 直接送八份完整 brief（約 25k 字元）時 Bash 指令被截斷，改成共用前言加精簡題目後成功，寫出的是 `F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/workflow-ask-2.js`。
