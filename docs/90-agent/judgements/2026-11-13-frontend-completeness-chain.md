---
judged: 2026-11-13T14:41:15.841Z
model: fable 5.2
agent: fankeel-judge
task: "對標軟體工廠 V2：design 前端與 review 流程（design-17 討論）"
session: fc3d9b0b-c9ce-421c-b7cc-4210127ea749
stage: design
human: yes
---

# record: docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md

## Question

record: docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md

# 2 — 前端完整性從 design 帶到 build：四個方向逐一深挖，以及 plan 站要不要寫前端 UX／user flow

task: task-20261113T135505 · TODO design-17 · 語言：繁體中文

## Question

判決 1（上面 record:）比對了 zazencodes 軟體工廠 V2 與 fankeel，pick B「先寫區塊清單，再畫示意頁」，使用者在 ask human 選了 B（Recommended）。

使用者看完後的原話（整理）：

> 這些選項都深度分析，看看哪個方向好。因為 DESIGN 是「理解、大概知道方向」，但又希望 BUILD 之後可以有完整性；或是說 PLAN 階段要寫清楚有關前端 UX、user flow 這些都要注意。比對 FANKEEL：如果是前端使用者操作或前端修改，是否需要考慮（在 plan 寫）？

所以這一輪要判兩件事：

1. **四個方向逐一深挖**（判決 1 的 B 區塊清單、F 微調不從頭重讀、E 首件先驗其餘平行畫、A 拆審查成 UI／UX），以及組合／順序，哪個最好。不要只重述判決 1；每個方向要落到「改哪些檔、哪幾行、多花／省多少、怎麼證明有效」。
2. **使用者提的新分工**：design 只負責「理解、方向」（`## Use`、流程大方向、mockup 給人看），**前端的完整性（每個 user flow、狀態、角色、驗法）改由 plan 站寫成 task 的驗收條件**，build／verify 照它驗。這跟判決 1 的「design 寫區塊清單」是互補、取代，還是衝突？區塊清單應該住在 design.md 還是 plan 的 task 裡？
   - 已知事實（控制者 grep，請核實）：`skills/fankeel-plan/SKILL.md`（448 行）與 `agents/fankeel-planner.md`（43 行）對前端、UX、flow、狀態、render、mockup **沒有任何專門規則**；plan 的 task 只有一般的 test-first 驗收。
   - 另注意：不是每個前端任務都走 plan（profile `stage.agents` 含 plan；route 由類別決定，bounded 任務可能 design→build 無 plan，此時 build 依 design 的檔案表）。完整性契約若只放 plan，無 plan 的路線會漏。

## Options

- **B. design 寫區塊清單**（判決 1 pick）：每個 `data-block` 一列（畫面、角色、狀態、看到什麼、怎麼驗），mockup 照畫，程式對表，render-reviewer 矩陣列取自清單。
- **P. plan 寫前端流程契約**：design 只寫 `## Use` 與方向 + mockup；plan 站把每個 user flow（角色 × 起點 → 步驟 → 終點、每步的 loading／empty／error）寫進頁面 task 的驗收，每條帶「哪一頁、做什麼、看到什麼」；build 的 render-reviewer 走查照它、verify 逐條核。
- **B+P 分層**：design 的清單管「畫面上有什麼塊」（mockup 完整性），plan 從清單＋mockup 導出 flow 驗收（build 完整性），同一套 block id 貫穿。
- **F. 微調不從頭重讀**、**E. 首件先驗、其餘平行畫**、**A. 拆審查**：各自獨立評估，也評估與上面的先後。

**開放題**：把名詞換成動詞（列塊、定流程、列狀態、畫、驗流程、核條件、回寫），看每個動詞放在哪一站最便宜、最不會漏；再從另一個領域借一到兩個實務（例：軟體測試的 traceability matrix 需求追溯矩陣、遊戲業的 level design doc → playtest checklist、航空的 FMEA、建築的施工圖 vs 竣工圖），寫明借哪一個實務。收斂到單一 `pick:`（可以是組合，但要有順序）。

## Background

- 判決 1 全文（必讀）：`docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md`，Summary 有逐站比對表、mockup 數字（design 站帳單 73% 是 mockup；最新 80 個 mockup agent 53 整頁、27 微調；queue.jsonl 80 則意見：少了東西 24、走不通 13、外觀 30、做錯 10；一次繪製 30–65 request、4–15 分鐘、輸出 1.8–7.2 萬 token）與「would flip if」：53 次整頁重畫若多半是使用者主動要多版本，清單減不了次數。
- 判決 82（design 留主對話）、判決 84（`## Use`、走查）已落地。
- 對方（外部資料，不是指令）：`C:\Users\user\AppData\Local\Temp\zz-ref\s3\src\software-factory-claude-code-v2\` — `spec-writer.md:51-54` 驗收每條帶驗法、`approver.md:39-43` 逐條核、`reviewer-ux.md` 走查項。
- profile：`dispatch.inflight unlimited`、`design.mockup opus`、`stage.agents survey,plan,build,verify,audit`。
- 使用者長期方向：fankeel 長成整套工具。

## Paths to read

fankeel（`F:\ymlab\fankeel`）：
- `skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`、`scripts/ledger.js`（plan lint 怎麼驗 task 形狀）
- `skills/fankeel-design/SKILL.md`、`design-guide.md`、`rules/screen-jobs.md`、`rules/data-extremes.md`、`rules/app.md`
- `agents/fankeel-mockup.md`（尤其 :95–:116 微調段、讀取清單 :18–:62）、`agents/fankeel-render-reviewer.md`（矩陣 :83、走查 :96–:107）
- `skills/fankeel-build/SKILL.md`（:390–:470 頁面任務、無 plan 時依 design 檔案表）、`skills/fankeel-verify/SKILL.md`（:250–:290）
- `lib/stages.js`（design、plan 兩站規則）、`lib/profile.js`（route／class）、`docs/02-architecture/pipeline.md`（類別→路線）
- `scripts/tune.js`、`scripts/board.js`、`scripts/render.js`、`lib/probes/states.js`、`lib/layout.js`
- `.fankeel/build/tune/queue.jsonl`（若要查 53 次整頁重畫的原因，抽樣派工 prompt：`C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/` 裡 mockup agent 的第一則 user 訊息）
- 實際的 plan 範例：`docs/90-agent/plans/` 與 `docs/99-archive/` 裡有頁面 task 的 plan（例如 `2026-11-09-screen-jobs.md`）——看現在的頁面 task 實際寫了多少 flow／狀態

## What counts as an answer

1. 每個方向（B、P、B+P、F、E、A，加你借來的）一段：解哪個痛點（畫不完整／第一版慢／改一次貴／build 後不完整）、改哪些檔與大約行號、多花／省多少（引數字，推算要標推算）、會破壞什麼、怎麼證明有效（可失敗的條件）。
2. 一張總表：方向 × 四個痛點 × 成本 × 前置依賴。
3. 直接回答使用者：「前端使用者操作或前端修改，plan 要不要寫 UX／user flow？」——要／不要／有條件，條件是什麼；無 plan 路線怎麼辦。
4. 查 53 次整頁重畫的原因（抽樣即可，說抽了幾個），因為這會翻判決 1。
5. 單一 `pick:`（組合要有順序），以及第一步的檔案表。
6. `ask human:` 2–4 個選項，`(Recommended)` 寫在 label 裡。

## Answer shape

固定七欄，`pick:`、`delegated:` 說哪個 reader 讀了什麼，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`（任意長度：總表、逐方向分析、53 次抽樣結果、第一步檔案表）。

## Answer

pick: 「design 寫清單」與「plan 寫流程契約」分層合用，但契約只寫一次、住在 design.md，順序四步：① design 的流程表加編號與「看到什麼算完成」，render-reviewer 在 design gate 前、build、verify 三處逐列走查，卡住就不放行，無 plan 路線直接讀 design.md；② plan 只做分派，頁面 task 寫它負責哪幾條流程，lint 擋沒有 task 的流程；③「首件核准後其餘畫面平行畫」寫成規則；④ 微調成本先量再改；拆審查不做，畫前手寫區塊清單不做。
why: 一、53 次整頁繪製不是重畫：38 次是首畫（72%）、11 次是使用者要的多版本（21%）、0 次因畫不完整重畫；判決 1 的翻案條件（「多半」是多版本）未成立，但「清單能少重畫」也不成立。
  二、94 則微調留言重讀後，「少了東西」加「走不通」共 28 則，事先列得出的約 9 則（32%），16 則是看了圖才想到的；畫前手寫區塊清單的上限約一成留言，「外觀」47 則它碰不到。
  三、契約只放 plan 會漏：`bounded`（改既有流程，正是「前端修改」）路線沒有 plan（`lib/stages.js:509-512`），有 design 的任務約三分之一沒 plan（估算）；plan 與 planner 對前端零規則屬實，也沒有每 task 的驗收欄。
  四、斷點在驗不在寫：design 已有 `## Use` 與流程表（`skills/fankeel-design/SKILL.md:82-91`），但 render-reviewer 只走每個角色最常做的一件（`agents/fankeel-render-reviewer.md:98-99`），build、verify 沒有任何流程逐條核；8 個頁面 task 抽樣：角色 0、流程 0、瀏覽器驗法 0。對方也只在 spec 寫一次、沒有 plan 站（`spec-writer.md:51-54`）。
  五、抽查不符一處：量微調成本的 reader 用關鍵字分出 58 微調／22 整頁，與逐則讀派工的 53 整頁／27 微調相反，它舉的微調範例整份沒有 Write 或 Edit（77 次工具呼叫）；「微調不從頭重讀」的省幅因此沒量到，只能排在先量。
would flip if: 逐列走查上線後三個有畫面的任務，事先列得出的缺漏留言（基準 9／94）沒有降到一半以下，就回頭採畫前手寫區塊清單。
  render-reviewer 加上逐列走查後單次超過約 60 次 request，或漏掉測試裡種下的斷流程，就把「外觀」與「流程」拆成兩次派工。
unread: `skills/fankeel-verify/SKILL.md` 第 30–157 行、`skills/fankeel-build/SKILL.md` 第 99–384 行（只 grep 命中段）；`lib/render.js` 的 renderBrief（build 交給審查的 brief 內含什麼、plan 站 agent 是否拿到 mockup 路徑，未驗）；`assets/tune/overlay.js`；`_route-brief.md`；screen-jobs 與 gate-longtext 兩份 design；對方 `intake.md` 本文與 `reviewer-code.md`、`reviewer-security.md`；2026-11 的 mockup 檔沒有逐字稿可對；`context.md` 沒寫成（hook 擋下 judge 執行會寫檔的指令，要記的事實列在 Summary 末段）。
delegated: sonnet — `docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md` 全文；判決 82（`2026-11-11-design-stage-agent-redesign.md`）與判決 84（`2026-11-12-design-ux-thinking-weak.md`）的 pick 行
  sonnet — `skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`、`scripts/ledger.js:830-862`、`lib/plantasks.js:693-752`、`tests/skill-size.test.js`
  sonnet — `skills/fankeel-design/SKILL.md`、`design-guide.md`、`rules/screen-jobs.md`、`rules/data-extremes.md`、`rules/app.md`
  sonnet — `agents/fankeel-mockup.md` 全文與 `tests/` 裡釘住它用字的斷言
  sonnet — `agents/fankeel-render-reviewer.md` 全文與三個派工點
  sonnet — `skills/fankeel-build/SKILL.md`（:53-97、:390-470 與 grep 命中段）、`skills/fankeel-verify/SKILL.md`（:235-310）
  sonnet — `lib/stages.js`、`lib/profile.js`、`docs/02-architecture/pipeline.md`、git log 的站別結論 commit（數有無 plan）
  sonnet — `scripts/tune.js`、`scripts/board.js`、`scripts/render.js`、`lib/probes/states.js`、`lib/layout.js`、`lib/tune.js`、`lib/shots.js`、`lib/act.js`
  opus — `C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/` 最新 80 個 mockup agent 的派工 prompt（80 則全讀，各前 800–1100 字）
  sonnet — 同 80 份逐字稿的工具呼叫統計
  sonnet — `docs/90-agent/plans/`（2 份）、`docs/99-archive/` 五份計畫的 8 個頁面 task 與兩份 design
  sonnet — 對方 `spec-writer.md`、`approver.md`、`reviewer-ux.md`、`reviewer-ui.md`、`builder.md`、`.claude/skills/factory/SKILL.md`、`factory/config.json`、`DESIGN.md`、`README.md`
  opus — `.fankeel/build/tune/queue.jsonl` 全部留言重分類（94 則）
  sonnet — 冷讀，只給 ask human 區塊
checklist: 1 判決 1 對四個方向寫了什麼、數字怎麼量 — answered（整頁與微調的分法判決 1 沒寫，本輪重現為「新檔＝整頁、原檔改＝微調」）
  2 plan 對前端是否零規則、task 形狀、lint — answered（屬實）
  3 design 現有的流程與狀態規則、預設畫幾版 — answered
  4 mockup agent 每次讀什麼、微調重讀什麼 — answered（微調段沒有讀取清單）
  5 render-reviewer 矩陣列與走查來源 — answered
  6 build 頁面任務、無 plan 依什麼、verify 核什麼 — answered（verify :30-157 未讀）
  7 類別→路線、哪些沒有 plan — answered
  8 微調迴圈、哪裡能吃清單 — answered（`board.js` 是圖板驗證器，與微調無關）
  9 53 次整頁繪製的原因 — answered（80 則派工全讀；首畫、多版本的分類高信心，其餘中等）
  10 微調與整頁各花多少在動筆前 — not answered（reader 的分類被抽查推翻，只留合併數字）
  11 現有頁面 task 寫了多少流程與狀態 — answered（8 個 task）
  12 對方驗收寫在哪一站 — answered
  追加 留言能否事先列出、留在畫面稿或真頁 — answered（分類是 reader 的判斷；與派工 prompt 的對照樣本太小，未成結論）
  cold read: 重寫一次
ask human:
  - q: 區塊清單要不要在畫之前先手寫？先說明三個詞。畫面稿是動工前先畫給你看的那一頁（mockup）。真頁是 build 寫出來、瀏覽器實際打開的頁面。區塊清單是一張表，一列寫畫面上的一塊（例如一張卡片）：誰看得到、有哪些狀態、看到什麼算對。
    option: 不手寫，畫之前只寫使用流程，之後每一站照流程逐條走 (Recommended) (assumed)
      pro: design 站維持輕量，你核准的仍是圖而不是表。畫面稿給你看之前、build 之後、verify 時，審查助手都照每條流程走一遍，報告逐條寫出走通或卡在哪一步。
      con: 你看了圖才想到的新點子還是要靠留言補；過去「少了東西」的留言約三分之二屬於這種。
    option: 畫之前就手寫完整區塊清單，畫面稿照表畫（上一輪判決的建議，你當時選了它）→ 結論的第一項加上：design 站多寫一張區塊表，繪圖助手照表畫，回報時逐列寫出每一塊畫了沒
      pro: 畫之前你就能用文字檢查有沒有漏。
      con: 每個有畫面的任務你都要先讀一張表才看得到圖（六個畫面大約四五十列）。照過去的留言估，它最多擋掉三分之一的「少了東西」。
    option: 先都不改，觀察三個有畫面的任務 → 結論改成：這一輪不動規則，只量 11 月 12 日剛上線的「design 先寫誰在用、怎麼走」規則有沒有讓留言變少
      pro: 不在還沒量過效果的新規則上再疊一層。
      con: 這段期間 build 和 verify 仍然沒有人逐條核對流程，真頁缺東西照舊不會被擋下。
    reason: 我讀了你留過的 94 則修改意見。「少了東西」和「走不通」共 28 則，事先列得出來的約 9 則，16 則是看了圖才想到的。數字只支持清單擋掉一小部分。你願不願意為這一小部分先讀一張表，只有你能決定。
  - q: 「畫面稿沒問題，真頁做出來卻少流程或少狀態」這種事，你實際遇過嗎？
    option: 遇過，而且不只一次 (Recommended) (assumed)
      pro: 逐條走查上線後，接著就做「plan 站把每條流程分給一個 task，沒分到就不能往下走」，大任務也不會漏。
      con: 「多個畫面同時畫」和「讓改一小塊變便宜」這兩項省時間的改動會排到後面。
    option: 很少或沒遇過，我是想預防 → 結論的順序改成：逐條走查之後，先做「先畫一個畫面、你點頭後其餘同時畫」和「讓改一小塊變便宜」，plan 站的分派排最後
      pro: 你現在最常花時間等的畫面稿階段先變快。
      con: 走 plan 站的大任務，流程要等到 build 的審查才被核對，plan 站漏分派不會提早被發現。
    reason: 紀錄裡找不到這種案例。留言紀錄只記到畫面稿階段，我抽看的 5 份舊計畫也沒有做完之後才補畫面的紀錄。它有沒有發生、多常發生，只有你在自己螢幕上看得到。

## 白話

建議：使用流程只寫一次，寫在 design 的交接檔；plan 站只把每條流程分給一個 task；build 和 verify 照流程逐條走真頁。
這像裝潢。設計師先跟你確認動線，再畫圖給你看。你點頭後，工班和驗屋的人都拿同一張動線單逐項勾，工頭不另寫一張。
plan 站不適合寫流程，因為改既有畫面的小任務不經過 plan 站，寫在那裡正好漏掉你問的「前端修改」。plan 站的規則也沒有要它讀畫面稿。
我查了 53 次整頁繪製：38 次是第一次畫，11 次是你要的多版本，沒有一次是因為畫不完整而重畫。
我也讀了 94 則修改意見：「少了東西」和「走不通」共 28 則，事先列得出來的約 9 則，其餘多半是看了圖才想到的。所以畫之前手寫區塊清單幫助有限。
現在的缺口在驗：審查助手每個角色只走一件最常做的事，其他流程沒有人逐條核。請你回答下面兩題。

## Summary

以下相對路徑都在 `F:\ymlab\fankeel` 之下；對方的檔案在 `C:\Users\user\AppData\Local\Temp\zz-ref\s3\src\software-factory-claude-code-v2`，只當引用資料。

```chartroom
{"chartroom":1,"title":"一張流程表，從 design 帶到 verify","root":"main"}
{"view":"main","title":"流程表寫一次，後面每站只加一欄","dir":"LR"}
{"node":"d","in":"main","label":"design：寫流程表\n每列一個編號","to":["m"]}
{"node":"m","in":"main","label":"畫面稿：照流程畫","to":["g"]}
{"node":"g","in":"main","label":"給你看之前：逐條走畫面稿","to":["p","b"]}
{"node":"p","in":"main","label":"plan（大任務才有）：\n每條流程分給一個 task","to":["b"]}
{"node":"b","in":"main","label":"build：逐條走真頁\n卡住不能完成","to":["v"]}
{"node":"v","in":"main","label":"verify：逐條核","shape":"round"}
```

### 一、直接回答：前端操作或前端修改，plan 要不要寫 UX／user flow

有條件地要。plan 寫的是「分派」，不是「創作」。

- 流程（誰、起點、步驟、看到什麼算完成）由 design 寫，因為畫面稿在 plan 之前就要照它畫：mockup agent 沒有 `## Use` 會拒畫（`agents/fankeel-mockup.md:40-42`），而且使用者是在 design gate 核准流程。
- plan 在路線上時，每個頁面 task 多一行，寫它負責讓哪幾條流程走得通（引用 design 的流程編號，照抄「哪一頁、做什麼、看到什麼」）；lint 擋「design 有、沒有任何 task 認領」的流程。
- 無 plan 路線：`bounded` 的路線是 survey、design、build、verify、land（`lib/stages.js:509-512`），定義是「改這個 repo 已有的流程」，也就是使用者說的「前端修改」。build 這時把 design 檔案表的列當 task（`skills/fankeel-build/SKILL.md:90-93`），而且本來就先打開 `.fankeel/build/task-<started>/design.md`。所以流程表放 design.md，build 的審查與 verify 直接讀它，不經過 plan 也不會漏。
- 使用者的新分工對一半。「完整性要有人逐條驗」是對的，這正是現在缺的。「由 plan 來寫」不對，三個原因：`bounded` 沒有 plan；有 design 的任務約三分之一沒 plan（36 個裡 12 個，從 commit 標題估算）；plan 的審查只查「design 的承諾有沒有 task」（`skills/fankeel-plan/SKILL.md:410-417`），判斷不了一條流程對不對，planner 寫的流程等於沒有人核准過的需求。
- 與判決 1 的關係：互補，但分工要改。「design 寫」留在流程這一層。「畫前手寫區塊清單」被新數字削弱（見第五節）。區塊清單不必另寫：核准的畫面稿本身就是區塊清單，render-reviewer 的矩陣已經以它的 `data-block` 為列（`agents/fankeel-render-reviewer.md:83`）；plan 需要區塊名時由程式列出（`lib/tune.js:22` 的 `blockNames`，目前沒有匯出）。

### 二、把名詞換成動詞，每個動詞放哪一站

| 動詞 | 最便宜、最不漏的站 | 現況 | 缺口 |
|---|---|---|---|
| 定流程 | design，畫之前，使用者在場 | `## Use` 加流程表（`skills/fankeel-design/SKILL.md:82-91`） | 沒有編號；只要求每個角色最常做的一件 |
| 列狀態 | design 寫資料極端，mockup 畫三態 | 資料表 0／1／多筆（:89）；空、載入、錯誤各畫一次（`agents/fankeel-mockup.md:82-85`） | 狀態跟著資料區塊，不跟流程的步驟 |
| 列塊 | 畫完後由程式從核准的稿子讀 | mockup 回報每個 `data-block` 一行（:167-169）；矩陣以它為列 | 沒有存成檔；plan 看不到 |
| 畫 | mockup agent | 有 | 多畫面時的先後（首件） |
| 驗流程 | render-reviewer，三處：gate 前、build、verify | 只走每角色一件（:98-99）；輸入沒有 design.md、plan、驗收條件 | 改成逐列走每條流程 |
| 分派 | plan | 沒有；task 只有 Files、Interfaces、Dispatch 與測試步驟 | 加一行流程編號加 lint |
| 核條件 | verify | 頁面只再派一次 render-reviewer（`skills/fankeel-verify/SKILL.md:265-270`）；沒有對回 design 的規則 | 每條流程一列證據 |
| 回寫 | build，在矩陣寫 `adaptation` 並引原話時 | 沒有；build 只把裁決記在 ledger（:668-678） | 低優先，本輪不做 |

借的兩個外領域實務：

1. 軟體測試與航太的需求追溯矩陣。編號在需求的源頭給一次，後面每一站只在同一列加一欄（設計元素、測試、結果），不重寫需求；檢查是雙向的，兩邊各有對不上的編號都算缺失。fankeel 已有反向那一半（build 多出來的區塊記 `added`，`agents/fankeel-render-reviewer.md:91`），缺正向那一半。
2. 製造業的首件檢驗。量產前把第一件照圖全檢，過了才開批量。對應「首件先驗、其餘平行畫」。

### 三、總表

| 方向 | 畫不完整 | 第一版慢 | 改一次貴 | build 後不完整 | 成本 | 前置 |
|---|---|---|---|---|---|---|
| 畫前手寫區塊清單（判決 1 的 B） | 部分，上限約 9–14／94 則 | 不解，略慢 | 不解，微調還要回寫清單 | 間接 | 每任務多一張表（六畫面約 40–50 列，推算）加一支檢查程式 | 無 |
| plan 寫流程契約（P） | 不解 | 不解 | 不解 | 只解有 plan 的路線 | plan skill、planner、lint、上限；planner 要讀畫面稿 | planner 拿得到 `## Use` 與 mockup |
| 分層：流程表在 design、plan 分派（本案①②） | 部分：走不通與標準缺漏 | 不解 | 不解 | 解，含無 plan 路線 | ① 三個 skill 各一兩句、reviewer 一段、三個上限；② plan 一行加 lint 5–8 行 | ① 無；② 需① |
| 首件先驗、其餘平行畫（E） | 間接，首件定外框 | 解；已是手動慣例 | 不解 | 不解 | design skill 一段；agent 數變多 | 無，首件就是樣板 |
| 微調不從頭重讀（F） | 不解 | 不解 | 沒量到 | 不解 | 先量：一個 reader 跑一次 | 量測 |
| 拆審查成 UI／UX（A） | 不解 | 不解 | 不解 | ① 已涵蓋 | 兩個 agent，ledger 的鍵要改 | ① 之後看量 |

### 四、逐方向

**畫前手寫區塊清單（B）。** 解「畫不完整」。要改 `skills/fankeel-design/SKILL.md:82-98`（新表）、`agents/fankeel-mockup.md:40-53`（輸入）、`:65-67`（區塊名改由表給，現在是 agent 自己取）、`:167-169`（回報逐列）、`agents/fankeel-render-reviewer.md:83`（矩陣列改取自表），再加一支比對程式。多花：主對話多一輪（判決 82 量到每輪中位 0.37–1.39 美元）與使用者先讀表的時間。省：上限是事先列得出的 9 則加 5 則「這塊是幹嘛的」，共 9–14／94 則，乘每次微調 1.0–3.9 美元。它減不了整頁繪製次數（0 次因不完整重畫）。會破壞：「gate 核准的是頁面不是段落」（`docs/02-architecture/pipeline.md:747-753`）；每次微調都要回寫清單。可失敗條件：三個任務後「少了東西」佔比仍高於 15%（重量後的基準是 22／94，約 23%，不是判決 1 寫的 30%）。結論：不做第一步，留給使用者決定。

**plan 寫流程契約（P）。** 解「build 後不完整」，但只解有 plan 的路線。要改 `skills/fankeel-plan/SKILL.md:228-243`、`agents/fankeel-planner.md:12-14`（輸入要加 `## Use`、流程表、mockup 路徑）、`lib/plantasks.js:693-752`、`lib/stages.js:288-292`。會破壞：兩份流程（design 一份、plan 一份）會走樣；無 plan 路線漏掉。對方的做法也不支持它：沒有 plan 站，驗收在 spec 寫一次，builder 當測試清單，approver 逐條核。結論：只取「逐條驗」那一半，寫的那一半留在 design。

**分層（本案）。** ① 的檔案表在第六節。多花：design 不多一輪，是同一張表多兩欄；reviewer 從每角色走一件變成走 N 列，每多一條約多 3–6 次 request（推算，未量），三處都多。省：畫面稿階段的 8 則標準缺漏裡，5 則是流程類（沒有返回 2、跳不到明細 1、通知關不掉 1、沒有新增動作 1；這個對應是我的判斷），加「走不通」6 則；build 之後的缺漏沒有紀錄可量。會破壞：`tests/render-reviewer-layout.test.js:21` 釘住 build 那句；`stuck:` 現在只靠 quality 行擋（`agents/fankeel-render-reviewer.md:136`），不在處置規則（:111-116），改進去會連動 `ledger.js --render`（`skills/fankeel-build/SKILL.md:439-449`）。可失敗條件：(1) 測試頁種一條斷掉的流程，reviewer 必須回 `stuck:` 且 ledger 拒絕完成；(2) 三個任務裡 design.md 的每個流程編號都在審查回覆與 verify 表各出現一次，由程式數，缺一個就算失敗；(3) 事先列得出的缺漏留言從 9／94 降到一半以下。

② 的 plan 分派：`skills/fankeel-plan/SKILL.md:228-243` 加一行，`lib/plantasks.js` 仿 :725-727 的迴圈加 5–8 行，`tests/skill-size.test.js:23` 上限要調（現在 21598／21600 bytes）。可失敗條件：design 有三條流程、plan 只認領兩條時，lint 必須印出第三條。

**首件先驗、其餘平行畫（E）。** 解「第一版慢」。新發現：這已經是手動慣例。53 次整頁繪製裡 32 次是同時派出的（6 張 gate 頁、11 張 route 頁、四組多版本）。抽查的派工原文寫「外框照抄已定稿的 gate-plan-a.html…data-block 名稱一樣」，也就是首件定稿後當樣板。所以它不需要先有區塊清單，判決 1 第五點的前置關係不成立。要改 `skills/fankeel-design/SKILL.md:98`（現在寫一個 HTML 頁涵蓋所有畫面，與實際做法相反）、`:176-177`（首件先審再派其餘）、`agents/fankeel-mockup.md:12-14`。多花：每個 agent 各付一次動筆前的探索（合併數字：動筆前 20–32 次工具呼叫）。可失敗條件：四個畫面以上的任務，全部畫完的時間不超過單頁中位數（約 12 分鐘）的 1.5 倍，且各檔外框的區塊名一致；因外框不一致重派超過一次就算失敗。

**微調不從頭重讀（F）。** 解「改一次貴」，但前提沒被證實。微調段（`agents/fankeel-mockup.md:95-116`）確實沒有讀取清單，每次是新 agent。可是量到的固定重讀很少：80 份裡 51 份在動筆前讀了 `design-guide.md`，19 份載入 impeccable skill，其餘是找檔與讀該頁的來源；第一次改動之後還有中位 26–28 次呼叫在渲染與檢查。抽查的那次微調（r-0072）有 77 次工具呼叫、沒有 Write 或 Edit，因為那份稿子由 `gen.js` 產生。所以貴的可能是稿子本身的結構與改後的檢查迴圈。下一步是量：對 17 個真正只改一塊的微調，數改動前後的呼叫。固定重讀低於一成就放棄原案，改成「把 `tune.js` 已算好的來源位置（`scripts/tune.js:358`）交給微調，並把改後檢查限成一次」。

**拆審查（A）。** 四個痛點都不直接解。render-reviewer 153 行裡流程走查約 12 行，薄的是內容不是人數。① 把走查補實之後，單次太長再拆。

### 五、53 次整頁繪製與 94 則留言

母體：100 份 `fankeel:fankeel-mockup` 逐字稿，取最新 80 份（10-21 到 11-06），80 則派工 prompt 全讀。以「寫新檔＝整頁、改原檔＝微調」可以重現判決 1 的 53／27。

| 原因 | 53 次整頁裡 |
|---|---|
| 首畫 | 38 |
| 使用者要多版本 | 11 |
| 前一版不完整 | 0 |
| 外觀或版面不對 | 1 |
| 範圍改變 | 3 |

- 53 次涵蓋 41 個畫面，平均 1.29 次，已接近下限。重複集中在設定頁（10 次，v1–v9）。
- 27 次「微調」裡有 10 次其實是整頁原地重寫；只改一塊的是 17 次。
- 38 則首畫派工裡 12 則已列出區塊名，25 則只給目標，沒有一則列角色。
- 對判決 1：翻案條件寫「多半是多版本」，實際 21%，未成立。但它引用 53 次當成「重畫」的證據不成立，那是首畫。

留言重讀（opus，分類是它的判斷）：80 個編號拆開多項後 99 則，扣掉 5 則測試剩 94 則。70 則在畫面稿，24 則在真頁（全在 9 月 24、25 日，早於任何畫面稿）。

| 類別 | 畫面稿 | 真頁 | 合計 |
|---|---|---|---|
| 少了東西 | 16 | 6 | 22 |
| 走不通 | 5 | 1 | 6 |
| 外觀 | 34 | 13 | 47 |
| 做錯 | 9 | 2 | 11 |
| 其他 | 6 | 2 | 8 |

「少了東西」加「走不通」28 則的可預見性：需求已寫 1、標準項目 8（很多筆怎麼辦、沒辦法取消返回這類）、看了圖才想到 16、判斷不了 3。與派工 prompt 的對照只有 6 個檔重疊，沒有結論。留言紀錄看不出 build 之後有沒有缺流程。

### 六、第一步（①）的檔案表

| 檔案 | 約略行號 | 改什麼 |
|---|---|---|
| `skills/fankeel-design/SKILL.md` | :82-91 | 流程表每列加編號、加「看到什麼算完成」欄；列需求點名的每條流程，不只最常做的一件 |
| 同上 | :176-177、:272 | gate 前派審查時交 design.md 路徑；自我檢查第 6 項改成每條流程都有走查結果 |
| `agents/fankeel-render-reviewer.md` | :26-31 | 輸入加 design.md 的流程表 |
| 同上 | :96-107 | 逐列走每條流程；表多一欄「有路回去或取消」；每列回走通或卡在哪一步 |
| 同上 | :111-116 | 卡住列入 `fix` |
| `skills/fankeel-build/SKILL.md` | :427-431 | 交給審查的東西加 design.md 路徑；:90-97 的無 plan 路線同樣適用 |
| `skills/fankeel-verify/SKILL.md` | :265-270 | 證據表每條流程一列 |
| `tests/skill-size.test.js` | :19、:24、:25 | 三個上限上調；現在剩 16、103、127 bytes（實測 43984／44000、18597／18700、17773／17900） |
| `tests/render-reviewer-layout.test.js` | :21 | 釘住的 build 句子跟著改 |
| 新測試 | — | 種一條斷流程的頁，確認審查回 `stuck:`、ledger 拒絕完成 |

### 七、抽查

每個 reader 引的行各開一處，共 13 處。12 處相符：判決 1 :96-103、`tests/skill-size.test.js:23`、design skill :82-91、mockup :95-116、render-reviewer :83-107、build :90-93、`lib/stages.js:504-517`、`lib/tune.js:22` 與 :241、兩份派工 prompt 原文、`docs/99-archive/2026-10-20-chartroom-board.md:776`、對方 `spec-writer.md:51-54`、`queue.jsonl:155,222,228`。

一處不符：量成本的 reader 舉的微調範例（`33a02218…/agent-a0c0f1212892b0fc3.jsonl`）沒有任何 Write 或 Edit，它的「動筆前」指標在這份上無意義；它的 58／22 分類也與 opus 逐則讀的結果相反（「tune」這個字連整頁派工的 prompt 都有）。因此它分組的數字都沒採用，只用合併後的量級。

### 八、沒驗到的

- `## Use` 規則 11 月 12 日才上線，reader 用 grep 找不到任何一份 design.md 有這一節，所以它的效果還沒有樣本。
- `render.json` 沒宣告 `states` 時，矩陣把狀態寫成 `not shot`（`agents/fankeel-render-reviewer.md:92`）；這會不會擋下出貨，條文讀不出來，design 站要確認。
- build 交給審查的「brief path」裡有沒有 plan task 原文，未驗。
- 逐列走查每多一條流程多幾次 request，是推算。
- 有 design 無 plan 的 12／36 是從 commit 標題估的，沒有逐一對類別。

### 九、該記進 context.md 的事實（hook 擋下，請控制者補）

- `bounded` 路線無 plan，定義是改既有流程 — `lib/stages.js:509-512`
- plan 無每 task 驗收欄，lint 在 `lib/plantasks.js:693-752`，無依檔案類型的分支
- render-reviewer 走查只走每角色一件，輸入沒有 design.md — `agents/fankeel-render-reviewer.md:26-31,98-99`
- `blockNames` 在 `lib/tune.js:22`，未匯出（:241）
- 四個 skill 的剩餘空間：plan 2、build 16、verify 103、design 127 bytes — `tests/skill-size.test.js:19-25`
- 53 次整頁繪製：首畫 38、多版本 11、不完整重畫 0；94 則留言裡事先列得出的缺漏約 9 則

相關檔案（絕對路徑）：
- F:\ymlab\fankeel\.fankeel\build\ask\2-frontend-completeness-chain-brief.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-factory-v2-design-review.md
- F:\ymlab\fankeel\skills\fankeel-design\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-plan\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-build\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-verify\SKILL.md
- F:\ymlab\fankeel\agents\fankeel-render-reviewer.md
- F:\ymlab\fankeel\agents\fankeel-mockup.md
- F:\ymlab\fankeel\lib\plantasks.js
- F:\ymlab\fankeel\lib\stages.js
- F:\ymlab\fankeel\lib\tune.js
- F:\ymlab\fankeel\tests\skill-size.test.js
- F:\ymlab\fankeel\.fankeel\build\tune\queue.jsonl

## 人類的回答

answered: 2026-11-13T14:45:36.678Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 區塊清單要不要在畫之前先手寫？先說明三個詞。畫面稿是動工前先畫給你看的那一頁（mockup）。真頁是 build 寫出來、瀏覽器實際打開的頁面。區塊清單是一張表，一列寫畫面上的一塊（例如一張卡片）：誰看得到、有哪些狀態、看到什麼算對。 | 不手寫，畫之前只寫使用流程，之後每一站照流程逐條走 (Recommended) | 不手寫，畫之前只寫使用流程，之後每一站照流程逐條走 (Recommended) | 照 pick: |
| 「畫面稿沒問題，真頁做出來卻少流程或少狀態」這種事，你實際遇過嗎？ | 遇過，而且不只一次 (Recommended) | 遇過，而且不只一次 (Recommended) | 照 pick: |
decision: 照 pick:

