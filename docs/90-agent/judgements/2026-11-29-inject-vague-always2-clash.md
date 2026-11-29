---
judged: 2026-11-29T09:32:09.979Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# ALWAYS[2] 後半句「If rule and shape clash, the constraint wins and the shape stays.」刪、改寫或留？

## Question

ALWAYS[2] 後半句「If rule and shape clash, the constraint wins and the shape stays.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:126 的 ALWAYS[2] 全文：`Say what you actually did (a failed test, a thing you could not check) and a dispatch before it goes: how many, which model. If rule and shape clash, the constraint wins and the shape stays.` 只問後半句（約 66 bytes，每站每輪都注入，含受控站的主控）。前半句先前判決已定不能刪，不在題內。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：skills/fankeel/SKILL.md:487-490（Calibration，只在 /fankeel 載入時讀）。
- 釘它的測試：tests/stages.test.js:799-800。docs/02-architecture/pipeline.md:124、:211 有全文副本。
- 來源：docs/90-agent/reference/improvement-brief.md:900-908（e2a31ca 加入）、docs/90-agent/reference/subagents.md:1099（ALWAYS[2] 的成因列）。
- 要從語料查：規則與輸出模板衝突時，模型是改模板、丟規則，還是照這句做；有沒有使用者為此糾正過；這句被模型引用過幾次。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-500.tsv、corpus-subagents.tsv

## Answer

pick: 刪 — 拿掉 ALWAYS[2] 後半句 `If rule and shape clash, the constraint wins and the shape stays.`（65 bytes，連前面空格 66），前半句不動；第二載體 skills/fankeel/SKILL.md:487-491 保留，但 :488 的「`ALWAYS[2]` carries this for every stage.」要一起拿掉。
why: 語料只有 287 個主 session（不足 500）。這句（新舊措辭合計）在 176 個 session 的 context 裡，每輪注入約 4,160 份、中位數每 session 14 份；現行措辭 51 個（11-08 起）。另有 330 個 fankeel-brain 子 agent transcript 帶現行措辭（含舊措辭 1,024 個，共 7,898 個）。
違反與糾正都是 0：18 個「模板×衝突」候選全讀，真的規則對模板衝突 0 件；約 660 則使用者親手訊息裡為此糾正 0 次（8 則回覆形式的糾正全是語言或白話要求，例 d2a48637 第 1103 行）。模型拿這句當理由 0 次（主語料 0；子 agent 16 行、8 個 transcript，全是在開發或審查這句本身）。
來源是外部寫作指南（improvement-brief.md:897-906），不是出事後補的；沒有 eval grader、沒有 hook 檢查；`constraint` 在程式裡沒有定義，三處解讀互相矛盾（來源說任務贏規則；SKILL.md:487-491 說模板不改、規則不砍；tests/stages.test.js:796-797 的註解說 shape gives way）。
第二載體有被讀到：有注入的 171 個 session 裡 152 個（89%）載入過 /fankeel 入口 skill，多在第 3–9 筆紀錄；fankeel-brain 沒有第二載體。
抽查更正三處：brief 的「含受控站的主控」不對（lib/render.js:909，主控不收 ALWAYS，brain 的 brief 才收）；reader 說「只有一個措辭」不對（b07857529 於 11-08 改成現行措辭）；reader 說 1552c7fd 第 939 行缺 `constraints:` 不對（該行有 `**Constraints:**`），所以「模板走樣 3/5」的抽樣不可靠，不列入理由。
would flip if: 找到一件真的衝突（在讀不到的推理裡，或 brain 寫的站報告裡），模型改了模板來躲規則、或砍了規則來保模板 → 改寫為 `A rule beats a template line: keep the label, write what the rule allows.`（73 bytes）。
before/after eval 對這句沒有鑑別力（沒有 grader 對應它），same-or-better 不算證據；日後補了衝突案例的 grader 且刪後變差 → 留。
unread: tests/enforcement.test.js、tests/inject-caps.test.js 沒有人讀；tests/pipeline-doc.test.js 只 grep 過（沒有 ALWAYS 字樣），pipeline.md:124、:211 兩份副本由哪支測試檢查沒有查到。語料的 thinking 約 85% 被遮蔽（17,724 行中只有 2,715 行有內容）；brain 寫的站報告沒有抽樣；docs/99-archive 的搜尋輸出可能被 70 行上限截掉；子 agent 語料裡 690 個提到 skills/fankeel/SKILL.md 的 transcript 沒有分出真正的 Read。
delegated: 1-repo（sonnet）：worktree 的 lib/stages.js、lib/render.js、hooks/inject.js、skills/fankeel/SKILL.md、tests/stages.test.js、docs/02-architecture/pipeline.md、docs/90-agent/reference/enforcement.md。2-origin（sonnet）：docs/90-agent/reference/improvement-brief.md、subagents.md、git log/show。3-judgements（sonnet）：四份 related 判決、task-20261129T081904/design.md、survey.md。4-main-counts（sonnet）：corpus-500.tsv 的 287 個 transcript。5-sub-counts（sonnet）：corpus-subagents.tsv 的 7,898 個 transcript。6-corrections（sonnet）：corpus-500.tsv、SKILL.md 480-495。7-clash（opus）：corpus-500.tsv、lib/stages.js、SKILL.md、improvement-brief.md。
checklist: 1 ALWAYS 原文、bytes、用詞定義 — answered。2 誰收到 ALWAYS、有無機械檢查 — answered（主控不收；無檢查）。3 第二載體內容與其他載體 — answered。4 測試與文件副本、要改的檔 — answered，但 pipeline.md 副本由哪支測試檢查 not answered。5 來源與措辭歷史 — answered（措辭歷史以我自己的 git 查詢為準）。6 先前判決與 design 候選列 — answered（四份都沒判過後半句）。7 主語料在 context 數與引用數 — answered。8 子 agent 語料 — answered。9 使用者糾正 — answered（0）。10 衝突時模型怎麼做 — 字面搜尋 answered（18 中 0），無聲的衝突 not answered。11 第二載體載入數 — answered。12 模板抽樣 — not answered（5 份報告，其中一份 reader 判錯）。cold read: 不適用（ask human 為 nothing，沒有題目）。
ask human: nothing

## 白話

建議把這半句刪掉，只留前半句。
它像貼在每張辦公桌上的便條：「規定跟表格打架時，聽規定的，表格照留」。這台機器上的工作紀錄只有 287 段（不到 500，照實說），其中 176 段每一輪都貼著這張便條，一共貼了四千多次。翻下來，沒有一次看到助手真的遇上「規定跟表格打架」，助手從沒拿這句話當理由，你也從沒為這種事糾正過它。
這句話當初是從外面一份寫作指南抄來的，不是出過事才加的。而且三個地方對它的解釋互相對不上，連「表格到底留不留」都說法不一。
刪掉以後，同一個意思還留在 /fankeel 的說明裡，九成的工作一開始就會讀到。
兩件要留意的事：交給代理人跑的三個站讀不到那份說明，刪了它們就完全沒有這句；助手的內心推理有八成半看不到，所以「它默默起過作用」排除不了。

## Summary

### 語料用了多少

- 主 session：corpus-500.tsv 實際 287 個（2026-10-11 到 11-29），不足 500，全部掃過。
- 子 agent：corpus-subagents.tsv 7,898 個，只做計數與引用搜尋，沒有做衝突與糾正的閱讀。

### 這句在 context 的次數

- 我自己重數：287 個檔中，現行措辭 `If rule and shape clash, the constraint wins and the shape stays` 51 個；片段 `the constraint wins and the shape stays` 176 個；`Say what you actually did` 176 個。與 4-main-counts、7-clash 的數字一致。
- 4-main-counts：現行措辭 51 個 session、872 份注入、中位數 14；新舊措辭合計 176 個 session、4,162 份注入、中位數 14。其中 5 個（10-15 前後）只在一筆 user 紀錄裡帶舊措辭，所以以 hook 注入計是 171 個（6-corrections 數到 171 個、4,163 行）。
- 沒有這句的 111 個 session 裡，108 個提到 fankeel；它們多半是裝了 fankeel 但沒有注入 ALWAYS，不是「比這句還早」。
- 措辭歷史（我的 git 查詢，更正 2-origin）：`Where a rule and the shape conflict, …` 由 e2a31cad9（2026-09-10）加入；`If rule and shape clash, …` 由 b07857529（2026-11-08）換上。2-origin 用 `-S"the constraint wins"` 查，改措辭不改這個片段的次數，所以漏掉了。
- 5-sub-counts：現行措辭 330 個 transcript，全部經 SubagentStart hook 進來；讀得到 meta 的 328 個裡 326 個是 fankeel:fankeel-brain。implementer、reviewer、verifier 都沒有把它當規則帶著。

