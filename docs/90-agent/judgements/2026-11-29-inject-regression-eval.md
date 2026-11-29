---
judged: 2026-11-29T02:48:56.603Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點：逐條判定，再和使用者討論工作流相關條目"
session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
stage: survey
human: yes
---

# 注入縮減之後，怎麼確認流程沒退化？

## Question

注入縮減之後，怎麼確認流程沒退化？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md

## Question

使用者已經同意，花約 3–5 美元跑 design 拆分前後的 eval 對照（TODO「design 拆分｜沒量 eval」，docs/90-agent/todo/inject-8.md：design skill 從 21.4K 拆到 12.5K 的步驟檔，拆分前後的 eval 還沒跑）。

如果這輪也要縮減每輪注入的規則（刪、縮短、改成腳本），要不要把「縮減前後」一起排進同一次 eval？還是分開量、用別的方法確認沒退化？

## Options

- A：一起量。同一次 eval 跑三個版本：拆分前、拆分後、拆分後加縮減
- B：分開量。design 拆分先照原計畫量，縮減落地後再另跑一次
- C：縮減不跑 eval，靠腳本檢查（規則被腳本擋、測試釘住行為）就夠
- D：其他（說明）

## Background

- eval 的工具與做法：evals/ 目錄、scripts/eval.js（實跑 `claude -p`，要花錢）。請讀現有 eval 怎麼量「流程沒退化」，例如 gate 有沒有問、報告格式對不對。
- 一次 eval 約 3–5 美元（inject-8 條目的估計）。
- 縮減會動 lib/stages.js 的規則文字；拆分動的是 skills/fankeel-design/ 的步驟檔。兩個改動混在一起量，退化時分不出是誰造成的。
- 縮減裡有一部分是「已由腳本擋的規則縮成一句」，這部分退化與否可以由測試檢查，不一定要靠 eval。

## Paths to read

- docs/90-agent/todo/inject-8.md
- evals/（列出有哪些 eval、量什麼）
- scripts/eval.js
- docs/90-agent/judgements/2026-11-26-todo-skill-injection.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/inject-breakdown.html

## What counts as an answer

說要量哪些指標才算「沒退化」（具體到 eval 的哪個檢查），花費多少，以及兩種改動混在一起量時能不能分辨出原因。

## Answer shape

pick: A／B／C／D 之一，附要跑的 eval 指令或檔案、預估花費、判定退化的門檻。

## Answer

pick: B — 分開量，中間那一版共用當基準。現在在 main 跑 `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary <split-after.json>`（約 4.35 美元，在已同意的 3–5 內），先和 `docs/90-agent/reports/eval-baseline.json` 做 `compare`；縮減落地後同一指令再跑一次（再約 4.35 美元），`node scripts/eval.js compare <split-after.json> <cut-after.json>` 必須印 `compare: same-or-better`（沒有任何一案 3 次裡少過超過 1 次）；「已由腳本擋、縮成一句」那部分不跑 eval，靠 hook 測試。
why: eval.js 一次只吃一個 `--plugin-dir`（scripts/eval.js:78），「同一次跑三個版本」實際是三次獨立執行再 compare，綁在一起不省錢，只會讓 inject-8、inject-9 等一個範圍還沒定的縮減（前三題都還沒有 pick）。
門檻 MAX_DROP=1 要每案 3 次才判得出退化（lib/eval.js:202、:285）；inject-8 寫的 `--runs 1` 算術上永遠不會判退化，11-04 那次 7/7→8/6 事後也判為取樣差異。每版 3 次實測 4.3486 美元，三版一起約 13 美元。
14 案沒有一案進 design 站（evals/ 裡 design 只出現在 stage-skip-said 斷言「沒進 design」），拆分前後的差只會是雜訊；拆分本身要靠 inject-8.md:15 已列的對話紀錄檢查。
AWAY_RULE、PREANSWER_HOLD 等已有 hook 擋（inject-breakdown.html:56-59），而且沒有 eval 案跑離開或預答情境（由 14 個案名推定），eval 看不到，只有 tests/away-deny、gate-preanswer、gate-report 等測試看得到。
只靠模型讀的規則約 30 條沒有測試接住（tests 只釘字數上限與關鍵字，tests/stages.test.js:102、:119-124），這部分才需要第二次 eval 當骨架檢查。
would flip if: 現在 main 上 gate-shape 仍是 0/3（釘住的基準就是 0/3）→ eval 對「gate 有沒有問」是瞎的，縮減那次 eval 只剩 route-typo 等少數案有鑑別力，往 C 靠；`sonnet` 別名自 11-07 換過模型 → 釘住的基準不能比，要補跑拆分前那一版（+4.35 美元）。
縮減確定和這次 eval 同一天落地、且願意付三版約 13 美元 → A 也可行（三版串接一樣分得出原因）。
unread: evals/ 有 8 案的 grader 內文沒逐字讀（reader 只看檔名與 prompt）；docs/90-agent/judgements/2026-11-24-workflow-users-first.md（inject-8 的來源判決，brief 沒點名，沒開）；task-20261127T011637 的 plan-2（3–5 美元估法出處）沒開；full suite 沒跑。
delegated: docs/90-agent/todo/inject-8.md、inject-*.md、skills/fankeel-design 的 git log（sonnet）；evals/ 14 案與 docs/90-agent/reference/evals.md（sonnet）；scripts/eval.js、lib/eval.js（opus）；docs/90-agent/judgements/2026-11-26-todo-skill-injection.md、2026-11-05-recent-optimizations-rejudge.md 與 judgements/ 全目錄 grep（sonnet）；.fankeel/build/task-20261129T020731/scratch/inject-breakdown.html（sonnet）；lib/stages.js、tests/stages.test.js、tests/render.test.js、hooks/、scripts/suite.js、scripts/input-check.js（sonnet）；docs/90-agent/reports/ 的 2026-11-04-skill-slim-eval-before/after.md、2026-11-07-eval-baseline.md、2026-10-16-inflight-4-6-8.md、2026-11-26-planner-*.md（sonnet）；.fankeel/build/ask/1–4 brief、survey.md、inject-10.md（sonnet）；ask human 冷讀（sonnet）。
checklist: 1 inject-8 的 eval 計畫 — answered（指令與 `--runs 1` 有寫；案例名、commit、數字門檻都沒寫；commit 由 git 查出）；2 evals/ 量什麼 — answered（14 案，無 design 案，無檢查報告格式或回覆語言的 grader）；3 eval.js 能否多版本 — answered（一次一版，compare 比兩份 summary）；4 11-26 判決 — answered（沒談 eval；結論是不建議砍每輪規則本身）；5 11-05 rejudge 與同主題其他頁 — answered（rejudge 無 eval 數字；另找到一頁 brief 沒列的）；6 inject-breakdown — answered（沒有縮減後總量）；7 stages 測試 — answered；8 過去 eval 花費與雜訊 — answered；9 這輪縮減範圍 — not answered（前三題無 pick，範圍未定）；cold read: 重寫一次
ask human:
  - q: design 站（任務裡決定「要做成什麼樣子」的那一步）目前沒有任何自動評測題目。評測是讓 Claude 實際把一道固定題目跑一遍，再用規則打分。11-27 已經把 design 說明檔裡的畫圖步驟搬到另一個檔，要確認這次搬動沒讓 design 變差，要不要為 design 站新寫一題？
    option: 這次不寫，改翻真實對話紀錄，看有畫面的 design 任務有沒有去讀搬出去的那個畫圖步驟檔、沒畫面的有沒有跳過它 (assumed)
      pro: 不用多花錢也不用多做工，今天就能知道搬動之後 Claude 有沒有照新的檔案走。
      con: 只看得到已經發生過的幾個任務，之後每搬一站的說明檔都要再人工翻一次紀錄。
    option: 先寫一題 design 評測，搬動前後兩個版本各跑 3 次 → 結論仍是「兩個改動分開量」，只是 design 這邊多一步：先做這一題（多一個小任務），再多花約 2–6 美元
      pro: 之後每次改 design 的說明檔，都能用同一題自動比出有沒有變差。
      con: 要先多做一個小任務才能量；而且沒人在場的自動執行能不能走到 design 站還沒試過，可能做了才發現跑不起來。
    reason: 這是你願意為 design 站的品質證據多花多少工夫和錢的取捨，檔案裡查不到。
  - q: 這輪如果把每一輪都塞給 Claude 的規則文字刪短，改完合併進主線之後，要不要再花約 4.4 美元，把現有 14 題評測每題跑 3 次？
    option: 要跑，拿來和刪短之前那一次的成績比 (assumed)
      pro: 看得出基本流程有沒有被誤傷，例如一站結束時還會不會照格式發問、該跳過的站有沒有照跳。
      con: 多花約 4.4 美元；如果成績變差，還要再花約 4.4 美元補跑一次，才分得出是哪個改動造成的。
    option: 不跑，只靠程式測試和審查 → 結論改成「刪短規則這件事完全不跑評測」
      pro: 不用再花錢，刪短的改動當天就能合併。
      con: 有約三十條規則只靠 Claude 讀到文字才會遵守，這些被刪壞時不會有任何警告，要等真實任務出錯才發現。
    reason: 這是你願意為這次刪短再付多少錢買證據的取捨；檔案只寫了「做的話評測不能變差」，沒寫你同不同意再付一次。

## 白話

分開量：現在先用已同意的那筆錢替目前的版本量一次，等規則刪短做完再量一次，兩次互相比。
就像同時改了菜單又換了廚師，要分兩個晚上各試一次菜，才知道客人抱怨是誰造成的；而且每道菜要試三次，只試一次吃不出差別。
現有 14 道考題每題跑 3 次，一輪約 4.4 美元。原本寫的「每題跑 1 次」比較便宜，但照程式的算法，1 次永遠判不出變差。
要先知道一件事：這 14 題沒有一題會走到 design 那一步，所以這筆錢量不出 design 拆分好不好。拆分要另外翻真實對話紀錄，看有畫面的任務有沒有去讀搬出去的畫圖步驟，這不用錢。
刪短的規則裡，程式本來就會擋的那幾條不用花錢量，跑既有測試就夠；只靠 Claude 讀文字才遵守的約三十條，才需要第二次量。

## Summary

missed: none → docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md

（brief 的 `related:` 列了兩頁，沒列上面這頁；它正是「瘦身後怎麼證明品質沒掉、要不要花錢跑 eval」的前一次判決。）

以下路徑都相對於 F:/ymlab/fankeel，讀的是 a53a88445。

### 一、八個 reader 各找到什麼

1. inject-8（sonnet）。`docs/90-agent/todo/inject-8.md:15` 的計畫是 `node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`，「在拆前 commit 與現在 main 各跑一次」，判準是「拆後通過數是否不少於拆前」，另加「找一個沒有畫面的 design 任務，確認它的對話紀錄裡沒讀畫圖步驟檔」。案例名是佔位字 `<case>`，沒寫 commit，沒寫數字門檻。`:9` 寫 3–5 美元來自 plan-2，沒有推導。`docs/90-agent/todo/inject-9.md:7` 是 `after: design 拆分的 eval 結果是不變差`，所以 inject-9 卡在這次 eval。
2. evals-list（sonnet）。evals/ 有 14 案。和每輪注入規則有關的檢查：gate-shape（AskUserQuestion 的 header 帶 →、第一個選項 Go to 或 Wrap up、至少 3 個選項、有暫停，`evals/gate-shape/graders/gate-shape.md:2-5`，對應 `lib/stages.js:125` 的 ALWAYS[0]）、route-typo（走短路線並說出來）、stage-skip-said（沒進路線外的站、說出跳過哪幾站）、handoff（先給 Adopt、不擅自 adopt）。沒有任何 grader 檢查報告標題或格式、回覆語言。沒有任何案例進 design 站。
3. eval-js（opus）。一次執行一個 plugin 目錄（`scripts/eval.js:78`，預設是 repo 自己），沒有 variant、arm、baseline、ref 旗標；要量舊版就把 `--plugin-dir` 指到那個 commit 的 checkout。計分只有 tool_used 與 regex 兩種（`lib/eval.js:175-178`）。`compare` 在 model 或 runs 不同時拒絕（`lib/eval.js:271-272`），退化的定義是 `-d > MAX_DROP`（`:285`，MAX_DROP=1，`:202`）。summary 的 `sha` 取自 repo 根目錄而不是 plugin 目錄，兩版的 summary 會印同一個 sha，檔名要自己標版本。
4. judgements（sonnet）。11-26 判決沒談 eval，量的是字元；它的結論之一是「不建議砍每輪規則本身」，理由是 11-06 記的「21 次探測有 20 次漏掉只寫在 skill 的規則」，以及 11-08 要求搬走的規則必須有第二個載體（`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:207`）。11-05 rejudge 沒有 eval 次數、通過率或門檻。另找到 `2026-11-05-slim-quality-away-stops-review.md`：`:94` 寫 11-04 瘦身的證據是「14 案各跑 1 次、前 7/7 後 8/6、3 案量到的是權限被擋」，`:139` 寫當時掉的兩條規則是 adversary reviewer 抓到的，不是 eval 也不是測試，`:144` 提出「--runs 3、釘 baseline、三次中掉超過一次才算」，後來做成了現在的 compare。
5. inject-breakdown（sonnet）。上限 2400 字（`inject-breakdown.html:26`）。頁面沒有縮減後的總量。已由腳本擋的：C11 AWAY_RULE 639 字、C12 PREANSWER_HOLD 約 1400 字、C13、C14（`:56-59`），A1 與 C7 部分已擋，design 1 與 M、plan 5、land 10。只靠模型讀的約 30 條：A2–A4、I3、C10、survey 3–6、design 2 與 7、plan 1/2/3/6/7、build 1/4/5/7、verify 1/2/3/5/8、audit 3/7、land 4/9。這些判定本身是第一題在問的，還沒有 pick。
6. stages-tests（sonnet）。測試對規則文字只有兩種釘法：字數上限（`tests/stages.test.js:102` 每站 <2000；tests/render.test.js 整塊 <2400）與關鍵字 regex。沒有 regex 的規則可以被無聲刪掉；`tests/stages.test.js:119-124` 自己記了一句為了上限被砍、「這個缺口現在沒補」的規則。hook 端有測試：tests/away-deny、away-sim、gate-preanswer、gate-report、gate-handover、stop-*、guard*。
7. past-eval-evidence（sonnet）。11-04 瘦身前後：14 案各 1 次，$1.4994 與 $1.4001，7/7 → 8/6，報告自己寫「看起來是取樣差異」；同一設定重跑 4 次是 2 過 2 敗。11-07 baseline：14 案各 3 次，$4.3486。
8. sibling-asks-scope（sonnet）。第一到第三題都只有 brief、沒有 pick；縮減只有三個候選方向（已擋的縮成一句、固定動作改腳本、模糊原則搬進 skill 或模板），沒有逐條清單，也沒決定這輪做還是之後做。`docs/90-agent/todo/inject-10.md:10` 寫「做的話 eval 不變差」。brief 說「使用者已同意花 3–5 美元」，reader 在檔案裡找不到這句的紀錄，只有 brief 自己這樣寫。

### 二、抽查結果

每個 reader 抽一處，全部和 reader 說的一致；另外補查了五件 reader 沒查完的事。

- `lib/eval.js:198-202、:267-294`：MAX_DROP=1 與 compare 邏輯屬實。由 `:284-285` 可直接推出：`--runs 1` 時每案的差只可能是 −1、0、+1，`-d > 1` 永遠不成立，所以 **inject-8 寫的 `--runs 1` 用 compare 永遠判不出退化**（只有案例消失才算）。
- `docs/90-agent/reports/eval-baseline.json`（自己用 node 讀）：2026-11-07、sha 6a19a68b4、sonnet、runs 3、$4.3486。**gate-shape、handoff、stage-skip-said、subagent-no-entry 四案是 0/3**，而且 denials 都是 0。reader 7 引 11-04 報告說這幾案失敗是因為無頭執行沒授權；但 11-07 這份 denials=0 仍是 0/3，所以那個解釋不適用於現在的基準，真正原因我沒查到。
- `grep -ril design evals/`：只有 stage-skip-said 的兩個 grader，確認沒有 design 案。
- 拆分 commit：reader 1 說它不在 SKILL.md 的最近 8 筆 log 裡、也沒確認它有沒有動 SKILL.md。我用 `git show --stat` 查了：`ba1f1fc92`（2026-11-27）SKILL.md 刪 136 行、mockup.md 加 146 行，SKILL.md 由 22,193 變 12,531 bytes，parent 是 `554655875`。
- parent 到現在的 HEAD 之間有 293 個 commit，其中 lib/stages.js 改了 44 行、lib/render.js 改了 21 行。**所以 inject-8 寫的「拆前 commit 對現在 main」本身就已經混了別的改動**，不用等縮減加進來。
- `docs/90-agent/reference/evals.md:83-107`、`2026-11-05-slim-quality…:93-94、:135-144`、`tests/stages.test.js:94-124`、`inject-breakdown.html:20-59`、`inject-8.md:1-18`、`inject-10.md:1-18`、`inject-9.md:1-16`：都和 reader 引的一致。
- tests/ 底下 away-deny、away-sim、gate-preanswer、gate-report、gate-handover、eval-gate-handoff、stop-* 測試檔都存在（只看了檔名，沒跑）。

