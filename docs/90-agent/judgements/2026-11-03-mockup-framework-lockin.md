---
judged: 2026-11-03T14:07:37.388Z
model: fable
agent: fankeel-judge
task: "前端設計：角色分畫面少點擊"
session: 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd
stage: build
human: yes
---

# 判官 brief 54：mockup 規則會不會被「框架」綁住，擋住大規模流程重構

## Question

# 判官 brief 54：mockup 規則會不會被「框架」綁住，擋住大規模流程重構

html: yes

## 問題

使用者原話：「現在有個任務是修改前端的任務，你去審查看看，看看他是不是因為框架的關係，去影響到他做前端 MOCKUP 的部分，因為我是要做大規模重構，把使用者流程磨順。」

任務 task-20261103T120337「前端設計：角色分畫面少點擊」已在 build（7/7 已 commit）。它讓 survey 寫使用者地圖（含「畫面骨架」：元件庫＋既有 app shell），design 先排流程，mockup agent 依地圖畫。使用者擔心：mockup 被「框架」——專案現有的元件庫、app shell、render.html 的 DOM、既有導覽——綁住，只能在原畫面上加區塊、微調，畫不出「大規模重構、把使用者流程磨順」所需的新結構（換導覽、合併／拆畫面、重排入口）。

controller 的解讀：「框架」主要指 (a) 專案的前端框架與元件庫、app shell；也可能指 (b) fankeel 自己 mockup 的做法（從專案 stylesheet 與 rendered DOM 畫、每個改動區塊標 data-block、只重寫被點名的區塊）。兩者都要看；若你判斷使用者指的是別的，用 ask human 問。

## 選項

- A. 不用改：現有規則已允許結構性重構（說出哪一行允許），「沿用元件庫」只約束視覺語彙不約束結構。
- B. 加一個「重構」模式：design 在 handoff 標明 `scope: restructure`（或類似），mockup 可以不沿用既有 shell／導覽、整頁重畫，但仍用專案的 token／元件庫的視覺語彙；render-reviewer 與 data-block 對照規則相應放寬。
- C. 拆兩步：先畫流程層級的 wireframe（畫面清單＋轉場＋每屏主要任務，不受 shell 約束），使用者在 design gate 確認後，再用專案元件庫畫高保真 mockup。
- D. 其他（你提）。

## 要讀的（全部用 reader 讀，回 path:line）

- agents/fankeel-mockup.md（整份；特別是 Before drawing、沿用 render.html 元件 class 與 shell、data-block、tuning loop 只改一塊）
- skills/fankeel-design/design-guide.md（Operate 小節「新區塊沿用專案元件庫的元件與既有 app shell，不另畫導覽」，以及 guide 其他限制結構的句子）
- skills/fankeel-design/SKILL.md（3a 流程先於畫面、mockup 步驟、mockup prompt 帶什麼、「mockup 只畫流程上會經過的畫面」）
- skills/fankeel-survey/SKILL.md（使用者地圖、畫面骨架段）
- agents/fankeel-render-reviewer.md（mockup 與實際畫面對照：data-block 對不上時判什麼）
- docs/90-agent/plans/2026-11-03-saas-user-map-design.md（spec，§4、§5）
- docs/90-agent/judgements/2026-11-03-saas-design-workflow.md、docs/90-agent/judgements/2026-11-03-saas-design-review.md（之前兩次判決，看當時有沒有考慮重構情境）
- git log --oneline 5b485c17..HEAD（這次 build 的 commit）
- 可選：scripts/render.js 怎麼產 render.html（mockup 的起點是不是現有 DOM 快照）

## 什麼算答案

- 明確判定：現行規則（含這次 build 新加的）會不會擋住大規模流程重構——是／否／部分，每點附 path:line。
- 若會擋，指出是哪幾句造成，以及最小改法（改哪幾個檔、哪幾句、加或刪什麼），能不能在這個任務的 verify 前回 build 修，還是該另開任務。
- 注意注入上限：lib/stages.js 的 survey、design 注入規則離 2400 字元上限只剩幾十字元（tests/render.test.js:569），新規則應放 skill／agent 檔，不放注入。

## 答案形狀

七欄（pick:、why:、against:、risk:、delegated:、unverified:、ask human:），然後 `## 白話`（≤600 字），然後 `## Summary`（含一張「規則句 × 擋不擋重構 × 建議改法」比較表）。

## Answer

pick: D — 部分擋：只有 design-guide.md:51「draws no navigation of its own / inside its app shell」與 agents/fankeel-mockup.md:41「inside the project's own shell」兩句真正擋換導覽／換 shell；合併、拆畫面、改入口沒被禁止，只是流程表沒欄位寫。最小改法：把這兩句改成「除非設計書依 guide:30 明說重做 shell／導覽」、mockup:53 補「被重設計的部分可為整頁」、design SKILL:94 流程表加一欄「畫面：新增／合併／刪除」；render-reviewer 不動；回本任務 build 補一個 bounded commit，不另開任務。
why: guide:51 是本 build（6f09fb24）新加的唯一明文禁句，而 guide:30「redesign is a decision the design states, never a drift」已允許聲明式重設計，改法只是把 :51 掛到 :30。
  mockup:50-53「take the part being redesigned out of render.html… Rewrite only that part」的「部分」無上限，是偏置不是禁止；tuning loop :79-81 只改一塊是迴圈設計，與首次整頁畫無關。
  survey Frame（survey/SKILL.md:285-287）只描述「as they render」，是盤點；design 流程表（SKILL.md:88-95）已可寫新入口與步數，缺的只是畫面增刪欄。
  render-reviewer（:75-83, :89-94）比的是 build 後 DOM 對 mockup、以 data-block 為鍵、不比 shell，重構實作後名字對得上就 ship，B 的「放寬」會反而遮掉真漏。
  C 的 wireframe＋第二道 gate 是新子系統（stages.js:509 architectural），且不改 :51 的話高保真那步仍畫不了新導覽。
would flip if: mockup prompt 已帶 approach 句且 SKILL 他處已說「被重設計的部分可為整頁」→ 改法縮成只改 guide:51 與 mockup:41 兩句。
  tests/mockup-roles.test.js 以整句斷言 shell 句 → 仍回 build，但由 implementer 連測試一起改，不能給 fixer（>3 檔）。
unread: nothing
delegated: agents/fankeel-mockup.md (opus); skills/fankeel-design/design-guide.md (opus); skills/fankeel-design/SKILL.md (opus); skills/fankeel-survey/SKILL.md (sonnet); agents/fankeel-render-reviewer.md (sonnet); docs/90-agent/plans/2026-11-03-saas-user-map-design.md (sonnet); docs/90-agent/judgements/2026-11-03-saas-design-workflow.md + 2026-11-03-saas-design-review.md (sonnet); git log 5b485c17..HEAD + scripts/render.js + lib/shots.js + lib/layout.js (sonnet); tests/render.test.js + lib/render.js + lib/stages.js + scripts/judge.js + lib/judgepage.js + lib/chartroom/README.md + agents/fankeel-judge.md (sonnet)
checklist:
  1. agents/fankeel-mockup.md — 哪些句子要求保留 shell／導覽／DOM；tuning loop 是否禁整頁 — answered (:40-41 shell 句擋；:50-53 偏置；:79-81 只管迴圈)
  2. skills/fankeel-design/design-guide.md — Operate 沿用句與其他限制結構的句子 — answered (:51 擋；:30 允許聲明式重設計；:44 :47 推向拆畫面)
  3. skills/fankeel-design/SKILL.md — 3a 是否允許重排流程、prompt 帶什麼、有無 scope 欄、只畫流程畫面 — answered (:88-95 可寫新入口；無畫面欄；:120-122 偏置；:311-321 無 scope；gate 只核頁一次)
  4. skills/fankeel-survey/SKILL.md — 畫面骨架是盤點還是約束 — answered (:285-287 盤點)
  5. agents/fankeel-render-reviewer.md — 重構 mockup 對不上時判什麼 — answered (:75-83 以 data-block 為鍵、無頁面維度、不比 shell；:91 fix 只在 build 後 DOM 漏／多／矛盾)
  6. spec §4 §5 — 重構有無列入範圍 — answered (:55 :61 兩句來源；未提合併／拆／換導覽；§延後無相關)
  7. 兩份先前判決 — 有無考慮重構情境 — answered (皆無；R:125/:187 選「保留 shell、不另畫導覽」，R:248 使用者答「兩者」)
  8. git log 5b485c17..HEAD + render.js — build 內容；render.html 是否現況 DOM 快照 — answered (16 commits；:190-192 dump-dom 快照；無 restructure 概念)
  9. 注入餘裕、判官欄位、chartroom 格式 — answered (survey 2396／<2400、design 2361；欄位依 judge.md:63-69；格式 README:14-28)
ask human:
  - q: 你要做的大規模重構，會不會換掉主導覽或整個 app shell（側欄、頂欄、頁面骨架）？
    option: 會換導覽或 shell (assumed)
      pro: 改 guide:51 與 mockup:41 兩句後，設計書明說重做 shell 即可整頁重畫，流程表加欄讓 gate 看得見新舊畫面。
      con: mockup 自由度變大，畫出的導覽可能與專案元件庫的長相脫節，要靠 gate 把關。
    option: 不換導覽，只合併／拆畫面、改入口與區塊順序 → pick 變成 A 加一欄：guide:51 與 mockup:41 不動，只在 design SKILL:94 流程表加「畫面：新增／合併／刪除」欄
      pro: 現行規則已允許，改一個檔一欄即可，不碰 shell 句。
      con: 日後要換導覽時又得回來改同兩句。
    option: 連前端框架或元件庫也要換 → pick 變成另開任務：guide:21/:51/:126 與 mockup:48「link 專案 stylesheet」全以專案現況為前提，需 survey Frame 加目標欄與 mockup 新模式，超出本任務
      pro: 一次把「現況 Frame」與「目標 Frame」分開，重構範圍清楚。
      con: 是新子系統，verify 前塞進本任務會拖垮 7/7 已 commit 的 build。
    reason: 重構會動到哪一層是使用者的計畫，不在任何檔案裡；users.md 的 Frame 只記現況，survey.md 也沒有「目標」欄。

## 白話

結論：現在的規則只擋了一件事——換掉整個導覽或外殼；合併畫面、拆畫面、改入口都沒有被禁止，只是沒地方寫下來讓你在設計關卡看見。好比裝潢：規則說「新家具用原本的品牌，放在原本的隔間裡，不要自己蓋新走廊」。品牌那條只管長相，不管你怎麼排；「原本隔間、不蓋走廊」那句才真的綁手。改法很小：把那句改成「設計書明說要重做隔間時就可以」，流程表多一欄寫哪些畫面新增、合併、刪掉。審圖的人比的是施工後跟設計圖對不對，不用放寬。這件事回這次 build 補一個 commit 就好，不必另開任務。

```chartroom
{"chartroom":1,"title":"重構會卡在哪一層","root":"main","lang":"zh-TW"}
{"view":"main","title":"survey → design → mockup → build → render-reviewer","dir":"LR"}
{"node":"survey","in":"main","label":"survey users.md Frame — 只盤點現況 — 不擋"}
{"node":"design","in":"main","label":"design 流程表 — 可寫新入口與步數 — 缺畫面增刪欄"}
{"node":"guide","in":"main","label":"design-guide :51 — 不另畫導覽、在原 shell 內 — 擋換導覽"}
{"node":"render","in":"main","label":"render.html — 現況 DOM 快照 — 偏置不擋"}
{"node":"mockup","in":"main","label":"mockup agent :41 :53 — 原 shell 內、只重寫被重設計部分 — 擋 shell、偏置整頁"}
{"node":"reviewer","in":"main","label":"render-reviewer — 比 build 後 DOM 對 mockup — 不擋"}
{"edge":"e1","in":"main","from":"survey","to":"design","arrow":"end"}
{"edge":"e2","in":"main","from":"design","to":"guide","arrow":"end"}
{"edge":"e3","in":"main","from":"guide","to":"mockup","arrow":"end"}
{"edge":"e4","in":"main","from":"render","to":"mockup","arrow":"end","label":"起點"}
{"edge":"e5","in":"main","from":"mockup","to":"reviewer","arrow":"end"}
```

## Summary

### 判定：部分擋（是／否／部分 → 部分）

「框架」兩種讀法都查了：

- (a) 專案的前端框架、元件庫、app shell：survey 把它寫成 `## Frame`（skills/fankeel-survey/SKILL.md:285-287「the front-end framework and component library, from package.json's dependencies, and the app shell and main navigation as they render」），純描述、無沿用指令——**盤點，不擋**。guide 的「uses the project's own components」只管視覺語彙，不管畫面數或入口——**不擋**。
- (b) fankeel 自己的 mockup 做法：起點是 render.js `--dump-dom` 的現況 DOM 快照（scripts/render.js:190-192），mockup 只重寫「被重設計的部分」（agents/fankeel-mockup.md:50-53、skills/fankeel-design/SKILL.md:120-122）——「部分」無上限，**偏置但不擋**。真正擋的只有兩句 shell／導覽句（下表第 1、4 列），兩句都是這次 build 加的（6f09fb24、5031aae5），來源是 spec :55 與 :61，而 spec 本身從未提合併、拆畫面或換導覽（spec reader：§延後 :89-92 只有 persuade 標記與 seed 兩項）。

### 規則句 × 擋不擋重構 × 建議改法

| # | 規則句 | path:line | 擋不擋 | 建議改法 |
|---|---|---|---|---|
| 1 | "A new block uses the project's own components inside its app shell; the mockup draws no navigation of its own. [ops]" | skills/fankeel-design/design-guide.md:51 | **擋**（換導覽、換 shell） | 改為 "…inside its app shell; the mockup draws no navigation of its own unless the design states a redesign of the shell or navigation as a named block (see Refinement above)." 保留 "its app shell" 子字串，tests/design-guide-operate.test.js 的斷言不破 |
| 2 | "Refinement keeps the incumbent… redesign is a decision the design states, never a drift." | design-guide.md:30 | 不擋，是現成掛鉤 | 不改 |
| 3 | "One task per screen… one click from its entry screen" / "Seven top-level blocks a screen at most" | design-guide.md:44, :47 | 不擋，反而推向拆畫面 | 不改 |
| 4 | "A new block uses the class names render.html already uses for the same kind of element, inside the project's own shell." | agents/fankeel-mockup.md:40-41 | **擋**（shell） | 加 "— or, where the prompt names the shell or navigation as a block being redesigned, inside the shell the design draws, still from the project's own components." |
| 5 | "take the part being redesigned out of the render.html it writes. Rewrite only that part." | agents/fankeel-mockup.md:50-53 | 不擋，偏置（起點是現況 DOM） | 加一句 "The part may be the whole page when the approach says so." |
| 6 | tuning loop "change the element carrying that name and nothing outside it" | agents/fankeel-mockup.md:79-81 | 不擋（迴圈設計，首次畫不受限） | 不改 |
| 7 | 流程表 `role / most frequent task / steps / entry screen / largest block` | skills/fankeel-design/SKILL.md:94 | 不擋，但沒欄位寫畫面合併／新增，gate 看不出重構 | 加一欄 `screens on the flow (new / merged / removed)`；tests/design-user-map.test.js 若斷言欄名需同步 |
| 8 | "starts from the DOM of the real page… with only the part being redesigned rewritten" | skills/fankeel-design/SKILL.md:120-122 | 偏置 | 加 "the approach sentence names that part; a restructure names the shell." |
| 9 | "The mockup draws only the screens on those flows, each with one main task." | SKILL.md:106-107 | 不擋（讓新流程決定畫面） | 不改 |
| 10 | handoff Output 欄位（approach、file/change/dispatch、proves it done、against the map、unverified、spec） | SKILL.md:311-321 | 不擋，不需新 scope 欄 | 不加欄；用第 2 列的聲明句即可 |
| 11 | survey `## Frame` "as they render" | skills/fankeel-survey/SKILL.md:285-287 | 不擋（盤點） | 不改 |
| 12 | render-reviewer 矩陣 "One row per data-block in the mockup, one column per role" / "fix when any cell is missing, contradicted or added" | agents/fankeel-render-reviewer.md:75-83, :89-94 | 不擋（比 build 後 DOM，不比 shell，無頁面維度） | 不改；B 提的「放寬」不要做 |
| 13 | render.html = `--dump-dom` 現況快照 | scripts/render.js:190-192 | 偏置 | 不改 |
| 14 | spec §4 :55、§5 :61 兩句沿用 | docs/90-agent/plans/2026-11-03-saas-user-map-design.md:55, :61 | 來源句 | 可選：spec 補一行註記「聲明重設計時例外」 |

### 各 reader 所見與抽查

- **mockup agent（opus）**：:37-41 已讀 users.md 與 map.md（舊 context 的 :44 事實已過期）；:40-41「inside the project's own shell」；:50-53「Rewrite only that part」；:79-81 一塊；:151-153 每畫面回報頂層區塊數。reader 結論 partly，決定句 :50-53＋:41。抽查 :36-57 相符。
- **design-guide（opus）**：Operate :38-52 全是本 build 加的；:51 是唯一禁句；:30 允許聲明式重設計；無畫面數、合併、拆的句子。舊 context 行號已移（:72→:89、:79→:96、:105→:122）。抽查 :28-52 相符。
- **design SKILL（opus）**：無「3a」標籤，流程段是 :88-92 的粗體段；流程表 :94 五欄、資料表 :102；:106-107 只畫流程畫面；:109 一頁涵蓋所有改動畫面；:120-122 偏置句；prompt :138-142 帶地圖路徑、角色與問題句、Frame、資料表；:311-321 無 scope；gate :47-48、:168-169 只核頁一次。抽查 :86-123、:137-143 相符。
- **survey SKILL（sonnet）**：使用者地圖在 :268-302（英文 4c）；Frame :285-287 盤點；Roles 表 :290 的最常做的事欄記現況；:302 使用者在 gate 確認地圖。抽查 :281-302 相符。
- **render-reviewer（sonnet）**：:75-76 矩陣鍵；:78-79 adaptation 要引述理由；:83 added；:89-94 處置；無 shell 比對、無 restructure 字樣。抽查 :74-94 相符。
- **spec（sonnet）**：:13 目標、:37-41 §3、:55 與 :61 兩句沿用、:89-92 延後項無關重構。抽查 :36-41、:55-64 相符。
- **兩份判決（sonnet）**：W:76 pick、R:95 pick 皆未考慮換導覽／合併拆畫面；R:119-128 的 ask human 選項「兩者 (assumed)」即 shell＋導覽＋元件庫，R:248 使用者答「兩者」；R:187 §5 列「新區塊沿用 render.html 既有元件 class 與 shell」理由是「框架」。抽查 R:119-128、:185-188 相符。
- **git log＋render.js（sonnet）**：5b485c17..HEAD 共 16 commits、28 檔 +587/−71；:190-192 dump-dom 寫 render.html；render.js／shots.js／layout.js 無 mockup 模式或 restructure 概念；新增行只有「inside the project's own shell」「its app shell」「draws no navigation of its own」三處英文命中。抽查 render.js:186-193 相符。
- **注入與格式（sonnet）**：tests/render.test.js:569 `size < 2400`；survey 2396（餘 3）、design 2361（mockup=opus，餘 38）；判官欄位依 agents/fankeel-judge.md:63-69（brief 寫的 against/risk/unverified 不是 record 認的欄位，scripts/judge.js:132-133 只認 pick: 與 ask human:），故本回覆用 judge.md 的七欄，brief 要的 against／risk／unverified 內容放在下面；chartroom 格式 lib/chartroom/README.md:14-28。抽查 judge.md:62-70、judgepage.js:12-15 相符。

### 反方（against）、風險（risk）、未查（unverified）

- against A：:51 明文「draws no navigation of its own」，不是只約束視覺；A 的前提不成立。
- against B：handoff 加 scope 欄要改 SKILL :311-321 與 stages.js 注入（design 餘 38 字元、survey 餘 3，放不下）；render-reviewer 放寬會把真的實作漏洞也放過，而它本來就不擋重構。
- against C：第二道 gate＋wireframe 產物是新子系統（lib/stages.js:509 architectural），且不改 :51 時高保真那步仍不能畫新導覽；C 要的「流程先確認」八成可由第 7 列的畫面欄＋design.md 放在 mockup 旁達到。
- risk：放寬 :51 後 mockup 可能在沒人要求時自己重畫導覽——由 :30「設計要明說」與 gate 核頁擋住；build 後仍由 render-reviewer 以 data-block 對照。另一個既有風險（非重構限定）：矩陣無頁面維度，多畫面 mockup 的區塊「在哪一頁」本來就靠 render.json 頁面對齊。
- unverified：(1) mockup prompt（SKILL.md:138-142）是否帶 approach／被重設計部分的句子，reader 列的清單沒有它，我未另查；(2) tests/mockup-roles.test.js 對 shell 句的確切斷言字串；(3) chartroom 的 label 是否支援換行（本板避開）。
- 修在哪：回本任務 build、verify 前，加一個 bounded 任務給 implementer（3 個規則檔＋最多 3 個測試，超過 fixer 的 3 檔上限）；不碰 lib/stages.js。若使用者選 ask human 的第三個選項（連框架也換）才另開任務。

### 已寫入 context.md（session 20dc4607）
七條：guide:51 與 :30 的關係；mockup :41/:53/:79-81 的範圍；render-reviewer 矩陣無頁面維度不比 shell；design SKILL 流程表欄位、偏置句、無 scope 欄、單一 gate；survey 地圖在 :268-302 且 Frame 是盤點；注入餘裕與判官欄位；render.html 為現況快照。舊事實中 mockup.md:44、design SKILL:216、design-guide :72/:79/:105、survey :407/:418 的行號已移，新條目已註明。

## 人類的回答

answered: 2026-11-03T14:12:06.880Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你要做的大規模重構，會不會換掉主導覽或整個 app shell（側欄、頂欄、頁面骨架）？ | 會換導覽或 shell | 會 要根據使用者的選擇規模來決定 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-03-mockup-framework-lockin.md