### 誰收到這句（更正 brief）

- lib/render.js:909 寫明 controller 的 rules「hold no ALWAYS」。brief 說「含受控站的主控」不成立。
- 收到的是：非受控站的主 session（lib/stages.js:648）與 fankeel-brain 的 brief（lib/render.js:872）。
- lib/stages.js:126 是這句所在行，我抽查確認。ALWAYS 四條原始長度 415／83／190／112，共 800 bytes，上限 880；刪後 ALWAYS[2] 為 124 bytes。

### 違反、糾正、引用

- 7-clash（opus）：模板類字眼與衝突類字眼相鄰 80 字內的 assistant 紀錄 18 筆，全讀，真的規則對模板衝突 0 件。18 筆都是業務用語，例如 2d6b7219 第 320 行是 plan 模板的「對照 map：沒有衝突」欄位（我抽查，原文相符）。
- 6-corrections：使用者親手訊息 755 則、218 個 session（扣掉疑似工作流程文字約 660 則）。粗篩 10 筆加寬篩 48 筆全讀。回覆形式的糾正 8 則，全屬「其他」：
  - 白話要求 1 則：d2a48637 第 1103 行（10-15）「這兩件實際是發生甚麼事情? 白話說明」（我抽查，是 human 來源，原文相符）。
  - 語言要求 7 則：a5b19999 第 4112 行（10-14）、d2a48637 第 1081 行（10-15）、d6fbe3ea 第 3212 行（10-16）、6bedeb94 第 2086 行（10-22）、a0dfbcf7 第 456 行（11-17）、ed3e101e 第 4089 行（11-21）、6a16a1be 第 154 行（11-26）。
  - 「保模板砍規則」或「保規則改模板」的糾正：0。
- 引用：主語料 assistant 文字 0 筆（4、6、7 三個 reader 各自搜尋，結果相同）。子 agent 16 行、8 個 transcript，全是在評審或開發這句本身，外加 1 筆誤中。我抽查 bac80990 的 agent-a2e95cfd29ad19f37.jsonl：有「已涵蓋」字樣，agent 類型是 fankeel-judge，屬開發工作無誤。

### 第二載體

- skills/fankeel/SKILL.md:487-491（brief 寫 487-490，實際到 491）：「The output template is the cheaper place to spend room … never rewritten to dodge a rule, and a rule is never cut to keep a template line intact.」比注入句多了理由，沒有判準也沒有例子。
- 載入數（4-main-counts）：287 個裡 169 個載入過入口 skill（斜線指令 142、Skill 呼叫 28、局部 Read 3；涵蓋 487-490 的 Read 為 0）。有注入的 171 個裡 152 個載入過；現行措辭的 51 個裡 44 個。多在第 3–9 筆紀錄，早於第一次注入。
- 7-clash 另外數到 Calibration 那段以 user 文字出現在 166 個 session（177 段），表示 Skill 載入確實把整份送進 context。
- agents/*.md 與各站 skill 都沒有這句，所以 fankeel-brain 刪後沒有任何副本。

### 來源與先前判決

- improvement-brief.md:897-906（我抽查）：出自外部指南的 `## When to break the rules`。原意是「規則跟任務打架，任務贏，形狀留著；規則跟 harness 打架同理」。這裡的 constraint 指任務或 harness，不是規則。
- subagents.md:1099 的成因列只講前半句（派工前先說幾個、哪個模型），沒提後半句。
- 文件裡沒有任何一筆規則對模板衝突的事故紀錄；其他 clash 字樣都是檔案重疊徽章之類。
- 三處解讀不一致：來源（任務贏規則）、SKILL.md:487-491（模板不重寫、規則不砍）、tests/stages.test.js:796-797 的註解（the rule stays and the shape gives way）。lib/stages.js、lib/render.js、hooks/inject.js 都沒有定義 constraint。
- 四份 related 判決都沒有判過後半句；inject-cut-or-segment.md:147 只點名前半句。inject-verdicts 的表沒有這一列。inject-regression-eval 第 4 節：沒有 grader 對應任何模糊原則。
- design.md:14 的候選列原本就寫「刪後半，前半留」，與本判決一致。
- brief 的 related 沒列、但提到這句的判決頁有三份：2026-11-04-review-findings-pstack-compose.md（:72、:269、:307）、2026-10-22-i-have-adhd-explain.md（:99）、2026-10-19-obsolete-tests.md（:80）。都沒有判刪或留。

### 為什麼是刪，不是改寫或留

- 留的理由只剩「便宜」與「只寫在 skill 的規則 21 次探測漏 20 次」。但這句在場的 176 個 session、330 個 brain transcript 裡也看不到它做過事，而且它自己的三份說明互相矛盾。
- 改寫要有對象。語料裡找不到一件衝突，為零件事故寫一條更長的每輪規則，與這批任務的方向相反。備用文字放在 would flip if。
- 刪的代價是 brain 失去唯一副本，以及無聲作用無法排除。兩者都照實列在 unread 與 would flip if。

### 刪要動的檔

- lib/stages.js:126：去掉後半句與前面的空格。
- tests/stages.test.js:796-801：那支只比對 `/the constraint wins and the shape stays/` 的測試與它上面的註解。
- docs/02-architecture/pipeline.md:124、:211：兩份全文副本。
- skills/fankeel/SKILL.md:488：「`ALWAYS[2]` carries this for every stage.」。
- docs/90-agent/reference/improvement-brief.md:908-910 的補記會變成過時（它說 ALWAYS[2] 句尾帶著那句）。
- enforcement.md:28 那列講的是前半句，不用改。
- pipeline.md 兩份副本有沒有測試在比對，沒查到；build 要跑全套測試才知道。

### 抽查中不符的地方

- 6-corrections 的模板抽樣（5 份報告：保住 2、走樣 3）：我開 1552c7fd 第 939 行，裡面有 `**Constraints:**` 與 `**Lint:**`，reader 說「找不到 constraints:」是大小寫與粗體造成的誤判。另兩份「走樣」一份是標籤翻成中文、一份是不同任務。這個抽樣不能當證據，本判決沒有用它。
- 2-origin 的「只有一個措辭」不對，見上。

### 給主控的雜項

- 已寫入 context.md 三條（32–34/40）：lib/render.js:909、tests/stages.test.js:800、lib/stages.js:126。
- 7-clash 回報有一個卡住的 grep 被丟到背景、停不掉，可能還在寫 F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/scratch/q1-scan.txt，該檔請忽略。
- 5-sub-counts 掃了子 agent 語料 4–5 次，不是我要求的 2 次。
- 幾個 reader 回報這台機器沒有 rg，改用 grep 與 node。
- 3、4、5 號 reader 回報 hook 擋了寫 scratch 的重導向；6、7 號有寫出 q1-* 檔。
- Bash 指令超過約 8,000 字會被截斷（第一次超過 32K 直接 ENAMETOOLONG）。我的 fan-out 因此從十個 reader 併成七個，模板抽樣併進 6-corrections。workflow 檔：F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/workflow-ask-5.js
