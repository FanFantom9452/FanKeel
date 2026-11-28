---
judged: 2026-11-28T00:14:57.782Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: c75ccb31-eb14-4daf-a6af-af112952d50a
stage: ask
human: yes
related: docs/90-agent/judgements/2026-11-19-design-diverge-first.md, docs/90-agent/judgements/2026-11-19-design-entry-gate.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md, docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md, docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md, docs/90-agent/judgements/2026-11-19-station-desktop-ia.md, docs/90-agent/judgements/2026-11-26-station-desktop-replan.md, docs/90-agent/judgements/2026-11-26-design-extract-census.md, docs/90-agent/judgements/2026-11-04-design-skills-survey.md, docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md, docs/90-agent/judgements/2026-10-23-station-skeleton-stack.md
---

# 前端設計該不該改成「先收集通用版型模板，再從模板調整」？

## Question

related: docs/90-agent/judgements/2026-11-19-design-diverge-first.md, docs/90-agent/judgements/2026-11-19-design-entry-gate.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md, docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md, docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md, docs/90-agent/judgements/2026-11-19-station-desktop-ia.md, docs/90-agent/judgements/2026-11-26-station-desktop-replan.md, docs/90-agent/judgements/2026-11-26-design-extract-census.md, docs/90-agent/judgements/2026-11-04-design-skills-survey.md, docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md, docs/90-agent/judgements/2026-10-23-station-skeleton-stack.md

# 前端設計該不該改成「先收集通用版型模板，再從模板調整」？

## Question

使用者（本專案唯一開發者）觀察：fankeel 的前端設計任務（主要是監控站 station 與 Pane），雖然已經在 design 站先把使用者、user story、驗收定義出來，但做下去之後常發現**一開始畫的頁面版型（整體 layout／外框導覽）方向就錯了**。當時想「先試試看往下做」，結果做完、真的放到系統上用，才發現不對，等於整輪白做。

他的直覺：這種內部系統（dashboard、管理後台、監控台）業界本來就有很多通用模板；fankeel 的 design skill 為了「避免模板化」而刻意從零發想，可能反而是問題。他提議：**盡量多收集一些通用版型模板，收集完之後再從模板去做調整。**

請判斷：
1. 觀察是否成立——翻過去的前端設計任務，版型方向錯、事後整輪重來的情況是否真的反覆發生？錯在哪一層（外框導覽／頁面骨架／區塊內容／視覺風格），在哪個時點才被發現？
2. 根因是不是「沒從模板起步」，還是別的（例如方向草圖只看畫面不接真資料、沒在真系統上試、user story 沒落到畫面、同類產品查得不夠）？
3. 該怎麼改 fankeel-design。

## Options

- **A — 版型模板庫先行**：建一份內部系統常見版型的模板庫（如 sidebar+內容、頂部 tab、master-detail、三欄、卡片牆、看板…每個附來源截圖與適用情境）。design 站先依 user story 從庫中挑 2–3 個版型當骨架，再調整；「避免模板化」只管視覺風格，不管骨架。
- **B — 不建庫，強化現有「查三個同類產品」**：每次方向草圖前照舊派 researcher，但改成必須找到同類內部系統的真實版型並以其骨架為起點，不另建常設庫。
- **C — 版型與內容分開兩關**：先只決定版型骨架（用模板或同類產品，灰框、塞真資料），在真系統上點過一輪、使用者確認骨架後才畫細節；問題被視為「驗證太晚」，不是「沒模板」。
- **D — A＋C**：模板庫提供骨架候選，骨架先用真資料在真系統上試一輪，再進細節。
- 判官可提出其他選項。

## Background

- 過去 station 相關設計（docs/99-archive）至少有：2026-09-05 at-hand、09-08 shell、09-14 three-levels、09-23 home、09-26 redesign、10-01 layout、10-08 chartroom、10-16 dashboard、10-21 focus、10-21 redesign、10-28 shell、11-12 station-v2、11-17 station-react、11-23 mobile-station、11-27 station-v3（`*-design.md`），檔名含 station 重做類的 archive 共 73 份；`assets/station*` 自 2026-09 起 639 筆 commit。11-19 station-redesign 系列（j1、j2…）、11-18 station-rework 也在 archive。
- 現行設計流程：`F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md`、`direction.md`（關卡 A「先看四個方向」→ direction.md:88 派 researcher 查三個同類產品 → 四張方向草圖）、`design-guide.md`、`mockup.md`、`rules/`、`scenes/`（destructive、edit-save、search-filter、wait-feedback）、`catalog/include.json`、`catalog/exclude.json`。
- 使用者記憶中的偏好（使用者說過的）：設計跟著產品走、研究同類 app、**不要固定配方**（app-design-how-user-wants-it）；設計從使用者、user story、驗收、量級開始；先畫方向再問；盡量視覺化，改畫面前新舊並排、reviewer 說可以不等於使用者說可以。fankeel 長期方向是長成一整套工具。
- 已收集的設計素材：TikTok @ux_snacks、@uxerflow、@ux_dose、@janm_ux、@designmotionhq 已抽完（`.fankeel/build/ask/*-corpus.md`），`docs/90-agent/reference/design-sources.md` 與 `design-sources/`。11-26 design-extract-census 定了「產品層 10 模組＋場景層」。
- 近期任務的 design.md 範例：`docs/90-agent/records/task-20261127T211413/design.md`、`docs/90-agent/records/task-20261127T172551/design.md`（含 `## Use` 與 role/flow 表）。
- 使用者原話（語音轉文字）：「一開始 Mark 號的方向是錯的就是這個前端網頁的版型……一開始想說沒關係就先試試看往下滑，結果滑完真的用到真的系統上之後，啊玩得不對……這種內部系統其實它應該都會有很多通用的模板，雖然我們的 design skills 是為了避免模板化，那或者是說我們盡量多收集一些模板，然後收集完成之後再去做調整。」（「Mark 號」應為 mockup。）

這是開放題：請把名詞換成動詞（例如「挑版型」→「讓使用者在真資料上點過骨架」），再從另一個領域借一兩個候選做法（例如建築的平面圖先於裝修、遊戲業的 greybox／whitebox 關卡、出版業的版式網格）；借的是做法，不是扮演角色。最後仍收斂到單一 `pick:`。

## Paths to read

- `docs/99-archive/*station*-design.md`（上列 15 份左右）與對應 `*-design` 之後的重做紀錄，找出版型被推翻的那幾輪：推翻原因、在哪一站／哪一步發現
- `git log --oneline -- assets/station-v2 assets/station-v3 assets/station*`（看重做的節奏）
- `docs/90-agent/judgements/`：related 行列的 11 份
- `F:/ymlab/fankeel-dist/skills/fankeel-design/` 全部（SKILL.md、direction.md、design-guide.md、mockup.md、rules/、scenes/、catalog/）
- `docs/90-agent/reference/design-sources.md`、`docs/90-agent/reference/design-sources/`、`docs/90-agent/reference/station.md`
- `docs/90-agent/records/task-20261127T211413/design.md`、`docs/90-agent/records/task-20261127T172551/design.md`
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/app-design-how-user-wants-it.md`、`design-starts-from-users.md`、`visual-first-no-silent-redesign.md`、`mockup-before-design-questions.md`

## What counts as an answer

- 先用 archive 的證據回答「觀察是否成立」：列出版型被推翻的輪次（日期、哪個 design、推翻原因一句、發現時點），至少 3 輪，數不到就說數不到。
- 根因判斷要指出現行流程哪一步該擋下卻沒擋（path:line）。
- pick 必須說清楚「模板」在流程裡的位置，以及怎麼不違反使用者「不要固定配方」的偏好。
- 給出要改的檔與段落（path:line），以及一個可以失敗的成功判準（例如「下一個前端任務在 build 之前就換掉版型的比例」或「版型在 build 後被推翻的次數」）。

## Answer shape

七欄照判官格式，`ask human:` 最後（有需要使用者拍板的取捨才問，例如模板庫要不要真的建、收集範圍）；然後 `## 白話`（600 字內，繁體中文）；然後 `## Summary`。

## Answer

pick: D 的改良版 — 版型與細節分兩關（選定方向後，先把骨架做成灰框＋真資料量＋可點的頁面，使用者把每條 Use 流程走過、說可以，才畫細節 mockup），模板只做成約 8–10 張「骨架卡」，位置在四張方向草圖的起點候選；不建大型截圖模板庫。
why: 觀察成立，但錯的不是「沒模板」：L1/L2 版型在實際使用後被推翻至少三次（10-21、11-12、11-26），另有三次是完整 mockup 畫完才被整個否定（11-18、11-19、11-27）；每次原話都是「畫面太多／要上下滑／分類不清／資料量大」，只有真資料量下才看得到。
  該擋沒擋的是 gate B：草圖「decides where things sit」（direction.md:178），卻是靜態、只畫第一屏、不畫狀態，並明文豁免最長最短值與 data-extremes（direction.md:171-173、:184、:193-194）；選定後直接畫完整 mockup（direction.md:231-233），資料可以「else made up」（mockup.md:27）。
  用過真資料加可點原型的兩輪目前沒被推翻：11-23 /m（846 筆真實提問）與 11-27 /v3（先蓋、在 live data 上調，v3-design.md:31）；樣本只有兩輪，v3 才上線一天。
  模板是次要缺口：skill 對版型只有禁止（exclude.json 13 條版面套路、design-guide.md:32）沒有正面骨架，precedent 只是 `借：` 標籤（direction.md:141），`precedents: none` 也放行（:100）；沒有任何紀錄把推翻歸因於缺模板。
  不違反「不要固定配方」：記憶否定的是「a fixed pattern applied everywhere」（app-design-how-user-wants-it.md:23），同檔要求先想真實量級、先殼再可點原型（:17、:18、:24）；骨架卡是每次依工作與資料量挑的多張候選，「至少一張不借」與「維持現狀」照留。抽查不符一處：archive-1118-1119 引的 task-20261119T031644/design.md:14 那句原話在手機 /m 情境段，不是在說 v2 桌面版錯在哪。
would flip if: 走過「真資料骨架試走」的畫面（/v3 或 /m）仍在實際使用後被整個換版型 → 問題不在驗證太晚，改回查使用者與工作定義，或改 A。
  實際整理後常見骨架不是 8–10 張收得完的封閉集合（這次沒有上網查證）→ 拿掉骨架卡，只留兩關分開（C）。
unread: 沒派 researcher 上網查（Bash 指令長度上限約 8K 字元，派工清單被迫縮到 14 個 reader）；「已發表的設計系統各有一小組頁面排法」是我自己的知識，這次未查證。`.fankeel/build/ask/*-corpus.md` 沒讀。`docs/90-agent/reference/design-sources/rows.jsonl`（161 筆 grep 命中）與 dmhq-fill.json 沒讀內容。`docs/90-agent/reference/station.md` 只 grep，沒讀本文。記憶檔 design-starts-from-users、visual-first-no-silent-redesign、mockup-before-design-questions 由 reader 摘要、無行號，我只開了 app-design-how-user-wants-it。09–10 月各輪的 plan／build／verify 頁大多沒讀；11-19 j 系列 plan 沒讀；任何 mockup HTML 都沒開；`docs/90-agent/reports/2026-11-24-station-history.md`（replan:131 轉引）沒開。docs/99-archive 裡找不到 11-18 rework 與 11-19 redesign 的 `-design.md`（reader 改讀 docs/90-agent/plans 與 .fankeel/build 的紀錄）。
delegated: docs/99-archive/2026-09-05-station-at-hand-design.md、2026-09-08-station-shell-design.md、2026-09-14-station-three-levels-design.md、2026-09-23-station-home-design.md（只讀開頭 30–50 行，sonnet）；2026-09-26-station-redesign-design.md、2026-10-01-station-layout-design.md、2026-10-08 chartroom design、2026-10-16-station-dashboard-design.md、2026-10-21-station-focus-design.md、2026-10-21-station-redesign-design.md（sonnet）；2026-10-28 shell design（sonnet）；2026-11-12-station-v2-design.md、2026-11-17-station-react-design.md、.fankeel/build/task-20261112T034555/survey.md、.fankeel/build/task-20261118T051205/design.md、.fankeel/build/task-20261127T011637/design-2.md（opus）；docs/90-agent/plans/2026-11-19-station-redesign-design.md、.fankeel/build/task-20261119T031644/design.md（sonnet）；docs/99-archive/2026-11-23-mobile-station-design.md、2026-11-27-station-v3-design.md、docs/90-agent/records/task-20261127T211413/design.md、task-20261127T172551/design.md（opus）；docs/99-archive 的 station plan 頁（grep 加命中處，sonnet）；`git log -- assets/station*`（sonnet）；judgements 2026-11-19-design-diverge-first、2026-11-19-design-entry-gate、2026-11-25-design-skill-next-and-task-cards、2026-11-12-design-ux-thinking-weak 與四個記憶檔（sonnet）；judgements 2026-11-19-station-desktop-ia、2026-11-26-station-desktop-replan、2026-10-23-station-skeleton-stack 與 reference/station.md（sonnet）；judgements 2026-11-27-mobbin-mobile-design、2026-11-26-design-extract-census、2026-11-04-design-skills-survey、2026-11-09-uxerflow-frontend、docs/03-decisions/2026-11-09-saas-webapp-design-rules.md、reference/design-sources.md（sonnet）；F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md、direction.md 全文（opus）；design-guide.md、mockup.md、agents/fankeel-mockup.md（sonnet）；rules/*、scenes/*、catalog/include.json、catalog/exclude.json、lib/designtraits.js（sonnet）。
checklist: 1 archive 09-05～09-23 — answered（只讀開頭）；2 archive 09-26～10-16 — answered；3 archive 10-21～10-28 — answered；4 archive 11-12、11-17 — answered；5 archive 11-18、11-19 — partly（無 -design.md，j 系列未讀）；6 archive 11-23、11-27 — answered；7 records 兩份 design.md — answered（併入第 6 個 reader）；8 非 design 的 station archive 頁 — partly（plan 頁很少寫推翻原因）；9 git 節奏 — answered；10 設計流程四份判決 — answered（11-25、11-12 的成功判準沒找到）；11 station 三份判決 — answered；12 素材四份判決 — answered；13 SKILL.md、direction.md — answered；14 design-guide、mockup、mockup agent — answered；15 rules、scenes、catalog — answered；16 design-sources — partly（只 grep）；17 station.md — partly（只 grep）；18 記憶四檔 — answered（三檔無行號）；19 上網查版型模板 — not answered（沒派）；cold read: 重寫一次
ask human:
  - q: 「骨架卡」要收集多少張？（骨架卡＝一張卡只講一種頁面排法，例如「左邊清單、右邊細節」，並寫明多少資料、做什麼工作時適合用它；之後畫設計方向草圖時，從這些卡裡挑幾張當起點再調整。）
    option: 先收一小組，約 8 到 10 張最常見的排法 (assumed)
      pro: 下一個前端任務就用得到，你會看到每張方向草圖都標明它是從哪一種排法出發。
      con: 遇到少見的畫面時卡片裡找不到對應排法，那一次仍要現場去查同類產品。
    option: 大量收集真實內部系統的截圖，幾十到上百張，分類後再用 → 這份判決的結論改成「先開一個專門的收集任務，收完才改設計流程」
      pro: 之後每次設計都能翻到很多別人實際做過的畫面。
      con: 你要先等一整個收集任務做完，這段期間前端設計照舊進行；截圖也會隨別人的產品改版而過時。
    option: 不收卡片，只加「排法先用灰色方塊加真資料讓你點過一輪、你說可以才畫細節」這一關 → 這份判決的結論改成「只把排法和細節分成兩關，不建任何模板」
      pro: 改動最小，最快用得到。
      con: 草圖仍是每次從零想，你看到的四個方向可能其實是同一種排法的小變化。
    reason: 這是你願意先投入多少收集工夫的取捨；過去的紀錄只寫到你提過「多收集一些模板」，沒有寫要收到什麼規模，所以只有你能決定。

## 白話

建議：版型和細節分成兩關。先用灰色方塊加你的真資料把版型做成可以點的頁面，你把每條流程點過、說可以，才開始畫細節；模板只收一小組「骨架卡」當草圖的起點，不建大型模板庫。
就像買房先走一遍實品屋的格局，再談裝潢：格局不對，裝潢再漂亮也要打掉。
翻過去的紀錄，你的觀察成立：版型在真的用過之後被推翻至少三次（10/21、11/12、11/26），另外三次是完整設計稿畫完才被整個否定。
但每次你說的都是「畫面太多、要上下滑、分類不清、資料太多載入慢」，這些在假資料的靜態草圖上看不出來；現在的流程正是用靜態草圖決定版型，之後直接畫細節。
用過真資料和可點原型的兩次（手機版、這次的 /v3）目前都沒被推翻，不過只有兩次，/v3 也才上線一天。
模板有幫助但不是主因：現在的設計規則對版型只寫了「不要這樣排」，沒有「可以從這幾種排起」，所以補一小組卡片；每次仍依產品和資料量挑，不會變成固定配方。

## Summary

### 這次怎麼讀的

派工指令前兩次失敗（第一次超過 Windows 指令長度，第二次在約 8K 字元處被截斷，兩次都沒有執行任何東西），第三次把清單縮成 14 個 reader 才寫出 `F:/ymlab/fankeel/.fankeel/build/task-20261127T235046/workflow-ask-1.js`。代價是：沒派 researcher、records／記憶／station.md／design-sources 併進別的 reader、corpus 檔沒讀。14 個 reader 全數回報。我另外寫了三筆事實進 `F:/ymlab/fankeel/.fankeel/build/task-20261127T235046/context.md`。

brief 的 related 行之外，reader 還碰到三份相關頁（不算 miss，因為 brief 有 related 行）：`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`、`docs/90-agent/judgements/2026-11-24-workflow-users-first.md`、`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md`。

### 1. 觀察是否成立：成立，至少九輪版型被換掉

實際使用後才被推翻（after-land）：

| 日期 | 哪一輪被換掉 | 層 | 原因（原話） | 出處 |
|---|---|---|---|---|
| 10-21 | 10-16 dashboard 的首頁與左導覽，約 5 天 | 外框導覽＋頁面骨架 | 「一次畫面太多、兩種風格打架」，10-24「還要上下滑」 | replan.md:51（已抽查）；focus-design.md:7-12（reader 引，未抽查） |
| 11-12 | 整個 v1（70 天、596 筆 commit） | 外框＋風格＋技術棧 | 「勉強及格」：看起來陽春、資訊亂難找、互動手感差、重畫閃與手機版差 | 2026-11-12-station-v2-design.md:15（已抽查） |
| 11-26 | 11-19 的四分頁 IA，用了約一週 | 外框導覽＋骨架＋區塊，加載入 | 「慢 沒有做分段 LOADING…畫面上東西太多 分類不夠明確」「STATION 就是不滿意」 | replan.md:25、:27（已抽查） |
| 09-23 | 09-14 首頁，9 天 | 外框導覽＋骨架 | 頁面沒寫觸發原因 | 2026-09-23-station-home-design.md:14、:21（已抽查；reader 寫 :19-20，差一行） |

build 之前、但已畫完整 mockup 才被否定：

| 日期 | 發生什麼 | 出處 |
|---|---|---|
| 11-18 | 畫了兩版版型才被點出要從 PM 情境出發，隔天被 11-19 取代 | diverge-first.md:75（已抽查）；.fankeel/build/task-20261118T051205/design.md:98（reader 引） |
| 11-19 | 十一次 mockup 派工都只畫一種排法，06:01 第一次看到、06:16 整個否定，約 207 萬 token；「桌面 STATION 怎麼沒有全部重新設計?」 | diverge-first.md:74、:76；station-desktop-ia.md:21（均已抽查） |
| 11-27 | 四張草圖選了 B「任務為主」，看到第一塊就否定：950 個 session 的盲點、不要上下捲、太專注在任務 | design-2.md:107、:136（已抽查） |
| 11-28 | v3 的 Pane 總覽文字列，一天後被使用者的選擇取代 | records/task-20261127T172551/design.md:79（reader 引） |
| 10-01→10-16 | dash-head 那一列 15 天後拿掉，在 mockup 調整時發現 | reader 引 2026-10-16-station-dashboard-design.md §4，無行號 |

另有 replan.md:131（已抽查）轉引歷史報告：首頁重做 5 次、設定頁 v1–v9。

git 的節奏比 brief 的印象平緩：整批刪除只有一次，a76361f4f（2026-11-17，279 個檔、50,897 行刪除，已抽查）拿掉 v1；v2 自 11-12 起 37 筆 commit 仍在；v3 自 ba2062c35（11-27，已抽查）起 5 筆，與 v2 並存。639 筆 commit 裡 596 筆是 v1。「整輪白做」對 v1 與四分頁 IA 成立；v3 保留了 v2 的 token、金色與 tab strip（v3-design.md:27）。

錯在哪一層：主要是外框導覽與頁面骨架，但被點名的不是「選錯哪一種骨架」，而是三件反覆出現的事。「一頁太多／要捲動」出現在 10-01、10-21、10-24、11-18、11-19、11-26、11-27。「分類對不上工作」出現在 11-19、11-26（replan 判官的診斷是分頁照時間與資料種類命名而不是照工作，replan.md:155，reader 引）。「資料量與載入」出現在 10-20、11-24、11-26、11-27。

reader 之間有一處說法不一：archive-1021-1028 的開頭寫「archive 沒有顯示版型在 build 後才錯」，同一份回報又寫 v2、v3 的大改來自使用者對實際成品的判斷。我採後者，因為 replan.md:25-27 是使用者原話。

### 2. 根因：決定版型的那一步，看不到會讓版型壞掉的東西

現行流程（skill-flow reader 全文讀過，我抽查了 direction.md:84-246）：

```text
現在：情境確認 → 查三個同類產品 → 四張靜態草圖 → gate B 挑方向 → 完整 mockup（細節）→ build → 真系統上才第一次遇到真資料量
```

- 版型在草圖這一步定案：「A sketch decides where things sit」（direction.md:178）。
- 草圖是靜態、預設只畫第一屏、不畫空／載入／錯誤狀態、不派 reviewer（direction.md:169-173；agents/fankeel-mockup.md:31-32、:46-51）。
- 草圖明文不讀「最長最短值與 0、1、多列」那一行（direction.md:184），也不讀 rules/data-extremes.md（direction.md:193-194）。
- gate B 的第一選項按「最少步數」排（direction.md:218-220），不看資料量。
- 選定後直接「draw one full mockup」（direction.md:231-233）。完整 mockup 的資料是「from the seed, fixtures or tests, else made up」（mockup.md:26-27）。
- 沒有任何一步在真資料量或執行中的系統上試版型（skill-flow 與 skill-guide-mockup 兩個 reader 都回報 not found）。

所以「畫面太多、要捲、950 個 session、載入慢」只能在 build 之後出現。反過來的兩個例子：11-23 手機 /m 用了 846 筆真實提問並做原型，使用者在手機上打開成品後核可，v3 沒動它；11-27 使用者自己要求「阿我現在不能看 V3 馬上做調整嗎?」，於是 /v3 先蓋、在 live data 上調（v3-design.md:8、:31，已抽查）。10-21 那輪也留下一條規則：「Nothing invented reaches the real page…The mockups' illustrative data…is not built here」（2026-10-21-station-redesign-design.md:35，已抽查），等於承認 mockup 的假資料和真欄位對不上。

過去已修的根因有兩個，這次不重複：沒寫「誰、情境、工作、資料量」（11-12、11-24 判決，replan.md:131），以及方向從沒攤開（11-19 diverge-first）。這兩個修完之後，11-27 仍在第一塊被否定，剩下的缺口就是上面這個。design-2.md:104 有 `volume: now 950` 這一行，但我沒查它是在使用者指出 950 盲點之前還是之後寫的。

「沒從模板起步」算不算根因：算次要缺口，不算主因。

- skill 對版型只有反面規則。catalog/exclude.json 有 13 條「版面套路」反例，include.json 沒有任何骨架；design-guide.md:32（已抽查）寫「if a similar prompt would produce the same page, revise that part」，等於把常見排法往外推。
- rules/saas.md 只有「Navigation shell」一節（saas.md:76，已抽查），沒有 master-detail 或 dashboard 骨架；四張場景卡全是互動層，`browse-data`（由 kind dashboard 推得）有詞沒卡（scenes/README.md:15，已抽查）。
- 同類產品的研究結果只是標籤：四張草圖的 `借：<產品>` 不要求骨架照著走（direction.md:140-141），`precedents: none` 也照樣畫（direction.md:100）。
- 但 14 份回報裡沒有一句紀錄說某次推翻是因為沒用模板。11-19 IA 判決引的 Grafana／Datadog 是判官自己的知識、沒查（ia.md:50、:85，reader 引）；真的上網查 Linear、Grafana、GitHub Projects 是 11-26，在第一版 IA 出貨之後（replan.md:163-171，reader 引）。
- 過去兩次相關決定都不是否定骨架：`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md:30`（已抽查）放棄「mockup 範本」的理由是「mockup 必須用專案自己的樣式」，是風格理由；uxerflow 判決 :171 寫「不是 dashboard 模板，而是畫面要讓人做到的事」（reader 引）。

### 3. 怎麼改 fankeel-design

把名詞換成動詞：不是「挑版型」，而是「讓使用者在真資料量上把每條流程走一遍」；不是「收集模板」，而是「寫下每種排法在多少資料時會壞」。

借來的做法（借做法，不扮演角色）：

- 遊戲業的 greybox／blockout：關卡先用灰色方塊做到可以玩，確認好玩才上美術。對應「骨架試走」是用來走的，不是用來看的。
- 建築的格局先於裝修，加實品屋：先在一比一的空間裡走動線。對應每條 `## Use` 流程都要走到。
- 出版的版式樣張用真稿不用假字：對應真資料的長度與筆數。

建議後的流程：

```text
建議：情境確認 → 查三個同類產品（每筆標它用哪種骨架）
      → 四張草圖（A/B/C 各寫一張骨架卡，至少兩種不同；D 維持現狀）→ gate B 挑方向
      → 骨架試走：灰框＋真資料量＋可點，每條 Use 流程走一遍，使用者說可以
      → 完整 mockup（細節）→ build
```

模板在流程裡的位置只有一處：四張草圖那四行的起點候選。它不是預設值，不進完整 mockup，也不管視覺風格；「避免模板化」繼續管風格與那 13 條反例。骨架試走只在 scale 是「restructure screens」或「replace the shell or navigation」時才有（mockup.md:32-34），refine 不加關。有執行中系統的專案（像 station 的 /v3 做法）就放在真系統裡；沒有的專案用真資料快照灌進頁面。

為什麼不選其他選項：

- A（模板庫先行）：治不了「畫面太多、950 個 session」，這些與選哪張模板無關；大型截圖庫也與 11-27 mobbin 判決「只借做法、不裝」同向被擋過。
- B（只強化查同類產品）：11-25 已加了查三個產品，11-27 仍在第一塊被否定。
- C（只分兩關）：是主幹，但草圖仍每次從零想，四個方向可能是同一種排法的變形；這是 ask human 的第三個選項。

要改的檔與段落：

1. `F:/ymlab/fankeel-dist/skills/fankeel-design/direction.md:231-233`：「A sketch: write direction:, then draw one full mockup」中間插入骨架試走；在 `## Gate B`（結束於 :245）之後加一節，`direction:` 底下多一行記錄試走結果；擋點照 direction.md:110 的做法放在 `lib/situation.js` 的 `entryProblem`。
2. `direction.md:140-141`：四行草圖加 `骨架：<卡>`，A/B/C 至少兩種不同卡；`:146-152` 的差異規則補上骨架。
3. `direction.md:98-100`：precedent 行多寫該產品用的骨架；`precedents: none` 時退回骨架卡。
4. `direction.md:169-173`、`:184`、`:193-194`：草圖維持便宜，但寫明試走這一步要讀最長最短值與 data-extremes；清單類區塊照 `volume:` 的筆數畫。
5. `direction.md:218-220`：第一選項除了最少步數，再加「在 `volume:` 筆數下撐得住」。
6. `F:/ymlab/fankeel-dist/agents/fankeel-mockup.md:18-51`：在 `direction sketch:` 旁加一個骨架試走模式（灰框、真資料、允許切頁用的 script、不審風格、只走 Use 流程）。
7. `F:/ymlab/fankeel-dist/skills/fankeel-design/mockup.md:26-27`（「else made up」）與 `:32-34`（scale 決定要不要試走）。
8. `F:/ymlab/fankeel-dist/skills/fankeel-design/scenes/README.md:3`、`:15` 與 `F:/ymlab/fankeel-dist/lib/designtraits.js:97-98`：骨架卡照場景卡的載入方式與行數上限做，用 `tests/design-scenes.test.js` 同樣的釘法。
9. `F:/ymlab/fankeel-dist/skills/fankeel-design/design-guide.md:32`：補一句這條管的是外觀與內容，不是骨架；`rules/saas.md:76` 的 Navigation shell 是骨架卡延伸的起點。
10. `F:/ymlab/fankeel/docs/03-decisions/2026-11-09-saas-webapp-design-rules.md:30`：註明骨架卡不是當時放棄的「mockup 範本」。

依記憶「skill fix is its own task」，以上是另開一個任務做，不在這份判決裡動手。

### 4. 可以失敗的成功判準

基線（2026-09 到 11-28）：外框或骨架在實際使用後被推翻至少 3 次；完整 mockup 畫完才被否定 3 次。

接下來 5 個 scale 為 restructure 或 replace shell 的前端任務：

- build 之後才提出的外框或骨架變更，5 個裡至多 1 個。出現 2 個以上：試走沒擋住它該擋的，拿掉重判。
- 5 個裡至少 2 個在試走這一關就換或改了骨架。如果 0 個在試走時改、build 後也沒被推翻，下次檢視時考慮拿掉這一關省成本；如果 0 個在試走時改、build 後卻被推翻，代表試走不夠真。
- 骨架卡：使用者在 5 個裡有 4 個以上選了「不借」的那張或「維持現狀」，卡片沒有用，刪掉只留試走。
- 成本：一次試走不超過約 100K token（草圖每張 7.2–8.5 萬、完整 mockup 派工 17.8–28.8 萬，diverge-first.md:76）。

要注意：diverge-first（:232-238）與 entry-gate（:324-331）當時訂的判準都沒有回頭記錄結果（judgements-process reader 回報「Met? not recorded」）。這次的數字要有地方記，11-25 判決已選了「在 task card 上算重畫次數」，就記在那裡。

### 5. 這份判決的限制

- 沒有上網查證「常見骨架是一小組封閉集合」，這是骨架卡能不能只收 8–10 張的前提。
- 「真資料加可點原型就不會被推翻」只有兩個例子，/v3 才一天，/m 之後的狀況沒查。
- 09–10 月各輪只讀了 design 頁（部分只讀開頭），推翻原因多半靠 11-26 replan 的轉述。
- 發現時點的分層（外框／骨架／區塊／風格）是 reader 與我標的，原始頁面沒有這個欄位。

## 人類的回答

answered: 2026-11-28T08:57:58.327Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 「骨架卡」要收集多少張？（骨架卡＝一張卡只講一種頁面排法，例如「左邊清單、右邊細節」，並寫明多少資料、做什麼工作時適合用它；之後畫設計方向草圖時，從這些卡裡挑幾張當起點再調整。） | 先收一小組，約 8 到 10 張最常見的排法 | 大量收集真實內部系統的截圖，幾十到上百張，分類後再用 | 這份判決的結論改成「先開一個專門的收集任務，收完才改設計流程」 |
decision: 照 大量收集真實內部系統的截圖，幾十到上百張，分類後再用 → 這份判決的結論改成「先開一個專門的收集任務，收完才改設計流程」