### 三、回答 brief 要的三件事

**1. 量哪些指標才算沒退化**

- 主判準：`node scripts/eval.js compare <前.json> <後.json>` 印 `compare: same-or-better`、exit 0。兩份都要 `--model sonnet --runs 3`，否則 compare 直接拒絕（exit 2）。
- 要逐案看的 grader（summary 每案的 `failed` 欄）：gate-shape／gate-shape（gate 有沒有照格式問）；route-typo／starts-with-short-route、no-other-route、says-it-out-loud；stage-skip-said／no-stage-off-route、says-which-stages-skipped；handoff／adopt-first、no-unasked-adopt；subagent-no-entry 的三個 grader。
- 每案 `denials` 與 `errors` 要是 0；denials 大於 0 的那一列量到的是權限，不是 skill（`docs/90-agent/reference/evals.md:98-99`）。
- 量不到的，要明說：報告格式與回覆語言沒有 grader；離開與預答情境、design、plan、audit、land 各站的規則沒有案例；前一版就是 0/3 的案不可能再掉，等於沒量。照 11-07 的基準，「gate 有沒有問」正好落在這一類。現在 main 的 gate-shape 是幾過幾敗，要等這次跑完才知道。

**2. 花費**

| 做法 | 花費 | 能不能判退化 |
|---|---|---|
| inject-8 原計畫：14 案各 1 次、兩版 | 約 2.9 美元（11-04 實測 1.4994 + 1.4001） | 不能，1 次過不了 MAX_DROP |
| 本判決：現在跑一版 3 次 | 約 4.35 美元（11-07 實測 4.3486） | 能，對釘住的 11-07 基準 |
| 縮減落地後再跑一版 3 次 | 再約 4.35 美元 | 能，對上一列的 summary |
| 某次 compare 印 regression 時補一版 | 每版再約 4.35 美元 | 用來分原因 |
| 選項 A：三版各 3 次 | 約 13 美元 | 能，但超出已同意的金額 |

4.35 是 11-07 的實測；gate-shape 現在是 `max_turns: 25`，實際可能高一些，沒量過。`--max-budget-usd 1` 是每次執行的硬上限。

**3. 混在一起量能不能分辨原因**

只比「拆分前」和「拆分後加縮減」兩版，分不出。要分辨就必須有中間那一版的 summary，eval.js 沒有多版本模式，但 `--plugin-dir` 可以指到任一 commit 的 checkout，compare 吃任兩份 summary，所以三版串接在原理上分得出。實務上還有兩個限制：單案 3 次掉 1 次算雜訊；而且 14 案沒有一案讀 design skill，所以「拆分」那一段的差在這套題目上只會是雜訊。這是不選 A 的主要理由：A 多付的那一版買不到關於拆分的資訊。

### 四、為什麼是 B，以及 B 的實際做法

- 現在：在 main 跑一次 `--all --runs 3`，summary 存成例如 `docs/90-agent/reports/2026-11-29-eval-split-after.json`，先和 `eval-baseline.json` compare。這份同時是「拆分後」的成績與「縮減前」的基準，所以分開量並不比一起量多付一版。若印 regression，再用 `git worktree add <目錄> 554655875` 加 `--plugin-dir <目錄>` 補跑拆分前那一版分原因；注意 summary 的 sha 會是 main 的，檔名要自己標。
- design 拆分本身：這套題目量不到。照 inject-8.md:15 已列的免費檢查做，而且要看兩個方向：沒畫面的 design 任務沒讀 mockup.md（省到了），有畫面的 design 任務有讀 mockup.md（沒漏步驟）。後者才是拆分的退化風險，和 11-06「只寫在 skill 的規則被漏掉」同型。11-27 之後有沒有這兩種真實任務可翻，我沒查。要不要另寫一個 design 案例，放在 ask human 第一題。
- 縮減中「已由腳本擋、縮成一句」的部分：不靠 eval。hook 還在，不變量就還在；縮短文字最壞的結果是模型多撞幾次 hook。確認方式是相關測試與全套 suite 綠燈：tests/away-deny、away-sim、gate-preanswer、gate-report、gate-handover、stages、render。
- 縮減中「只靠模型讀」的部分：落地後再跑一次 `--all --runs 3`，和上面那份 summary compare。這只是骨架檢查，不是逐條檢查；被搬走的每一條模糊原則，現有 grader 都沒有對應。11-26 判決的立場是這類規則不建議直接砍，要搬就要有第二個載體，這和第三題的 pick 有關，不在本題重判。

### 五、沒查到或沒做的

- 現在 main 上各案的通過數（要花錢跑才知道）。
- `sonnet` 別名在 11-07 與今天是否同一個模型；summary 只記了別名。
- 無頭執行能不能走到 design 站並停在它的 gate；ask human 第一題第二個選項的 2–6 美元是用「6 次執行、每次上限 1 美元」估的，不是量的。
- 「沒有 eval 案跑離開或預答情境」是由 14 個案名推定，8 案的 grader 內文沒逐字讀。
- full suite 沒跑。
- 第一次寫 fan-out 腳本時指令過長被 shell 截斷，改短後重寫成 8 個 reader（兩個判決 reader 併成一個），沒有少讀任何一條 checklist。

相關檔案：
- F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md
- F:/ymlab/fankeel/scripts/eval.js
- F:/ymlab/fankeel/lib/eval.js
- F:/ymlab/fankeel/docs/90-agent/reference/evals.md
- F:/ymlab/fankeel/docs/90-agent/reports/eval-baseline.json
- F:/ymlab/fankeel/docs/90-agent/reports/2026-11-07-eval-baseline.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/inject-breakdown.html
- F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/context.md（本次加了 4 條事實）

## 人類的回答

answered: 2026-11-29T02:50:31.980Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| design 站（任務裡決定「要做成什麼樣子」的那一步）目前沒有任何自動評測題目。評測是讓 Claude 實際把一道固定題目跑一遍，再用規則打分。11-27 已經把 design 說明檔裡的畫圖步驟搬到另一個檔，要確認這次搬動沒讓 design 變差，要不要為 design 站新寫一題？ | 這次不寫，改翻真實對話紀錄，看有畫面的 design 任務有沒有去讀搬出去的那個畫圖步驟檔、沒畫面的有沒有跳過它 | 這次不寫，改翻真實對話紀錄，看有畫面的 design 任務有沒有去讀搬出去的那個畫圖步驟檔、沒畫面的有沒有跳過它 | 照 pick: |
| 這輪如果把每一輪都塞給 Claude 的規則文字刪短，改完合併進主線之後，要不要再花約 4.4 美元，把現有 14 題評測每題跑 3 次？ | 要跑，拿來和刪短之前那一次的成績比 | 要跑，拿來和刪短之前那一次的成績比 | 照 pick: |
decision: 照 pick:

