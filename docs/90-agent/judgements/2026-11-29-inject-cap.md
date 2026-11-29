---
judged: 2026-11-29T02:54:26.149Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點：逐條判定，再和使用者討論工作流相關條目"
session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
stage: survey
human: no
---

# 每輪注入的上限要怎麼定？

## Question

每輪注入的上限要怎麼定？
related: docs/90-agent/judgements/2026-09-10-total-budget.md, docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-06-hook-volume.md

## Question

fankeel 每輪注入現在有兩道上限：

1. 每站上限：`lib/stages.js` 每站一個 `budget`（2760–2900 bytes，UTF-8，中文一字 3 bytes），檢查的是 `lib/stage-registry.js:55` `promptBytes`——hook 實際印出的整塊（表頭：任務、筆記、其他 session；ALWAYS 4 條；本站規則；output shape），取所有 profile 中最長的情況，在參考根目錄長度下量。另外 `tests/stages.test.js:1258` 檢查本站規則單獨也 ≤ budget。
2. 受控主控上限：survey、build、verify 交給 brain 時，主 session 收的主控塊 < 2400 字元（`tests/render.test.js:813`）。

上限應該維持這樣（每站算整塊），還是把 ALWAYS 和表頭拆出來各自有上限、本站規則另有自己的上限？或是改用別的量法（字元 vs bytes、token）？

## Options

- A：維持現狀，每站一個整塊上限
- B：拆成三段各自上限：表頭、ALWAYS、本站規則（說各自大約多少）
- C：整塊上限保留，另加「本站規則單獨」的較緊上限，讓表頭變長時不會擠掉規則
- D：改量法（說改成什麼、為什麼）

## Background

- 每次上限被撞到，過去的做法是在 `budget` 旁加註解把數字調高（例：`lib/stages.js:235` survey 2820「raised by the considerations row (11-06 patrol), then the scale: template line」、`:422` land 2900）。
- `tests/stages.test.js:56` 註解：這個數字不是 token 預算，輸入便宜、輸出不便宜。
- 表頭長度隨使用者資料變（任務名、5 條筆記、鄰居 session），規則長度隨開發者改動變。
- bytes 量法下中文字算 3，英文規則算 1；規則幾乎全是英文，表頭與筆記常是中文。
- 判決 2026-09-10-total-budget 與 2026-11-26-todo-skill-injection 有先前的上限推理（上限 2640、五成固定開銷），請先讀。

## Paths to read

- lib/stages.js（各站 budget 與註解：:235、:273、:303、:328、:353、:382、:422）
- lib/stage-registry.js
- lib/render.js（bytesAtReference / sizeAtReference）
- tests/stages.test.js（:56、:1251–1262）、tests/render.test.js（:780–830）
- docs/90-agent/judgements/2026-09-10-total-budget.md
- docs/90-agent/judgements/2026-11-26-todo-skill-injection.md

## What counts as an answer

說清楚上限要防的是什麼（token 花費、模型注意力被稀釋、新規則塞不進去），選的方案怎麼防，以及要改哪些檔。

## Answer shape

pick: A／B／C／D 之一，附具體數字與要改的 path。

## Answer

pick: B — 拆成三段各自上限，單位維持 UTF-8 bytes、七站同一組數字：表頭骨架 360、ALWAYS 880、本站自有（ALWAYS 之後的規則列＋output shape）1750；整塊上限不再手寫，改為三者相加 2990。表頭裡的使用者資料繼續由執行時的截斷管（筆記 5 條 × 100 字、next 120 字），不算進這三個數字。要改 lib/render.js:849-850、lib/stage-registry.js:48-63 與 :102、lib/stages.js 七個 budget、tests/stages.test.js:60／:102／:1258、tests/stage-registry.test.js:32、tests/render.test.js:582，以及三處還寫 2400 的文件。
why: 現在的「每站整塊」量的是固定樣本表頭（沒有筆記、沒有鄰居，lib/stage-registry.js:36），所以它實際只管骨架＋規則；表頭的使用者資料不在裡面，也擠不到規則。
七個數字都貼著實測（land 2899/2900、survey 2810/2820）；10-30 到 11-24 有 8 個 commit 調高、2 個只是把同一天的 +120 調回，最大一次是 11-10 七站同時 +290。測試自己的註解說「為了塞已寫好的規則而調高的上限什麼都沒決定」（tests/stages.test.js:82-83）。
ALWAYS 每站都付、占整塊約三成，卻只數條數 ≤ 4、不量長度，已從註解記的 686 字元長到 781；「本站規則單獨 ≤ budget」那條拿 495–980 比 2760–2900，永遠不會先響。
要保住本站規則的空間，該封頂的是別的段，不是再給規則一個更緊的上限，所以 C 的機制和它的目的相反。
不改成 token：repo 沒有 tokenizer（package.json 沒有任何相依），bytes 已貼近 repo 自己的估法（scripts/input-check.js:62，中文 3 bytes、其他 4 bytes 約一個 token），字元對中文差四倍。
would flip if: 同批第 3 題若選分段注入，「本站自有 1750」要改成每一段各自量、數字重定，三段的拆法不變。
同批第 4 題的 eval 若量到在這個長度範圍內守規則的程度不隨長度變，上限只剩「逼人置換」一個用途，那時七站共用一個整塊數字（A 的單一數字版）就夠。
unread: brief 列的路徑都有 reader 讀過。我自己沒打開、只憑 reader 回報的有：tests/render.test.js:528（忙碌表頭 < 3400 字元）、lib/render.js:45 與 :383（任務名與鄰居行數沒有上限）、scripts/task.js:1647-1652 與 scripts/input-check.js:188（讀 BLOCK_CAP 的報表）。tokenizer 的官方比例沒有上網查，文中 3 bytes／4 bytes 是 repo 估算式的假設，不是量測。
delegated: lib/stage-registry.js、lib/render.js、.fankeel/build/task-20261129T020731/scratch/mk.js（opus）；.claude-plugin/plugin.json、hooks/inject.js、lib/render.js、lib/registry.js、scripts/task.js（sonnet）；lib/stages.js（sonnet）；lib/stages.js 與 tests/render.test.js 的 git 歷史（sonnet）；tests/stages.test.js、tests/render.test.js、tests/stage-registry.test.js（sonnet）；docs/90-agent/judgements/2026-09-10-total-budget.md（sonnet）；docs/90-agent/judgements/2026-11-26-todo-skill-injection.md、docs/90-agent/judgements/2026-11-06-hook-volume.md（sonnet）；docs/90-agent/judgements/ 其他頁與 docs/03-decisions/（sonnet）；docs/90-agent/todo/、docs/90-agent/reference/registry.md、docs/90-agent/reference/subagents.md、skills/fankeel/SKILL.md（sonnet）；.fankeel/build/ask/ 的第 1、3、4 份 brief 與 .fankeel/build/task-20261129T020731/survey.md（sonnet）；scripts/input-check.js、package.json、docs/90-agent/reports/（sonnet）
checklist: 1 量的是哪一塊、各站拆開各多少 — answered（我另外重跑一次，數字相同）
2 執行時表頭的上限、budget 執行時有沒有人管 — answered（只有測試在讀；任務名與鄰居行數沒有上限）
3 各站 budget 與旁註 — answered（沒有一條註解寫上限在防什麼）
4 budget 的 git 歷史 — answered（reader 的合計寫 9 次調高，逐筆核對是 8 次調高＋1 次初值＋2 次調回）
5 測試的每條上限斷言 — answered
6 2026-09-10-total-budget — answered（頁裡沒有 2640 也沒有五成，那兩個數字在 11-26 那頁）
7 2026-11-26-todo-skill-injection — answered
8 2026-11-06-hook-volume — answered（沒有「注入變長、守規則變差」的實測）
9 其他判決頁 — answered（另有四頁判過相鄰的事，列在摘要）
10 未結 TODO 與要跟著改的文件 — answered
11 同批另外三題的界線 — answered
12 repo 能不能算 token — answered（只有估算式，沒有 tokenizer）
cold read: 不適用（ask human 是 nothing，沒有題目可讀）
ask human: nothing

## 白話

上限拆成三段，各管各的。表頭骨架 360、每站都帶的四條共用規則 880、本站自己的規則加輸出格式 1750，單位是位元組（英文一字算 1，中文一字算 3）。
這像三個人合用一個衣櫃。現在只量整個櫃子滿了沒，滿了就換大一號的櫃子，不到四週換了八次。
拆開以後，誰的格子滿了誰自己清，別人的空間不會被吃掉。
共用那四條以前只數條數、不量長度，已經從 686 字長到 781 字，七站都跟著變長。
量法不改成算 token（模型計字的單位），因為專案裡沒有算 token 的工具，位元組已經夠接近。
這三個數字照今天最長的一站定，所以現在沒有人要先刪規則。之後規則刪短了，數字只往下調。

## Summary

### 一、上限在防什麼

測試檔自己寫了答案。`tests/stages.test.js:56-58`：「The number is not a token budget. Input is cheap and output is not … What a limit buys is that the block is still read to the end.」所以三個候選裡：

- **token 花費**：不是這個數字要防的。花費由「少送幾次」處理：2026-11-06 的 hook-volume 判決量到一個 build 站 55 次注入、169,926 字元，解法是機器事件只送約 700 字的短版，不是把上限調小。
- **模型注意力（整塊還讀不讀得到最後）**：是。但 repo 裡沒有任何一次實測說「多長開始掉」。兩頁判決都只引用同一筆證據：21 次探測有 20 次漏掉只寫在 skill 的規則（`2026-11-26-todo-skill-injection.md:207`）。那筆證明的是「規則放注入裡才有人守」，不是「多長會失效」。所以數字只能凍結在今天最長那一站，沒有更有根據的錨點。
- **新規則塞不進去**：這是上限的第二個用途，而且是刻意的。`tests/stages.test.js:98-99`：「a rule added here displaces one there first. That is the point.」上限要逼人置換，不是累加。

### 二、現況不只兩道上限

brief 寫兩道，實際查到這些（都在同一塊文字上）：

| 量什麼 | 單位 | 數字 | 位置 |
|---|---|---|---|
| 整塊（樣本表頭、6 種 profile） | bytes | 每站一個，2760–2900 | `lib/stages.js:235`–`:422`，`tests/stages.test.js:1261` |
| 整塊（同一個樣本表頭、4 種 profile） | 字元 | 2640，land 2670，survey 2720 | `tests/render.test.js:582`，`lib/render.js:850` |
| ALWAYS＋本站規則的文字，不含輸出格式 | 字元 | < 2000 | `tests/stages.test.js:102` |
| 本站 `rules` 陣列單獨 | bytes | ≤ 該站 budget | `tests/stages.test.js:1258` |
| ALWAYS | 條數 | ≤ 4 | `tests/stages.test.js:60` |
| 受控主控塊 | 字元 | < 2400 | `tests/render.test.js:826` |
| 表頭的使用者資料 | 字元，執行時截斷 | 筆記 5 條 × 100、next 120 | `lib/registry.js:41-42`、`:53` |

三個重點：

1. **樣本表頭是固定的薄樣本。** `lib/stage-registry.js:36`：任務名 `'rework the colour ramp'`、兩個檔、`others: []`，沒有筆記。所以「每站整塊」實際量的是骨架＋規則。brief 擔心的「表頭變長擠掉規則」在測試裡不會發生，執行時也沒有任何東西會截掉規則（reader 回報 `budget` 只有測試在讀）。
2. **第 4 列永遠不會先響。** 我跑出來本站 `rules` 單獨是 495–980 bytes，對的是 2760–2900。
3. **ALWAYS 只數條數。** 現在是 781 字元／803 bytes，第一條自己就 395 字元；`tests/stages.test.js:85` 的註解還寫 686。條數沒變，長度多了 95。

### 三、量到的數字

單位 bytes，59 字元參考根目錄，各站取最長的 profile。opus reader 跑一次，我用另一支只印不寫的指令重跑一次，兩邊每一格都相同，合計也等於 registry 自己報的 `prompt_bytes`。

| 站 | 表頭骨架 | ALWAYS | ALWAYS 之後的規則列 | output shape | 本站自有（後兩欄相加） | 整塊 | budget | 餘裕 |
|---|---|---|---|---|---|---|---|---|
| survey | 358 | 818 | 1034 | 600 | 1634 | 2810 | 2820 | 10 |
| design | 287 | 816 | 1175 | 431 | 1606 | 2709 | 2790 | 81 |
| plan | 353 | 872 | 1297 | 208 | 1505 | 2730 | 2760 | 30 |
| build | 354 | 818 | 1219 | 330 | 1549 | 2721 | 2760 | 39 |
| verify | 355 | 817 | 1153 | 296 | 1449 | 2621 | 2790 | 169 |
| audit | 357 | 816 | 848 | 696 | 1544 | 2717 | 2790 | 73 |
| land | 356 | 800 | 1376 | 367 | 1743 | 2899 | 2900 | 1 |

讀法：表頭骨架加 ALWAYS 約 1100–1230，占整塊四成出頭，和 11-26 判決用字元算的「約五成固定開銷」方向一致。規則列和輸出格式此消彼長（audit 848＋696，plan 1297＋208），加起來各站落在 1449–1743，所以把這兩塊合成「本站自有」一個數字才合理。brief 的選項 B 只寫三段、漏了輸出格式，我把它歸給本站。

### 四、歷史：這個上限是煞車還是只會往上

`lib/stages.js` 動過 budget 的 commit 共 11 個，我逐筆看過 diff：

- 2026-09-10 `cfc3285fb`：初值 2400 × 3、2500 × 4。
- 調高 8 次：10-30（+50，1 站）、10-31（+50，3 站）、11-07（+20，3 站）、11-10 `86ca67d46`（+290，七站全部）、11-13（+10，1 站）、11-16（+120，3 站）、11-18（land +50）、11-24（survey +60）。
- 調回 2 次：11-16 同一天把那 +120 砍回去。這是唯一一次「文字讓位」。
- 淨結果：各站多了 290–420 bytes，全部發生在 10-30 之後不到四週。

reader 的合計寫「9 個 commit 調高」，把初值那個也算進去了；逐筆是 8 個。其餘都對得上。

字元那道上限同樣在動。`tests/render.test.js:537` 的註解寫「2400 is the third raise on this branch and should be the last」，現在是 2640／2670／2720。三處文件還寫 2400：`docs/90-agent/reference/registry.md:274`、`docs/90-agent/reference/subagents.md:960`、`lib/stages.js:111` 與 `:212` 的註解。

對照組：受控主控塊的 < 2400 在 11-28 撞到時，commit `3a7116b16` 是把一條規則縮短來塞進去。那道上限有在當煞車，所以這次不動它。

### 五、四個選項

- **A（維持現狀）不選。** 七個各站數字都貼著實測，調高一個只是改一行加一句註解。最大的一次成長（+290）來自七站共用的文字，在 A 底下它被攤成七個各站數字一起調，看不出是誰長大了。
- **C（整塊＋本站規則單獨較緊）不選。** 它想防的事（表頭變長擠掉規則）在現行量法下不會發生。而且要保住規則的空間，該封頂的是規則以外的段；給規則自己一個更緊的上限，只會讓規則更沒位置。類似的檢查其實已經有兩條（`:102` 與 `:1258`），其中一條永遠不會響。
- **D（改量法）不選 token，但單位要統一成 bytes。** repo 沒有 tokenizer，測試不能離線算 token。repo 自己的估算式是中文一字一個 token、其他四字一個 token，換成 bytes 是 3 和 4，差距不到三成；用字元量則差四倍。規則幾乎全英文、表頭資料多是中文，bytes 是兩邊都不失真的那一個。這個比例是估算式的假設，我沒有拿真的 tokenizer 驗。
- **B（拆三段）選。** 每一段有自己的主人，超了知道該誰砍。

### 六、B 具體怎麼做

```chartroom
{"chartroom":1,"title":"每輪注入的三段上限","root":"main"}
{"view":"main","title":"每輪注入的三段上限","dir":"LR"}
{"node":"block","in":"main","label":"每輪注入整塊：三段相加 2990 bytes","to":["head","always","own"]}
{"node":"head","in":"main","label":"表頭骨架：上限 360（現在 287–358）"}
{"node":"always","in":"main","label":"ALWAYS 四條：上限 880（現在 800–872）"}
{"node":"own","in":"main","label":"本站自有（規則列＋輸出格式）：上限 1750（現在 1449–1743）"}
{"node":"user","in":"main","label":"表頭的使用者資料：執行時截斷，不算進上面三個數字"}
```

三個數字（bytes，七站同值，都取今天最大值往上取整）：

| 段 | 上限 | 現在 | 誰超了誰砍 |
|---|---|---|---|
| 表頭骨架（`stage rules:` 那行以前） | 360 | 287–358 | 改 `lib/render.js` 表頭的人 |
| ALWAYS（規則區前四列，條數 ≤ 4 保留） | 880 | 800–872，plan 最長 | 改共用規則的人，七站一起受益或受害 |
| 本站自有（ALWAYS 之後的規則列＋output shape） | 1750 | 1449–1743，land 最長 | 改那一站的人 |
| 整塊 | 2990，三者相加，不另外手寫 | 2621–2899 | — |

這樣定的後果要說清楚：

- 今天沒有任何一站要先刪規則。land 剩 7、survey 剩 116、其他五站剩 144–301。這正是「每輪注入依段落給」那條 TODO 說缺的餘裕，而且不是靠調高任何數字得來的。
- 理論上的整塊天花板從 2900 變 2990（多 3%）。要完全不放寬，就把本站自有定 1660（2900 − 360 − 880），代價是 land 要先砍 83 bytes。我沒有選這個，因為「砍哪條規則」是同批第 3 題的事，而且有第 4 題的 eval 在看會不會變差；在改上限的工作裡順手砍規則，會繞過那兩題。
- 規則只往下調：之後規則刪短了，把數字重定到新的最大值；要調高必須是一個看得見的全站決定，不是某一站旁邊的一句註解。
- 這個改動和第一次刪規則要同一批或更早做。歷史上每次多出來的空間都被用到剩 1–169 bytes，先刪規則、上限不動，省下的會被填回去。
- 沒有哪一種上限的形狀擋得住「直接改數字」。B 能做到的是：數字從 7＋3 個變成 3 個、每個都說得出主人、失敗訊息指名該砍哪一段。現在的失敗訊息只報數字（`spends X of Y bytes`），等於請人去調高。

要改的檔：

1. `lib/render.js:849-850`：`REFERENCE_ROOT` 旁放三個常數；`BLOCK_CAP` 改成三者相加（現在是 2640 字元）。
2. `lib/stage-registry.js:48-63`：`promptBytes` 同時回三段的 bytes。切法是 `stage rules:` 那行、其後前 `ALWAYS.length` 列、`output shape:` 那行；我重跑時切開再相加等於整塊。`:102` 的 `prompt_byte_budget` 改成三者相加。`:53` 的註解寫 four，實際是六種 profile。
3. `lib/stages.js:235`、`:273`、`:303`、`:328`、`:353`、`:382`、`:422`：七個 `budget:` 與「raised by…」註解拿掉。`:111`、`:212` 還寫 2400 的註解改對。
4. `tests/stages.test.js`：`:60` 加 ALWAYS 的長度斷言；`:85` 的 686 過時；`:102` 併進本站自有或刪掉；`:1258` 換成三段各自的斷言；`:1261` 留著。失敗訊息寫明哪一段超了、該砍哪裡、不要調高。
5. `tests/stage-registry.test.js:32`：同上一條的整塊斷言。
6. `tests/render.test.js:582`：2640／2670／2720 換成同一組常數；`:537-560` 的註解過時。
7. `skills/registry.json`：重新產生。
8. 文件：`docs/90-agent/reference/registry.md:274`、`docs/90-agent/reference/subagents.md:960`、`skills/fankeel/SKILL.md:279`。
9. `scripts/task.js:1647-1652`、`scripts/input-check.js:188`：讀 `BLOCK_CAP` 印餘裕，單位跟著換。這兩處是 reader 回報的，我沒有打開。

不動的：受控主控塊 < 2400 字元（`tests/render.test.js:826`）；筆記 5 條 × 100 字、next 120 字（`lib/registry.js:41-53`）。

表頭的使用者資料另外有兩個洞，這次不決定：reader 回報任務名沒有長度上限（`lib/render.js:45`），鄰居 session 有幾個就印幾行（`lib/render.js:383`）。這兩個是執行時的行為，不是測試數字能管的；而且鄰居那幾行帶著「檔案重疊」的警告，直接截會把警告藏掉。建議另開一條 TODO，我沒有派人開。

### 七、和同批另外三題的界線

- 第 1 題判 reader 的逐條判定準不準，第 4 題判怎麼驗沒變差，本題都沒碰。
- 第 3 題判先刪還是先分段。本題只回答「照現在整站規則一次給」的情況下上限怎麼定。第 3 題若選分段，「本站自有」改成每一段各自量；三段的拆法和 ALWAYS 的 880 不受影響。
- 第 1、3 題用字元估，本題用 bytes。規則幾乎全英文，同一塊兩個單位差約 100–180，比對時要對齊單位。

### 八、各 reader 找到什麼，抽查結果

- 量測（opus）：上表與量法。抽查 `lib/stage-registry.js:30-63` 相符；我另跑的結果逐格相同。它另外指出 `scratch/mk.js` 只是組 prompt，沒有算拆解。
- 執行時表頭（sonnet）：`budget` 只有測試在讀；筆記、next 有上限，任務名與鄰居行數沒有。抽查 `lib/registry.js:41-53` 相符。它估的最壞表頭約 1.9 KB 是算術，不是量測。
- 各站 budget（sonnet）：七個數字與註解，沒有一條寫上限在防什麼。抽查 `lib/stages.js:212`、`:235` 相符。
- 歷史（sonnet）：commit 清單與結論。抽查 `86ca67d46` 相符；合計多算一次，見第四節。
- 測試（sonnet）：每條斷言的量法、單位、訊息。抽查 `tests/stages.test.js:56-103`、`:1251-1262`、`tests/render.test.js:534-585` 相符。
- 2026-09-10-total-budget（sonnet）：結論是不加總和欄位，擋膨脹靠「cap 只能置換、不能上調」。抽查 `:65-75` 相符。brief 說這頁有 2640 與五成，頁裡沒有，那兩個數字在 11-26 那頁（`:190-200`，已抽查）。
- 11-26 與 11-06 兩頁（sonnet）：都沒有考慮過拆段或換單位，都沒有長度對守規則的實測。抽查 `2026-11-26-todo-skill-injection.md:188-207` 相符。
- 其他判決（sonnet）：brief 的 related 已列三頁，另有四頁判過相鄰的事：`docs/90-agent/judgements/2026-09-10-resume-assertion.md`（resume 塊 < 2600 字元，且記了三種單位並存）、`2026-10-18-gate-report-fields.md`、`2026-11-10-agent-write-path-rules.md`（指出上限是 2640 不是 2400，抽查 `:77` 相符）、`2026-11-24-workflow-users-first.md`。沒有一頁判過「拆三段」或「換單位」本身。
- TODO 與文件（sonnet）：「每輪注入依段落給」那條 TODO 還在等決定（`docs/90-agent/todo/inject-10.md`，抽查相符）；「撞到上限怎麼辦」只寫在程式註解裡，文件與 skill 都沒有。
- 兄弟題（sonnet）：三題的題目與使用者原話。抽查第 3 份 brief `:26-27` 相符。
- token（sonnet）：只有 `scripts/input-check.js:55-62` 的估算式，沒有 tokenizer，沒有每輪 token 的量測。抽查相符。

### 九、沒查到的

- 沒有任何資料說整塊多長時模型開始漏規則，所以 2990 與 1750 是「凍結在今天」的數字，不是量出來的安全線。
- 中文 3 bytes、英文 4 bytes 約一個 token 是 repo 估算式的假設，沒有拿真的 tokenizer 或官方文件核對。
- 真實 session 裡帶滿筆記與鄰居的表頭實際多長，沒有量。
- `tests/stages.test.js:102` 那條（< 2000 字元）各站現在的實際值沒有量。

本題查證過、後面的站還會用到的七條事實已寫進這個任務的 context 檔：
F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/context.md
