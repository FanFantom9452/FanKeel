---
judged: 2026-11-03T12:48:06.442Z
model: fable
agent: fankeel-judge
task: "前端設計：角色分畫面少點擊"
session: 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd
stage: design
human: yes
---

# Brief 53 — 審查「使用者地圖」設計：這樣設計好不好，哪裡會壞、哪裡多做、哪裡漏了

## Question

# Brief 53 — 審查「使用者地圖」設計：這樣設計好不好，哪裡會壞、哪裡多做、哪裡漏了

html: yes

## 問題

使用者在 design gate 的原話（2026-11-03）：

> 再派一個判官 思考看看我們這樣設計怎麼樣 先不要進 PLAN

要審的是 spec `docs/90-agent/plans/2026-11-03-saas-user-map-design.md`，以及 design 站報告 `.fankeel/build/task-20261103T120337/design.md`。這份 spec 照上一位判官（`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md`，pick B＋A 的三檔修改）寫成，之後使用者在 gate 又追加了第 7 節「資料長度會變」：

> 渲染出來要考慮 DATA的長度變化等等

**要判的是：這份設計能不能達成使用者要的東西？要照現在這樣進 plan、改幾處再進 plan，還是要重做？** 請像一個要對結果負責的審查者那樣挑毛病，不要只是複述上一位判官。

## 選項

- **A：照現在這樣進 plan。**
- **B：改幾處再進 plan。** 列出每一處：哪一節、改成什麼、為什麼。
- **C：重做。** 說出哪個前提錯了，以及應該怎麼做。

## 使用者原本要的（判斷的標準）

- TODO `docs/90-agent/todo/design-5.md`：
  - 在另一個專案用 fankeel 做前端設計，結果「還行，但沒有到驚艷」。
  - 沒有考慮框架和專案內容。
  - 那個專案有區分角色，每個角色要看到他需要的東西。
  - 要減少點擊次數。
  - 單一畫面的資訊不要太多、太雜。
  - 可以參考別人的 SaaS 平台怎麼設計。
- `/fankeel-ask` 的原話：survey 階段要理解這個專案在做什麼、有哪些使用者、各自想解決什麼問題、想馬上看到什麼、要走什麼流程，再依使用者需要設計流程。
- gate 追加：渲染時要考慮資料長度的變化。

## 請特別檢查

1. **會不會解決「還行，但沒有到驚艷」？** 地圖、流程、`data-roles`、≤7 區塊、一擊，這些都是「不出錯」的規則。它們能讓設計變好，還是只能讓設計不爛？如果缺了讓設計「驚艷」的那一塊，那一塊是什麼，fankeel 能不能用一條可檢查的規則寫出來？
2. **「沒有考慮框架」這一點有沒有被處理到？** spec 幾乎沒提框架（React／Vue 元件庫、既有的 design system、元件命名）。mockup 現在讀專案的 stylesheet 和渲染後的 DOM（`agents/fankeel-mockup.md`），這樣夠不夠？
3. **users.md 由 survey 從程式碼推出角色、問題和流程，靠不靠得住？** 「要解決的問題」「一進來先看到的三件事」這種東西，常常程式碼裡根本沒有。要不要在 survey 的 gate 讓使用者確認或修改地圖？推錯的地圖比沒有地圖更糟嗎？
4. **第 7 節的 `render.js` 溢出偵測**（`scrollWidth > clientWidth`、沒有 `text-overflow: ellipsis`、不是可捲動容器）：會不會誤報很多（刻意 `overflow: hidden`、ellipsis 設在父層、`-webkit-line-clamp`、`transform`、CJK 換行、inline 元素、SVG）？會不會漏報（垂直溢出、`flex` 擠壓、文字壓到別的區塊上）？有沒有更穩的判法？寫進 `render.js` 是對的地方嗎？請讀 `scripts/render.js` 的 CDP 流程（約 :320-:400）。
5. **「資料的長短」表**：survey 從資料模型讀長度限制，實務上 varchar(255) 不代表真資料會到 255。這張表是不是寫錯了地方？mockup 的「常見／極端／空」切換會不會讓 mockup agent 的工作量暴增、tuning loop 變慢？
6. **範圍**：9 個地方由 opus 實作。哪些可以砍或延後，又不影響使用者的目標？哪些是上一位判官加的，但使用者沒要求？
7. **完成標準**能不能真的執行？「在 `tune.js serve` 的頁上實際點」由誰點？「每角色至少 1 個專屬區塊」會不會反而鼓勵為了過關硬做角色專屬區塊？
8. **類別 architectural** 對不對？
9. 有沒有使用者要的東西，spec 完全沒寫？

## 背景

- 上一位判官查過 41 個網路上的設計 skill（表在它的 Summary）：先列角色的 11 個、談權限顯示的 2 個、給點擊數字上限的 0 個。taste-skill 的 `app-screens.md` 有 app 畫面規則，但沒有蒸餾進 fankeel 的 guide。
- survey 報告：`.fankeel/build/task-20261103T120337/survey.md`。
- 任務 task-20261103T120337 現在是 architectural，在 design 站，還沒動任何程式碼。
- 實跑的另一個專案是哪一個，目前不知道。

## 要讀的路徑

- `docs/90-agent/plans/2026-11-03-saas-user-map-design.md`（要審的 spec）
- `.fankeel/build/task-20261103T120337/design.md`
- `docs/90-agent/judgements/2026-11-03-saas-design-workflow.md`（上一位判官；Summary 很長，七個欄位和「三、六個答案細項」最相關）
- `docs/90-agent/todo/design-5.md`
- `.fankeel/build/task-20261103T120337/survey.md`
- `skills/fankeel-design/SKILL.md`、`skills/fankeel-design/design-guide.md`
- `agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`
- `skills/fankeel-survey/SKILL.md`
- `scripts/render.js`、`lib/shots.js`
- 若判斷需要，可派有網路工具的代理補查：taste-skill 的 `app-screens.md` 原文；SaaS 產品（Linear、Stripe dashboard、Notion、Shopify Polaris、Atlassian）怎麼處理角色、密度、長資料；現成的 overflow／layout-shift 偵測做法。

## 什麼算答案

- 選 A、B 或 C。
- 上面 9 個檢查點每一點一句結論，附 path:line 或來源 URL。
- 若選 B：一張「節｜改成什麼｜為什麼」的表，改動要具體到 plan 可以直接照做。
- 一份「砍掉或延後」清單，或寫「沒有可砍的」。
- 一條比現在更能分辨「驚艷」和「還行」的完成標準，或者說明為什麼寫不出來。

## 答案的形狀

依 fankeel-judge 的七個欄位，`ask human:` 放最後；接著 `## 白話`（最多 600 字），再 `## Summary`。Summary 裡放一張表：spec 每一節｜保留／修改／砍｜一句理由。

## Answer

pick: B：改幾處再進 plan — 前提（地圖→流程→data-roles→矩陣）站得住，但第 7 節溢出判法、資料長短表放錯站、完成標準的「實際點」與「每角色 1 專屬區塊」、以及框架與地圖確認兩個空洞，要先改再拆 plan。
why: spec 對「框架」零字（reader：none；survey.md:32 自列 unknown），mockup 只連 stylesheet 與 render.html DOM（fankeel-mockup.md:42-47），使用者四句原話少了一句。
why: users.md 的「要解決的問題」「三件事」程式碼讀不到，survey SKILL 無確認步驟（:418 只有 unknown 行），推錯的地圖會被 render-reviewer 當真強制執行。
why: :61 溢出判法會誤報 overflow:hidden 刻意裁切與父層 ellipsis、漏報垂直溢出與壓到鄰塊；render.js stdout 只印 index.json 路徑（:237），「印一行」違反現有輸出契約。
why: :73「實際點」無人點（tune.js serve 不開瀏覽器不點 :267，mockup 只有一頁 M:12）；:78「每角色 1 專屬區塊」會逼硬做；:76 真專案 seed 子句 :83 自承未知。
why: 全部是下限規則，缺讓畫面「表態」的一條：入口畫面最大區塊＝該角色問題的答案（app-screens.md:188-199、:223-226），可寫成可查規則，見 Summary。
would flip if: 使用者明說只動 design 三檔、不動 survey → 退回上一位判官的 A 路線（bounded，地圖只是 design 內清單）。
would flip if: 實跑專案連 render.json roles 都沒有且不願加 → 完成標準 :72/:75 改以 fankeel 自己的 render.json 為準，其餘 B 表不變。
unread: 網路（Linear／Stripe／Polaris／Atlassian 實站、現成 overflow／layout-shift 偵測做法）— reader 無網路工具未開，第 4 點的替代判法是我自己的知識；app-screens.md 的 marketplaces 第二份副本未 diff；F:/ymlab 全域 Glob 逾時；lib/stages.js:509 已在 context 未重開。
delegated: docs/90-agent/plans/2026-11-03-saas-user-map-design.md — opus；.fankeel/build/task-20261103T120337/design.md、docs/90-agent/todo/design-5.md — sonnet；.fankeel/build/task-20261103T120337/survey.md — sonnet；docs/90-agent/judgements/2026-11-03-saas-design-workflow.md — sonnet；skills/fankeel-design/SKILL.md、design-guide.md — sonnet；agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md — sonnet；skills/fankeel-survey/SKILL.md — sonnet；scripts/render.js、lib/shots.js、scripts/tune.js — sonnet；C:/Users/user/.claude/plugins/cache/taste-skill/taste-skill/2.1.5/skills/taste-skill/references/app-screens.md（含 judgement 內 URL 查找）— sonnet。
checklist: 1 spec 各節／實作處／完成標準／§7／類別／框架／gate 確認／驚艷 — answered（spec 無類別行、無 9 與 opus 字樣，10 個檔案）；2 design.md 站報與使用者原話 — answered（design.md 無使用者原話，第 7 節在 spec）；3 design-5.md 逐字 — answered；4 survey.md 結論與另一專案 — answered（專案未知）；5 上一位判官七欄與數字出處 — answered（≤7 來自 Miller/Vizro/reeswell 下緣，一擊與 data-roles 無外部出處）；6 design SKILL/guide 框架字眼、tuning 成本、誰點、密度規則 — answered；7 mockup/render-reviewer 輸入與溢出檢查 — answered（兩者皆無）；8 survey SKILL gate 與資料模型 — answered（皆無）；9 render.js CDP／shots.js schema／tune.js serve — answered；10 app-screens.md 本機副本 — answered；11 stages.js:509 — 已在 context 未重開。
ask human:
  - q: 實跑的「另一個專案」是哪一個？它的 `.fankeel/render.json` 有沒有 `roles`，有沒有能塞最長資料的 seed？
    option: 有 roles 的專案 (assumed)
      pro: 完成標準 :72、:75 的角色對齊直接可跑，矩陣有欄可比。
      con: 若沒有 seed，:76 第三子句仍只能在 mockup 極端頁驗。
    option: 沒有 roles 的專案 → B 不變，但 plan 第一個任務先替該專案加 roles，:72/:75 在加完前以 fankeel 自己的 render.json 代驗
      pro: 不卡在對齊，先把規則落地。
      con: 「看得出差別」要等 roles 加完才成立。
    option: 不確定或暫不指定 → 完成標準改以 fankeel 自己 + mockup 極端頁為準，真專案實跑延後成獨立 TODO
      pro: 這個任務可以收斂完成。
      con: 使用者原話的「在另一個專案實際跑一次」沒做到。
    reason: 哪個專案、它的 render.json 與 seed，只有使用者知道；survey.md:32 與 design.md:20 都列 unverified。
  - q: 「沒有考慮到框架」的「框架」是指前端框架與元件庫（React／Vue、antd／MUI 之類），還是專案既有的 app shell 與導覽慣例，還是兩者？
    option: 兩者 (assumed)
      pro: users.md 一行「畫面骨架」同時記元件庫與 shell，mockup 新區塊沿用既有元件 class。
      con: survey 多讀 package.json 與 render.html 的 shell，約多一次 reader。
    option: 只有元件庫 → B 表 §1／§5 的框架行只寫「元件庫與其 class」
      pro: 規則單純。
      con: 畫出來的頁可能與既有導覽不一致。
    option: 只有既有導覽與 shell → B 表只要求 mockup 從 render.html 保留 shell、不另畫導覽
      pro: 零新輸入，mockup 已讀 render.html。
      con: 元件長相仍可能與專案元件庫不同。
    reason: survey.md:32 把這個字的意思列為 unknown；它是使用者說話時的本意，檔案裡沒有。
  - q: 使用者地圖要不要在 survey gate 讓您確認（選項一的說明列出每個角色的問題與三件事，選它即確認；要改就 Stay in Survey）？
    option: 要確認 (assumed)
      pro: 推錯的「要解決的問題」不會被 render-reviewer 當真；不加新 gate，只是選項說明變長。
      con: 每個有前端的專案 survey gate 多讀幾行。
    option: 不確認，survey 推就用 → B 表 §2 的確認列刪掉，讀不到的格留「不知道」且 design 3a 遇「不知道」時以 ask human 補問
      pro: gate 不變。
      con: 地圖錯了要到 design 才發現，多一輪。
    reason: 這是使用者對流程的偏好——要不要多讀一段來換正確的地圖，沒有檔案能替使用者決定。

## 白話

結論：這份設計方向對，但先改幾處再進 plan，不用重做。
打個比方：現在的 spec 像一份「不會出錯」的餐廳檢查表——桌數不超過七、主菜一步可點、每位客人看自己的菜單；但沒有一條逼廚師「這道菜是為誰做的」。驚艷的那一塊是：每個角色一進門，畫面最大的那塊就是他來這裡要解決的事，而不是一排通用小工具。這一條可以寫成可查的規則，我在 Summary 寫了。
還有四個洞：您說的「沒考慮框架」spec 一字沒提；角色「要解決的問題」程式碼裡沒有，survey 用猜的、又沒讓您確認，猜錯會被後面的檢查當真；資料長短的偵測會誤報也會漏報，而且表格放在 survey 填不到；完成標準的「實際點」沒人點、「每角色一個專屬區塊」會逼人硬做。
有三件事只有您知道，列在上面問您：實跑哪個專案、「框架」指什麼、地圖要不要您確認。

## Summary

### 一、每個 reader 找到什麼（抽查結果）

**spec（opus）**：84 行，§1–§8 加「完成標準」「沒驗的」；全文無類別行、無「9 個」或 opus 字樣，按檔案數是 10（users.md、survey SKILL、stages.js、design SKILL、design-guide、mockup.md、render-reviewer.md、render.js、pipeline.md、tests/）。框架：none。survey gate 確認地圖：none。「驚艷」只在 :70 當選專案的條件。users.md 來源只有程式碼（:23 讀 README、路由、權限、資料模型、render.json、導覽），讀不到時只有長短表有「寫不知道」規則（:58），問題／三件事沒有。:73「實際點」未指明誰點。≤7 與一擊的數字 spec 沒給出處。沒驗的：:82 實跑專案與 roles、:83 seed。抽查 :54-78：全部吻合。

**design.md ＋ design-5.md（sonnet）**：design.md 無使用者原話，無第 7 節（第 7 節在 spec）；:20 unverified 三項（專案、roles、seed）；:5-15 九列全部「implementer, opus」——brief 的「9 個 opus」來自這裡而非 spec。design-5.md:9 使用者四句原話：框架與專案內容、角色、少點擊、單屏從簡，加「網路找 SaaS」；完成條件含「在另一個專案實際跑一次，能看出差別」。抽查 design.md:18-21、design-5.md:9：吻合。

**survey.md（sonnet）**：:32 unknown——哪個專案、角色清單在哪、「框架」指 React 還是導覽慣例；:34 class bounded 並預告新增角色清單步驟即升 architectural；:28 Stripe／Notion／Atlassian／Polaris 未開；無資料長度、無驚艷。抽查 :32-35：吻合。

**上一位判官（sonnet）**：:184 Operate 約 8 條，≤7 出處「Miller／Vizro／reeswell 5–9 取下緣」，一擊與 data-roles 無外部出處（data-roles 是補 render-reviewer.md:70 的內部理由，:79）；:166 自承 taste-skill app-screens「沒有蒸餾進來」；:86 ask human nothing；無驚艷、無框架建議、無資料長度。抽查 :184：吻合。

**design SKILL ＋ guide（sonnet）**：框架字眼只有 guide:21「stack 建議留在 skill」與 :109；tuning loop 無輪數上限（SKILL.md:163），一輪只改指名區塊（:167-169）；`tune.js serve` 的頁給使用者在瀏覽器點（:147-150），agent 只處理 `tune.js wait` 的請求；guide 無密度上限、無點擊數、無截斷規則，有 :72 無橫向捲動、:79 三態、:105 禁 placeholder；「One approach, not a catalogue」（:300）。抽查 :145-150：吻合。

**mockup ＋ render-reviewer（sonnet）**：mockup 輸入＝guide、prompt 指名 skills、catalog、exclude.json、stylesheet 連結（:42-43）、render.html DOM（:44-46）；不讀 map.md／survey.md；無框架／元件庫規則；無樣本資料規則；model opus（:5）。render-reviewer 無溢出／截斷檢查；disposition（:78-82）recapture 只在 Evidence 失敗、fix 只在 missing／contradicted／added；唯一的頁面互動是 `--act steps.json`（:34-44），無 fixture 欄位。抽查 mockup:42-47：吻合。

**survey SKILL（sonnet）**：gate 選項未列於檔內，:425「選項一的說明要寫接受了什麼」，:427-428 報告以 ```json gate``` 收尾；無任何修正結論的步驟；無 schema／migration／model／varchar 字眼；:418 `unknown:` 是唯一「需確認」欄位；無角色／使用者作為調查對象。抽查 :416-419：吻合。

**render.js／shots.js／tune.js（sonnet）**：CDP 流程 :365-404——navigate、loadEventFired、steps、`shotTo`（:347-351 viewport only，無 captureBeyondViewport）、唯一的 `Runtime.evaluate` 在 :401 抓 outerHTML；全 repo 無 scrollWidth／clientWidth／LayoutShift；cell 列 :228-232 `{role,page,url,png,html,ok,viewport?,theme?,width,height}`；stdout 只印 index.json 路徑（:237）；`viewport`／`theme` 頁只限 guest（:221-222）。shots.js：page 欄位 name／url／src／viewport／theme，無 fixture／state；url 任意字串可帶 `?`（render.js:142-148 保留）。tune.js serve：靜態或 `--proxy`，不開瀏覽器、不點（:267-271）。抽查 :398-404：吻合。

**app-screens.md（sonnet）**：本機兩份副本；:150「誰開、多常開、什麼裝置」是唯一角色線索；:188-199 一屏一問題、最大區塊承載它；:212-214「沒有問題的區塊刪掉」；:223-226 最常做的事一擊；:1012-1019 密度帶 6–25／25–50／120 資料點；:721-723 身分欄不截斷；:733 一行省略號；:1033-1065 空值／空態／載入／錯誤。抽查 :223-226、:1012-1020：吻合。

### 二、九個檢查點，各一句

1. **驚艷**：spec 全是下限規則，沒有一條逼畫面表態；缺的是「入口畫面最大區塊＝該角色問題的答案，內含最常做的事的控制項」（app-screens.md:188-199、:223-226），可寫成可查規則（見第五節）；spec 只在 :70 把「驚艷」拿來選專案。
2. **框架**：spec 零提及（reader：none），survey.md:32 連字義都列 unknown，mockup 只連 stylesheet 與 DOM（fankeel-mockup.md:42-47）、不讀 package.json／元件庫／app shell——不夠，使用者四句少了一句。
3. **users.md 可靠性**：角色與「看不到」可從路由／權限讀，「要解決的問題」「三件事」讀不到；survey SKILL 無確認步驟（:418），spec §2 也無（reader：none）；推錯會被 render-reviewer 以 contradicted→fix 強制執行（render-reviewer.md:78-82），所以比沒地圖糟；用既有「選項一說明列出接受了什麼」（survey SKILL:425）列地圖即確認，零新機制。
4. **溢出偵測**：:61 的判法會誤報（`overflow:hidden` 刻意裁切、`-webkit-line-clamp`、ellipsis 設在父層而被量的是子元素），會漏報（`scrollHeight>clientHeight` 垂直撐高、絕對定位壓到鄰塊、整頁橫向捲動）；render.js 是對的地方（唯一的 evaluate 在 :401），但結果該寫進 index.json cell（:228-232）而非 stdout（:237 只印路徑）；更穩的三層判法在 B 表。
5. **資料長短表**：寫錯地方——survey 不讀 schema（survey SKILL 無 schema／migration／model 字眼），varchar(255) 不是真資料，大半格會是「不知道」；改成 design.md 每畫面的「常見／極端範例字串」；三態若三份 DOM，tune 每改一塊變三塊（SKILL.md:167-169），改成屬性切換。
6. **範圍**：10 個檔案（spec）／9 列 opus（design.md:5-15）；可砍 users.md 長短表、「常見」獨立 DOM；可延後 `[persuade]` 7 條、每角色 `context.js add`（spec:25）、真專案 seed 子句；上一位判官加而使用者沒要求的：`[persuade]`、`context.js add`、stages.js 注入句（後者是必要管線，留）。
7. **完成標準**：「實際點」無人點（tune.js:267 不開瀏覽器，mockup 只一頁 M:12-13）→ 改靜態查「控制項在首屏」，真一擊留 verify 用 `render.js --act`；「每角色 1 專屬區塊」會逼硬做（viewer ⊂ editor 本來就無專屬）→ 改「最大區塊對應問題」。
8. **architectural 對**：users.md 形狀被 survey、design、mockup、render-reviewer 四方讀，加 render.js 輸出契約變更，符合 stages.js:509「他者依賴的介面」；survey.md:34 已預告。
9. **漏寫**：框架（零）、專案內容（mockup 不讀 map.md，M:44）、網路 SaaS 規則的蒸餾（app-screens 密度帶／最大區塊／身分欄不截斷未進 §4；judge:166 自承）、「看得出差別」只靠 :78 的弱指標。

### 三、B 表：節｜改成什麼｜為什麼

| 節 | 改成什麼 | 為什麼 |
|---|---|---|
| §1 users.md :17 | 加一行「畫面骨架」：前端框架／元件庫（package.json deps）、既有 app shell 與主導覽（render.html）；「要解決的問題」「三件事」讀不到的格寫「不知道」，不由程式碼硬推（同 :58 規則） | 框架零提及；問題與三件事程式碼裡沒有 |
| §2 survey :23-26 | survey gate 選項一的說明列出地圖每列（角色：問題／三件事／最常做的事），選它即確認；任一「要解決的問題」為「不知道」時 gate 加一題問使用者；:25 每角色 `context.js add` 改為「可選」 | survey SKILL:425 已有機制，不必新 gate；:418 無確認步驟 |
| §3 design :30-33 | 3a 每角色一列加「入口畫面最大區塊＝該角色問題的答案，內含最常做的事的控制項（`data-action`）」；mockup prompt 帶每角色的問題句與極端範例字串，不只帶 users.md 路徑 | 驚艷的差別在「一眼知道我來幹嘛」；mockup 不讀 map.md（M:44） |
| §4 guide :38-39 | Operate 加 4 條自 app-screens：最大區塊承載該畫面的問題（:188）、沒有問題的區塊刪掉（:212）、密度帶 6–25／25–50／120 資料點（:1012）、身分欄不截斷、其他欄一行省略（:721-733）；`[persuade]` 7 條與 :28 略過規則延後 | judge:166 自承未蒸餾；persuade 使用者沒要求 |
| §5 mockup :44-46 | 加讀 map.md 與 users.md；每個資料區塊 DOM 只一份，極端值放 `data-long`／`data-rows` 屬性，頁面一個切換（常見／極端）用 script 換字；空態沿用 guide:79；新區塊沿用 render.html 既有元件 class 與 shell | 三份 DOM 讓 tune 一塊變三塊；框架 |
| §6 render-reviewer :50-52 | 保留；溢出改讀 index.json cell 的 `overflow`／`overlap` 欄位 | render.js stdout 只印 index 路徑（:237） |
| §7 render.js :61 | 三層：(1) `documentElement.scrollWidth>clientWidth` → `overflow: page`；(2) 每個頂層 `[data-block]`（不含子孫）：`scrollWidth>clientWidth ∨ scrollHeight>clientHeight` 且 computed `overflow-x/y` 為 `visible` → `overflow`；為 `hidden`／`clip` 且無 ellipsis／line-clamp → `clipped`（警告不擋）；`auto`／`scroll` 略；(3) 頂層 data-block 的 rect 兩兩不相交，交疊 → `overlap`。寫進 cell（:228-232），stdout 不變；對 mockup 的 `?state=extreme` 跑（render.js:142-148 保留 `?`） | 原判法誤報裁切與父層 ellipsis、漏報垂直與壓鄰塊；render.json 無 fixture（shots.js:51）；截圖只拍 viewport（:348） |
| §7 長短表 :58 | 從 users.md 砍；改 design.md 每畫面一張「欄位｜常見範例｜極端範例｜0/1/多筆」，來源 seed／fixture／tests，沒有就自造極端值 | survey 不讀 schema；varchar 不是真資料 |
| §8 tests :66 | 加：`overflow:hidden` 無 ellipsis 的 80 字區塊印 `clipped` 不印 `overflow`；固定高度被撐高的印 `overflow`；兩塊 rect 交疊印 `overlap` | 區分誤報與漏報 |
| 完成標準 :73 | 「實際點」改「入口畫面 mockup 內有該角色 `data-action` 控制項且 `rect.top < viewport height`」；真一擊留 verify，用 `render.js --act` 一步 click 後 shot 檢查目標區塊在 DOM | tune.js 不點；mockup 一頁 |
| 完成標準 :74 | ≤7 保留；「data-roles 全相同」改「至少兩個角色的入口畫面最大區塊不同」 | 避免硬做專屬塊 |
| 完成標準 :76 | 改「mockup 切極端：index.json 無 `overflow`／`overlap`；真專案有 seed 才跑第三子句」 | :83 自承 seed 未知 |
| 完成標準 :78 | 改「每角色入口畫面的最大區塊對應 users.md 該角色『要解決的問題』，舊 mockup 無此對應」 | 比「1 專屬區塊」能分辨 |

### 四、砍掉或延後

- 砍：users.md「資料的長短」表（survey 填）→ 改 design.md 範例字串。
- 砍：「常見」獨立 DOM 變體 → 屬性切換，兩態（常見／極端）＋既有空態。
- 延後：`[persuade]` 標記 7 條與 :28 略過規則（使用者沒要求，Operate 規則先落地）。
- 延後：spec:25 每角色一條 `context.js add`（改可選）。
- 延後：真專案 seed 極端值子句（有 seed 才跑）。
- 保留：users.md 本體、survey `users:` 行、design 3a、Operate 小節、`data-roles`、render-reviewer 對齊、render.js 量測（改判法）、pipeline.md、tests、stages.js 注入句。

### 五、一條比現在更能分辨「驚艷」與「還行」的完成標準

「每個角色的入口畫面，面積最大的頂層 `data-block`（以 `getBoundingClientRect` 面積計）的 `data-roles` 含該角色、名字等於 users.md 該角色列『要解決的問題』指到的區塊，且這個區塊內含該角色最常做的事的 `data-action` 控制項並在首屏；舊 mockup 的最大區塊是通用清單或導覽。」可用 design-lint.js 靜態查。它不能完整寫出「驚艷」——手感與排版品質仍靠 guide 的 85 條與 skill；它能寫出的是「畫面有立場」：每個角色一進來，最大的那塊就是他的答案，而不是一排通用小工具。這是 app-screens.md:188-199、:212-214、:223-226 三條的合併，也是 ≤7 與一擊兩條下限規則管不到的那一塊。

### 六、spec 每一節的處置

| 節 | 處置 | 一句理由 |
|---|---|---|
| §1 使用者地圖 | 修改 | 加「畫面骨架」行與「不知道」規則 |
| §2 survey 寫地圖 | 修改 | gate 選項一列出地圖即確認；context.js add 改可選 |
| §3 design 先排流程 | 修改 | 加「最大區塊＝問題答案」；prompt 帶問題句與範例字串 |
| §4 Operate 小節 | 修改 | 加 4 條 app-screens；persuade 延後 |
| §5 mockup 標角色 | 修改 | 讀 map.md；一份 DOM 屬性切換；沿用既有元件 |
| §6 render-reviewer 對齊 | 保留（微改） | 改讀 index.json 欄位 |
| §7 render.js 溢出 | 修改 | 三層判法、寫進 cell、對 mockup 極端頁跑 |
| §7 資料長短表 | 砍 | 移到 design.md 範例字串 |
| §7 三態切換 | 修改 | 兩態＋既有空態，屬性切換 |
| §8 文件與測試 | 修改 | 加誤報／漏報測試 |
| 完成標準 :72 | 保留 | 可跑（視實跑專案 roles） |
| 完成標準 :73 | 修改 | 靜態查控制項在首屏；真一擊留 verify |
| 完成標準 :74 | 修改 | data-roles 全相同改最大區塊不同 |
| 完成標準 :75 | 保留 | 矩陣既有 |
| 完成標準 :76 | 修改 | seed 子句改條件式 |
| 完成標準 :78 | 修改 | 改最大區塊對應問題 |
| 沒驗的 :82-83 | 保留 | 轉成 ask human 三題之一 |

### 七、抽查與判定的關係

九處抽查無一處與 reader 說法不符。判 B 而非 A，是因為第 2、3、4、7 點各有一處會讓 plan 照做後失敗或做錯（框架空白、地圖無確認、溢出誤報、實際點無人點）；判 B 而非 C，是因為前提（三站共用一份地圖、`data-roles` 補 render-reviewer.md:70 的欄位、架構類別）經上一位判官與本次抽查都站得住，survey.md:34 也預告了這條升級路徑。

### 八、已寫入 context.md（task-20261103T120337，第 10–18 條）

render.js:401 無溢出量測且截圖只拍 viewport；shots.js:51 無 fixture 欄位、url 可帶 query；tune.js:267 不開瀏覽器不點；survey SKILL:418 無確認步驟且不讀 schema；app-screens.md 本機路徑與四組行號（記在 judgement:166）；design-guide:72/:79/:105 既有規則；render-reviewer:78 無溢出檢查；mockup:44 不讀 map.md；spec:73/:78/:61 三處待改。

## 人類的回答

answered: 2026-11-03T12:49:09.574Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 實跑的「另一個專案」是哪一個？它的 `.fankeel/render.json` 有沒有 `roles`，有沒有能塞最長資料的 seed？ | 有 roles 的專案 | 有 roles 的專案 | 照 pick: |
| 「沒有考慮到框架」的「框架」是指前端框架與元件庫（React／Vue、antd／MUI 之類），還是專案既有的 app shell 與導覽慣例，還是兩者？ | 兩者 | 兩者 | 照 pick: |
| 使用者地圖要不要在 survey gate 讓您確認（選項一的說明列出每個角色的問題與三件事，選它即確認；要改就 Stay in Survey）？ | 要確認 | 要確認 | 照 pick: |
decision: 照 pick:

