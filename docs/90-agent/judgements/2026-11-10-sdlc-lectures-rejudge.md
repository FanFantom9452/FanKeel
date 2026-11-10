---
judged: 2026-11-10T03:08:21.854Z
model: fable 5.2
agent: fankeel-judge
task: "整理兩份 AI 輔助軟體工程 PDF 並與 fankeel 比較"
session: d206b0e7-cee3-478a-bb0b-e3b5e68bde80
stage: survey
human: yes
---

# 73 — 第二輪：使用者說「自己翻不到，都靠 fankeel-ask 去找當初為什麼」，pick 要不要改

## Question

# 73 — 第二輪：使用者說「自己翻不到，都靠 fankeel-ask 去找當初為什麼」，pick 要不要改

html: yes

record: docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md

## Question

第一輪判決（上面的 record，請先讀完整份，含 Summary 第 4、5 節）的 pick 是 A（收窄版）：`scripts/archive.js` 封存 design 頁前，每條編號承諾都要指到一份現行頁、一個具名測試，或寫明放棄，否則不封存；動手前先量 20 份封存 design，缺口不到一成就不做。

判官問使用者：「開新任務動到舊功能時，你有沒有為了知道『當初承諾了什麼』而去翻封存的 design 頁或舊對話？」三個選項：有（照 pick）／沒有（→ pick 改 F）／不確定（→ 只量 20 份）。

使用者沒選，原話回答：

> 目前自己翻不到 全部都是靠 FANKEEL ASK 這個 SKILL 請他去找 還有看看當初是為甚麼這樣

`judge.js answered` 判為分支外。這一輪只問一件事：**依這句回答，pick 該是什麼？**

這句話至少有兩種讀法，判官要決定哪個對、或兩者都要：

1. 洞是真的（等同「有」），而且比想的更痛——使用者本人找不到，只能花一次判官（fable、幾十個 reader）去挖。→ 照 A。
2. 痛點其實是「**找**」而不是「**併回**」：問的是「當初為什麼這樣」，答案在封存 design、decision、judgement 與 commit 裡，只是沒有便宜的入口。→ 也許該借的是一個查詢動作（例如給一個檔或功能，列出碰過它的 design／decision／judgement 與其理由），A 的封存檢查是第二步或不需要。

## Options

- A. 維持第一輪 pick（封存前併回現行頁 + 先量 20 份）。
- A+R. A 照做，另加「為什麼」查詢入口。
- R. 改成只做查詢入口：一個 script（或 survey 的一步）輸入 path 或關鍵詞，回傳碰過它的封存 design、decision、judgement、commit 及各自一行理由；說清楚放哪（survey 站？獨立 script？station 頁？）、怎麼驗證它比「叫一次 fankeel-ask」便宜且找得到。
- M. 只先量：量 20 份承諾落點，同時量「過去多少次 fankeel-ask 是在問『當初為什麼』」（`.fankeel/build/ask/*-brief.md` 與 `docs/90-agent/judgements/` 可數），兩個數字出來再選。
- F. 改為第一輪的備案 F。

判官可以增刪。必須收斂到一個 `pick:`。

## Background

- fankeel 已有的相關入口要先確認（不要重提已有的）：`skills/fankeel-survey/SKILL.md`（第 177 行附近：預設不掃封存頁）、`skills/fankeel-design/SKILL.md`（design 第 5 步讀「上次為何」）、`scripts/docs-check.js`、`scripts/map.js`、`scripts/context.js`、`scripts/conversation.js`、`docs/README.md` 的 `## Judgements` 表、`docs/03-decisions/`、`docs/99-archive/`、`docs/90-agent/judgements/`。
- 已有 TODO 可能重疊：`docs/90-agent/todo/`（例如 docs-1、verify-8、ready-1 等 as-built／索引類），先用 `node F:/ymlab/fankeel-dist/scripts/todo.js list` 看。
- 原則：不加每輪注入；fankeel 長期方向是長成一整套工具。

## Paths to read

- 第一輪 record（全文）。
- 上面 Background 列的檔。
- `.fankeel/build/ask/` 下的 brief 檔名與 Question 段，用來估「問當初為什麼」的比例。

## What counts as an answer

- 說清楚使用者那句話選了哪種讀法、為什麼。
- `pick:` 附可以失敗的成功準則與要改的檔。
- 若 pick 含查詢入口：指出放哪、輸入輸出長什麼樣、與現有 survey/map/context 的關係，和一個「這個查詢回答得了、過去卻花了一次 fankeel-ask」的實例（從 `.fankeel/build/ask/` 找）。

## Answer shape

judge 的七個欄位，`ask human:` 最後（沒有就寫 `nothing`）；`## 白話` ≤600 字；`## Summary` 放各選項比較表與證據。全部繁體中文。

## Answer

pick: R（收窄版）——先做「當初為什麼」查詢指令 `scripts/why.js <詞或路徑>...`，A 不取消、降為第二、只留不改檔的「先量」。指令全文掃 decision、archive、judgement、todo、records 五類頁並加 `git log`，最新在前、每筆一行（日期、種類、`path:line`、命中的那一行），上限 20 筆。成功準則（可以失敗）：重放四個過去花了判官的詞 `pane-12`、`update_plan`、`pstack`、`karpathy`，答案所在的頁或 commit 要在前 20 筆內，四中至少三，不派模型、5 秒內回來；不到三個就不出貨。要改的檔：新增 `scripts/why.js` 與 `tests/why.test.js`，`lib/docsearch.js`（角色改由呼叫端指定，station 預設不變），`skills/fankeel-ask/SKILL.md`（寫 brief 前先跑），`skills/fankeel-survey/SKILL.md:330-339`（history lens 多跑這支）。
why: 使用者的原話答的是「找」和「為什麼」，不是「承諾沒併回」：他自己找不到，每次靠判官去翻、去看當初的理由。A 讓未來的承諾寫進現行頁，卻不會讓 495 份封存頁、111 份決策、131 份判決變得找得到。
  現有入口都接不住（我開過或跑過）：station 搜尋只收 reference 與 decision（`lib/docsearch.js:13`）；`survey.js` 四類全開查 `update_plan` 回「Nothing matched」，同一個詞 grep 在 6 份文件裡有 44 處；`docs-check.js docs-for scripts/archive.js` 列 79 頁，沒有理由也沒有 commit；design 第 5 步只讀 map（`skills/fankeel-design/SKILL.md:211-217`）。
  量到的比例：131 份 brief 純問舊事 0 份、要先挖歷史 9 份（reader 分類）；130 份判決有 66 份引用更早的判決、44 份引用 decision。所以主要用途是寫 brief 與 survey 的 history lens 先查，不只是省掉判官。
  A 的前提變弱：169 份封存 design 只有 16 份有編號清單行（我 grep 的，寬鬆）；57 項未結 TODO 沒有一項蓋到 R 或 A（reader 讀清單與關鍵字）。
  reader 引的 `.fankeel/build/ask/19-pane-bg-list-brief.md:24` 行號不對，那句在 `:11`；內容無誤。
would flip if: 重放四個詞找到不到三個 → 查詢找不到答案，pick 退回 M（只量，不做）。
  使用者說被咬到的是「承諾沒寫進現行頁」而不是找不到理由，且量 20 份的缺口過一成 → A 與 R 並列（A+R）。
unread: 34＋88 份歸為「非歷史」的 brief 只讀了 Question 段；約 110 份判決只讀標題與 pick；`docs/03-decisions/`、`docs/99-archive/` 各只抽 2 頁；57 項 TODO 多數只看標題；`scripts/task.js`、`tests/archive.test.js` 只 grep；過去對話的逐字稿沒讀，所以「session 沒叫判官、自己 grep 找歷史」的次數沒量；`judge-checklist-brief.md`、`judge-readers-brief.md` 兩份無編號 brief 沒分類。
delegated: 11 個 reader（hook 把名稱改寫成 `fankeel-reader`）。
  sonnet：`docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md` 全文。
  sonnet：`skills/fankeel-survey/SKILL.md`、`skills/fankeel-design/SKILL.md`、`skills/fankeel-ask/SKILL.md`、`agents/fankeel-judge.md`、`agents/fankeel-reader.md`、`lib/profile.js`。
  sonnet：`scripts/archive.js`、`scripts/docs-check.js`、`scripts/map.js`、`lib/map.js`、`.fankeel/map.md` 前段。
  sonnet：`scripts/context.js`、`scripts/conversation.js`、`scripts/judge.js`、`scripts/survey.js`、`lib/docsearch.js`、`lib/blame.js`、`lib/handoff.js`、`scripts/` 檔名清單。
  sonnet：`docs/README.md`、`docs/03-decisions/`、`docs/99-archive/`、`docs/90-agent/judgements/`、`.fankeel/docs.json`。
  opus：`.fankeel/build/ask/` 編號 36 以下 93 份 brief 與對應判決。
  opus：`.fankeel/build/ask/` 編號 37–72 共 38 份 brief 與對應判決。
  sonnet：`docs/90-agent/judgements/` 130 份紀錄分類。
  sonnet：`todo.js list` 與 `docs/90-agent/todo/` 的 docs-1、verify-8、ready-1、survey-2、ponytail-1、archive-1。
  sonnet：git 歷史、`docs/90-agent/records/`、`docs/90-agent/todo/archive-1.md`。
  sonnet：`lib/chartroom/`、`docs/90-agent/reference/plain-language.md`、`lib/judgepage.js`、`scripts/judge.js`、`lib/askhuman.js`。
checklist: 1 第一輪 A 與 F 的定義、第 4、5 節：answered。
  2 survey 掃不掃封存頁、有無「路徑→碰過它的頁」：answered（預設排除四類；沒有這一步）。
  3 design 第 5 步讀什麼：answered（只讀 map，brief 寫的「讀上次為何」不準）。
  4 一次 ask 的成本、是否本來就是查歷史的入口：answered（fable 判官加 reader；skill 沒提查歷史）。
  5 `archive.js` 封存前檢查什麼：answered（只查檔案在不在、有無追蹤，不讀內文）。
  6 `docs-check.js`、`map.js` 有無查詢模式：answered（`docs-for` 有，但只認符號；map 沒有）。
  7 有無既有的「為什麼」入口：answered（沒有）。
  8 文件樹的規模與 grep 是否夠用：answered（冷門路徑 10 頁可用，`guard.js` 192 頁太多）。
  9 brief 裡問「當初為什麼」的比例與實例：answered（0 純問、9 份部分；四個實例）。
  10 判決紀錄交叉核對：answered（嚴格 8 份、寬鬆至多 14 份，約 110 份只看標題）。
  11 重疊的 TODO：answered（沒有）。
  12 路徑→commit→任務→頁的鏈：answered（近期走得通，2026-10-09 以前沒有任務編號）。
  13 回覆格式：answered。
ask human:
  - q: 你說「自己翻不到」的時候，是想自己在監控站的文件頁搜，還是叫 session 幫你查就好？
    option: 叫 session 查就好 (assumed)
      pro: 只要一支指令，不動監控站，也不改「搜尋只收現行文件」那條規定。
      con: 你不在對話裡的時候，仍然沒有自己查的入口。
    option: 我也要自己在監控站文件頁搜 → pick 仍是 R，另加一步：文件頁搜尋多一個「含歷史紀錄」開關，改 `lib/docsearch.js` 的呼叫與文件頁畫面
      pro: 不開對話也能找到封存頁與判決。
      con: 多做一塊畫面，而且歷史頁的每筆命中都要標明「當時的紀錄」，否則會被當成現況。
    reason: 這是你平常在哪裡找東西的習慣，repo 沒有紀錄你在哪個畫面找過、找不到。

## 白話

建議先做一個「查當初為什麼」的指令；封存前的檢查排第二，先量再決定。
這像圖書館沒有目錄：書都在架上，你卻只能請館員整間翻一遍。你的回答說的就是這件事，因為你要找的是當初的理由，卡住的是找不到。
封存前的檢查用來確認新承諾寫進了現行文件，所以幫不了你找舊理由。
我們數了過去 131 次提問：沒有一次只問舊事，但有 9 次得先挖舊紀錄，而且一半的判決引用了更早的判決。
現有工具查不到：監控站的搜尋只收現行文件；我們用掃描指令查一個寫在 6 份文件裡的詞，結果是「沒有」。
做完後用四個過去的問題重放，至少要找到三個，否則不出貨。

## Summary

```chartroom
{"chartroom":1,"title":"查「當初為什麼」的路","root":"main"}
{"view":"main","title":"先查再問：多數時候不必叫判官","dir":"LR"}
{"node":"q","in":"main","label":"想知道：當初為什麼這樣"}
{"node":"old","in":"main","label":"現在：叫一次判官，再派多個 reader 去翻"}
{"node":"why","in":"main","label":"之後：先跑查詢指令（不派模型，幾秒）","shape":"round"}
{"node":"rows","in":"main","label":"列出判決、決策、封存頁、TODO、commit，最新在前"}
{"node":"ans","in":"main","label":"看得出理由：直接回答"}
{"node":"judge","in":"main","label":"要權衡：才叫判官，brief 附上查到的列"}
{"edge":"e1","in":"main","from":"q","to":"old","label":"現在","arrow":"end","dash":true}
{"edge":"e2","in":"main","from":"q","to":"why","label":"之後","arrow":"end"}
{"edge":"e3","in":"main","from":"why","to":"rows","arrow":"end"}
{"edge":"e4","in":"main","from":"rows","to":"ans","arrow":"end"}
{"edge":"e5","in":"main","from":"rows","to":"judge","arrow":"end","dash":true}
```

### 1. 那句話選哪種讀法

選讀法 2 為主，讀法 1 只成立一半。

- 第一輪問的是「有沒有為了知道**當初承諾了什麼**去翻封存 design 或舊對話」（`docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md:116`）。
- 使用者答的是三件事：自己翻不到；都靠 fankeel-ask 去找；找的是「當初是為甚麼這樣」。
- 所以成立的是「歷史對他有用」，這是讀法 1 的一半。不成立的是「痛在承諾沒併回現行頁」：他要的是理由，不是承諾清單。
- 理由照 fankeel 自己的規定不住在現行 reference 頁。第一輪也寫了「design 明文不歸為 reference，封存後也不再被讀」（同檔 `:515`）。A 做完之後，理由仍在封存頁、決策與判決裡，仍然要找。
- A 只管之後新封存的頁。已經在庫的 495 份封存頁、111 份決策、131 份判決（我數的）不會因為 A 變得找得到。

### 2. 已有的入口，以及為什麼接不住

| 入口 | 它做的事 | 為什麼不是「為什麼」查詢 | 出處 |
|---|---|---|---|
| station 文件頁搜尋 | 全文搜尋，回片段 | 只收 `reference` 與 `decision`，封存、判決、計畫故意排除；只有網頁，沒有指令 | `lib/docsearch.js:2-7`、`:13`（我開過） |
| `survey.js <詞>` | 列檔名、宣告、文件標題 | 預設排除 archive、plan、decision、report；全開之後也不搜內文 | `scripts/survey.js:46`（我 grep 過）；實跑見下 |
| `docs-check.js docs-for <路徑>` | 列出把這個檔當依據的頁 | 只認符號與 `source_of_truth`；沒有理由、沒有 commit | `scripts/docs-check.js:131-155`（我開過）；實跑見下 |
| survey 的 history lens | 一個 reader 跑 `git log -S` 與 `git blame` | 只有 architectural 類才跑；只讀 commit，不讀決策與判決 | `skills/fankeel-survey/SKILL.md:330-339`（我開過） |
| design 第 5 步 | 讀 `.fankeel/map.md` 查有無牴觸現行頁 | 不查理由；map 對封存頁只給一個總數 | `skills/fankeel-design/SKILL.md:211-217`（我開過） |
| `docs/README.md` 的 `## Judgements` 表 | 每份判決一列：問題首行與連結 | 沒有路徑或關鍵詞欄；不少列的首行是「問題」「Brief: …」 | reader 回報 `scripts/judge.js:120`、`docs/README.md:806-945` |
| `context.js` | 單一任務內的已驗證事實，上限 40 條 | 不跨任務，不能查 | reader 回報 `scripts/context.js:78`、`:25` |
| `conversation.js` | 匯出一個 session 的對話 | 沒有搜尋，一次一個 session | reader 回報 `scripts/conversation.js:16-17` |
| `fankeel-ask` | 一個 fable 判官加多個 reader | 能找到，但每次都是整組模型；skill 也沒把它寫成查歷史的入口 | `skills/fankeel-ask/SKILL.md:25-29`（我開過） |

我實跑的三個結果：

- `survey.js --include-role archive,plan,decision,report update_plan` 回「Nothing matched」。同一個詞用 grep 在 `docs/` 有 44 處、6 份檔，其中三份正是 brief 31 與 33 的答案所在：`2026-10-16-desktop-task-list.md`、`2026-10-25-host-task-list-stages.md`、`2026-10-25-desktop-list-vs-build-plan.md`。
- `survey.js pane-12` 預設就找得到 `docs/90-agent/todo/pane-12.md`，因為檔名命中。所以檔名對得上的詞現在查得到，寫在內文裡的詞查不到。
- `docs-check.js docs-for scripts/archive.js` 列出「79 pages mention a symbol it declares」，沒有排序、沒有理由。

brief 的 Background 有兩處與檔案不符：

- 「design 第 5 步讀上次為何」：skill 的第 5 步只讀 map。這句話出自第一輪 Summary 的推論（同檔 `:516`），不是 skill 原文。
- 「docs-1、verify-8、ready-1 等 as-built／索引類」：三項分別是流程圖腳本生成、資料庫 ERD、gate 頁顯示 AI 決策，都不重疊（reader 回報 `docs/90-agent/todo/docs-1.md:12`、`verify-8.md:4`、`ready-1.md:8`）。`survey-2` 是把 graphify 接成程式碼結構查詢（`docs/90-agent/todo/survey-2.md:14`，我開過），也不是理由查詢。

### 3. 量到的數字（M 要量的那一半已經量完）

| 量的東西 | 數字 | 誰量的 |
|---|---|---|
| brief 總數 | 134 份；分類 131 份 | 我數檔案；兩個 opus reader 分類 |
| 純問「當初為什麼」 | 0 份 | reader 分類 |
| 前瞻的題目，但必須先挖歷史 | 9 份（19、31、33、兩份編號 1、37、46、57、61） | reader 分類 |
| 判決紀錄交叉核對 | 130 份中純問 2、部分 6；寬鬆算至多 14 | sonnet reader，約 110 份只看標題與 pick |
| 判決引用更早的判決 | 66／130 | reader 的 grep |
| 判決引用 decision 頁 | 44／130 | 同上 |
| 判決引用封存頁 | 16／130 | 同上 |
| 判決引用 `git log` | 37／130 | 同上 |

怎麼讀這些數字：

- 「全部都靠 fankeel-ask」不等於「很多次 ask 只為了查歷史」。純查歷史的 ask 幾乎沒有。
- 但一半的判決要先讀更早的判決。那份「先讀這些」的清單是寫 brief 的 session 每次自己湊的，例如 `docs/90-agent/judgements/2026-10-25-desktop-list-vs-build-plan.md:27` 的「先前的判決（先讀，不要重做）」（我開過）。
- 所以查詢指令的主要用途是寫 brief 前與 survey 的 history lens 先查。省掉整次判官的情形一年不會多，這一點要老實說。

### 4. 選項比較

| 選項 | 解決使用者說的事嗎 | 關鍵證據 | 判定 |
|---|---|---|---|
| A 封存前併回 | 不直接。管未來的承諾落點，不回答「為什麼」，也不讓舊頁找得到 | 169 份封存 design 只有 16 份有編號清單行；第一輪樣本只有 3 份、8 條 | 降為第二，只留「先量」 |
| A+R | 會，但把一件還沒量過的事綁進同一個任務 | A 的缺口數字還沒有 | 不取 |
| R 查詢入口 | 會 | 四個重放實例；三個現有入口實測都查不到 | 取 |
| M 只先量 | 兩個數字中，ask 那個已量完 | 第 3 節 | 併入：ask 那半已有；承諾那半留給 A |
| F 禁 CDN 擴大 | 與這句回答無關 | 使用者沒有說「沒有」 | 不取，維持第一輪的「小借」地位 |

### 5. R 長什麼樣

放哪：獨立指令 `scripts/why.js`，全文掃描沿用 `lib/docsearch.js` 已有的搜尋與片段邏輯，角色清單改由呼叫端傳入。station 的預設不變。

輸入：`node scripts/why.js <詞或路徑>... [--limit 20]`。

- 多個詞取交集，用來收窄 `guard.js` 這種 192 頁都提到的詞（reader 的 grep 計數）。
- 詞是已追蹤的檔案路徑時，加跑 `git log --follow -- <路徑>`。
- 其他詞加跑 `git log -i --grep=<詞>`。

輸出：一行一筆，最新在前。

- 欄位：日期、種類（決策、封存設計、封存計畫、判決、TODO、任務紀錄、commit）、`path:line` 或 commit 短碼、命中的那一行。
- commit 帶 `Fankeel-Task:` 的，接上 `docs/90-agent/records/task-<編號>/`。
- TODO 有 `done.sha` 的，接上那個 commit（`docs/90-agent/todo/archive-1.md:7-8`，我開過）。
- 歷史頁每筆標「當時的紀錄」。`lib/docsearch.js:6-7` 排除它們的理由正是怕被當成現況。
- 結尾兩行：還有幾筆沒列；掃不到什麼。

以 `pane-12` 示意（各行內容是我開過或跑過的，版面是示意）：

```text
why: pane-12 — 最新在前
2026-10-17 TODO    docs/90-agent/todo/pane-12.md:22  不做了。使用者說 Desktop 內建的 preview 已經能偵測並打開本機網頁服務…
2026-10-17 commit  27139b7fc  docs(todo): close the station.md references and the Pane web-service button
2026-10-16 commit  1bf80937b  docs: judgement and TODO — the Pane shows a button for a local web server
沒掃的：聊天裡做的決定；2026-10-09 以前的 commit 沒有任務編號
```

誰叫它，都不是每輪注入：

- `skills/fankeel-ask/SKILL.md` 的寫 brief 步驟：先跑，把結果貼進 Background。ask 只在使用者打指令時載入。
- `skills/fankeel-survey/SKILL.md:330-339` 的 history lens：那個 reader 多跑這支。只有 architectural 類任務會碰到。
- 使用者直接問「當初為什麼」時，session 先跑它。

與現有工具的關係：

- `survey.js` 找「現在有什麼」：檔名、宣告、標題。`why.js` 找「過去寫了什麼」：內文與 commit。兩者不互相取代。
- map 對封存只給總數。`why.js` 是進封存的逐頁入口。
- `docs-for` 回答「改這個檔會讓哪頁變假」，往前看。`why.js` 回答「這個檔以前為什麼這樣」，往後看。
- 查到而且這個任務後面要用的列，照舊用 `context.js add` 記下。

老實的限制：

- 指令回的是命中的那一行，不是整理好的理由。理由是散文，抽不出來（reader 走過一次鏈：5 步、2 次猜）。
- commit→任務這一段只對近期有效。全部 6813 個 commit 中 164 個帶 `Fankeel-Task:`（我數的），最早 2026-10-09；最近 300 個裡 24% 沒有（reader 回報）。
- 需要權衡的題目仍要判官。例如 brief 61 的 Q4：查得到三份相關紀錄，選哪個方案仍要比（reader 回報 `2026-11-05-slim-quality-away-stops-review.md:93`）。

### 6. 「這個查詢答得了、過去卻花了一次 fankeel-ask」的實例

| 詞 | 當時的 brief | 答案所在 | 我核對了什麼 |
|---|---|---|---|
| `pane-12` | `.fankeel/build/ask/19-pane-bg-list-brief.md:11`、`:18`「pane-12 為什麼放棄」 | `docs/90-agent/todo/pane-12.md:22`「不做了…Desktop 內建的 preview 已經能…重複」 | 兩處都開過；`git log --grep` 有 2 個 commit |
| `update_plan` | brief 31、33「之前不是說過…」（`2026-10-25-desktop-list-vs-build-plan.md:24`） | `2026-10-16-desktop-task-list.md`、`2026-10-25-host-task-list-stages.md` | grep 命中 7 處與 17 處；`survey.js` 全開回「Nothing matched」 |
| `pstack` | `.fankeel/build/ask/61-slim-quality-away-stops-review-brief.md:38`「Find what "pstack problem" means in this repo's history」 | 三份檔名帶 pstack 的判決 | brief 那行開過；`git log --grep` 有命中 |
| `karpathy` | brief 37「has such a comparison already been done in this repo」 | commit `2d0ee2b55` 與 `tests/stages.test.js:106-123` | `git log --grep` 列出 `2d0ee2b55`（2026-08-22）；測試檔沒開 |

`karpathy` 的答案有一半在程式註解裡，只掃文件會答「沒有」，所以指令一定要帶 `git log`。

### 7. 成功準則（都可以失敗）

1. 重放：上表四個詞，答案所在的頁或 commit 要出現在前 20 筆。四中至少三，否則不出貨。
2. 成本：每次不派任何模型，5 秒內回來。reader 量到 grep 每次 0.26–0.55 秒、`git log -- <路徑>` 1.1 秒。對照一次 ask：一個 fable 判官加 reader，這一輪 11 個，第一輪 30 個。
3. 不淹沒：查 `guard.js` 時輸出不超過上限，並說出還有幾筆沒列。
4. 用得上：之後 20 份 brief 裡，凡是要先挖歷史的，Background 要帶著 `why.js` 的列。基準是 131 份中 9 份。20 份裡一次都沒用到，就把指令拿掉。

### 8. A 現在的位置

- 不取消。第一輪的三步驗證照舊（同檔 `:518-521`），但不排在 R 前面，也不與 R 綁成同一個任務。
- 先量那一步需要先定義「承諾」長什麼樣：169 份封存 design 裡，行首是「數字加點」的只有 16 份。我的 grep 很寬鬆，表格或其他寫法沒算進去。
- `scripts/archive.js` 今天完全不讀內文，這一點第一輪說得對（reader 回報 `scripts/archive.js:46-59`、`:26-34`）。

### 9. 抽查結果

每個 reader 我各開了一處：

- 第一輪紀錄 `:82-89`、`:507-521`：與 reader 引的一致。
- `skills/fankeel-design/SKILL.md:211-217`：一致。
- `scripts/docs-check.js:131-155`：一致。
- `lib/docsearch.js:13`：一致。
- `.fankeel/build/ask/19-pane-bg-list-brief.md:24`：**不一致**。第 24 行是選項 B，reader 引的那句在第 11 行。
- `docs/90-agent/todo/pane-12.md:22`：一致。
- `.fankeel/build/ask/61-slim-quality-away-stops-review-brief.md:38`：一致。
- `docs/90-agent/judgements/2026-10-25-desktop-list-vs-build-plan.md:24`：一致。
- `docs/90-agent/todo/survey-2.md:14`：一致。
- `docs/90-agent/todo/archive-1.md:7-8`：一致；reader 說判決連結在第 18 行，實際在第 19 行。
- `lib/judgepage.js:13-27`、`docs/90-agent/judgements/2026-11-03-suite-parallel.md:82-94`：一致。

數字差異：

- reader 說封存 design 有 175 份，我用 `*-design.md` 數是 169 份，與第一輪相同。
- reader 說帶 `Fankeel-Task:` 的 commit 有 163 個，我數到 164 個，總數 6813。期間有新 commit 進來。

### 10. 沒查到的

- 過去的對話逐字稿沒讀。session 沒叫判官、自己 grep 找歷史的次數不知道，實際需求可能比 9／131 高。
- 判決的分類有約 110 份只看標題與 pick。
- `why.js` 還沒寫，第 5 節的輸出是示意；頁名命中但內文沒有該詞時要顯示哪一行，留給 design 站。
- `docs-for` 會不會掃封存頁，reader 沒測；我實跑的輸出裡有 `docs/99-archive/` 的頁，所以會。
- 這一輪有一道複合指令被 guard 擋下（判為寫入），我改成分開的唯讀查詢重跑，結果如上。

已記進這個任務 context.md 的六條事實：`lib/docsearch.js:13`、`scripts/docs-check.js:131`、`skills/fankeel-survey/SKILL.md:330`、`skills/fankeel-design/SKILL.md:211`、`docs/90-agent/todo/pane-12.md:22`、`docs/90-agent/todo/archive-1.md:8`。

相關檔案：

- F:\ymlab\fankeel\.fankeel\build\ask\73-sdlc-lectures-rejudge-brief.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-10-sdlc-lectures-vs-fankeel.md
- F:\ymlab\fankeel\lib\docsearch.js
- F:\ymlab\fankeel\scripts\survey.js
- F:\ymlab\fankeel\scripts\docs-check.js
- F:\ymlab\fankeel\scripts\archive.js
- F:\ymlab\fankeel\skills\fankeel-ask\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-survey\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-design\SKILL.md
- F:\ymlab\fankeel\docs\90-agent\todo\pane-12.md
- F:\ymlab\fankeel\.fankeel\build\task-20261110T021506\context.md

## 人類的回答

answered: 2026-11-10T03:10:48.127Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說「自己翻不到」的時候，是想自己在監控站的文件頁搜，還是叫 session 幫你查就好？ | 叫 session 查就好 | 叫 session 查就好 | 照 pick: |
decision: 照 pick:

