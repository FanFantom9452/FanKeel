---
status: design-intent
last_verified: 2026-11-03
---

# 前端設計：survey 先畫使用者地圖，design 依地圖先排流程再畫畫面

**Task:** task-20261103T120337（TODO `design-5`），architectural
**Decided on:**
- [../judgements/2026-11-03-saas-design-workflow.md](../judgements/2026-11-03-saas-design-workflow.md)（fable，pick B＋A 的三檔修改，不做 C）
- [../judgements/2026-11-03-saas-design-review.md](../judgements/2026-11-03-saas-design-review.md)（fable，審查：pick B，改幾處再進 plan；使用者答：實跑專案有 roles、「框架」指元件庫與 app shell 兩者、地圖要在 survey gate 確認）
- [../judgements/2026-11-03-mockup-framework-lockin.md](../judgements/2026-11-03-mockup-framework-lockin.md)（mockup 不能把畫面鎖死在既有框架與 shell：設計可依規模重構畫面或換 shell；fable 判只有 guide「不另畫導覽」與 mockup「原 shell 內」兩句真擋，使用者答要依選的規模決定，故改為設計書聲明規模、使用者在 design gate 選）

fankeel 的前端設計現在只拿專案的 stylesheet 和渲染後的 DOM 來畫，沒先問有哪些角色、各自一進來要看到什麼、最常做的事要走幾步，也不看專案用什麼框架和元件庫。角色只在驗證端的 render-reviewer 矩陣出現，設計端斷了鏈。這份設計把「誰用、來解決什麼、幾步、看不到什麼、畫面骨架」變成 survey 的產出，經使用者在 survey gate 確認，design、mockup、render-reviewer 都讀同一份。

讓設計從「還行」變「驚艷」的那一條是：**每個角色一進來，畫面上最大的那塊就是他來這裡要解決的事的答案**，裡面就有他最常做的事的按鈕，而不是一排通用小工具（taste-skill `app-screens.md:188-199`、`:223-226`）。其餘規則（≤7 區塊、一擊、`data-roles`）是不出錯的下限。

## 1. 使用者地圖（users.md）

- 一頁 markdown `users.md`，存在專案自己的 docs 樹（docs.json 的 architecture 或 reference bucket）；不放 `.fankeel/build/`（任務結束就失聯），不塞 `render.json`（`lib/shots.js:72` 只留 `name` 與 `pages`）。
- 第一行一句話：這個專案在做什麼。
- 「畫面骨架」一段：前端框架與元件庫（讀 `package.json` 的 dependencies），既有 app shell 與主導覽（讀 render.html）。
- 一張表，一角色一列：角色｜要解決的問題｜一進來先看到的三件事｜最常做的事：入口→步驟→完成（步數）｜看不到／不能做（標「disabled＋原因」或「隱藏」）。
- 程式碼讀不到的格寫「不知道」，不硬推；「要解決的問題」和「三件事」通常只有使用者知道。
- 角色名必須等於 `.fankeel/render.json` 的 `roles[].name`；表下一行寫 `roles ↔ render.json` 的對齊狀態。
- fankeel 自己的範例放 `docs/02-architecture/users.md`（guest 一列）。

## 2. survey 寫地圖，使用者在 gate 確認

- `skills/fankeel-survey/SKILL.md` 加步驟「使用者地圖」：只在專案有前端（profile `design.mockup` 不是 false，或專案有 `.fankeel/render.json`）時做；讀 README、`package.json`、路由檔、登入與權限檢查、render.json 的 pages、既有導覽；第一次寫 users.md，之後每次 survey 核對並更新。
- survey 報告加一行 `users: <path>`，或 `users: none — <why>`。
- survey gate 選項一的說明列出地圖每一列（角色：問題／三件事／最常做的事），選它就是確認；要改就選 Stay in Survey。任一角色的「要解決的問題」是「不知道」時，gate 多一題問使用者。
- 每個角色用 `context.js add` 記一條是可選，不是必做。
- `lib/stages.js` 的 survey 讀 skill 那句改成 `Read the fankeel-survey skill on entry: ratchet the class with task.js route; user map.`：注入內容離 2400 字元上限只剩 19 字元（`tests/render.test.js:569`），第 5 條規則的每一段都被測試或文件鎖住，加一整句或一個模板欄位都放不下；`users:` 行的格式寫在 skill 的 Output。

## 3. design 先排流程，再畫畫面

- `skills/fankeel-design/SKILL.md` 在 mockup 步驟前加 3a「流程先於畫面」：讀 survey 報告 `users:` 指的頁；把每個角色最常做的事寫成步驟並數步數，目標是從該角色的入口畫面一次點擊就到。
- design.md 加一張「角色 × 流程 × 步數 × 入口畫面 × 流程上的畫面（新增／合併／刪除）× 最大區塊」表：最大區塊是該角色「要解決的問題」的答案，裡面放最常做的事的控制項（標 `data-action`）。
- design 寫明重構規模：refine（既有畫面內的區塊）、restructure screens（新增、合併、刪除畫面與入口）、replace the shell or navigation（換 shell 或導覽）；使用者在 design gate 選規模。
- design.md 每個畫面加一張資料範例表：欄位｜常見範例｜極端範例（最長、最大位數）｜0／1／很多筆；來源依序是 seed、fixture、tests，都沒有就自己造極端值。
- 方法句寫明被重設計的是哪一部分；重構 shell 就寫 shell（`skills/fankeel-design/SKILL.md:112-113`）。
- mockup 只畫流程上會經過的畫面，每個畫面標一個主要任務。
- 給 mockup agent 的 prompt 帶 users.md 路徑、角色名、每個角色的「要解決的問題」原句、畫面骨架，以及資料範例表（profile 的值不會自己傳到 subagent，必須寫進 prompt）。
- `lib/stages.js` 的 design 讀 skill 那句改成 `Read the fankeel-design skill on entry: user map, spec file, self-review.`（只剩 49 字元，加一整句放不下）。

## 4. 設計指南加 Operate 小節

- `skills/fankeel-design/design-guide.md` 在 Direction 後加「Operate」小節：
  - 先列角色與各自先看的三件事。
  - 每個畫面面積最大的區塊，承載這個畫面要回答的問題；回答不了任何問題的區塊刪掉（`app-screens.md:188`、`:212`）。
  - 一屏一任務、一個主要操作；最常做的事從入口一擊。
  - 漸進揭露最多兩層。
  - 沒權限的主流程操作顯示 disabled＋原因，只有次要功能才隱藏。
  - 單屏頂層區塊 ≤7；資料點密度依畫面類型落在 6–25、25–50 或約 120 的帶內（`app-screens.md:1012`）。
  - 表格：批次操作選列後才出現、全域操作 ≤5、列操作少於 3 個用 icon 否則收進選單。
  - 身分欄（名稱、編號）不截斷，其他欄一行加省略號；數字用等寬數字並容得下最大位數；每個資料區塊用最長、最短、0／1／很多筆都畫過（`app-screens.md:721-733`）。
  - 新區塊用專案自己的元件放在既有 app shell 裡；mockup 只在設計書明說要重設計導覽或 shell 時才畫自己的導覽或 shell（Direction 對每個重設計都要求如此）。
  - 三擊不是硬規則，判的是使用者能不能一眼看出下一步在哪。
- 不另起一份 SaaS 指南：現有 guide 只有 5–7 條是 landing 限定，另起一份會複製其餘規則，兩份會漂移。

## 5. mockup agent 標角色、用極端資料畫

- `agents/fankeel-mockup.md` 的 Before drawing 加：讀 prompt 指的 users.md 與 `.fankeel/map.md`；照畫面骨架，新區塊預設沿用 render.html 既有的元件 class 與 shell；只有設計書明說重設計導覽或 shell（規模＝換 shell 或導覽）時，才畫在設計書畫的 shell 裡，元件仍取自專案元件庫。
- tuning loop 重寫的 part 可以是整頁，只要設計書的方法句這麼說（`agents/fankeel-mockup.md:55-56`）。
- 每個 `data-block` 加 `data-roles="a b"`，省略代表所有角色都看得到；最常做的事的控制項加 `data-action`。
- 每個資料區塊只有一份 DOM：極端值放在 `data-long`、`data-rows` 屬性，頁面一個切換（常見／極端），用 script 換字；URL 帶 `?state=extreme` 時預設切到極端。空態照 guide 既有的三態規則畫。
- 每個畫面回報：主要任務、最大區塊名、一擊可達的操作、頂層區塊數；頂層區塊 >7 時，自己改到合格再回（`data-roles` 省略本來就代表所有角色都看得到，所以不算缺）。

## 6. render-reviewer 對齊

- `agents/fankeel-render-reviewer.md` 判「某角色不該見」時，優先讀 mockup 的 `data-roles`，其次才是 ask 和 render.json。
- users.md 的角色名和 render.json 對不上時，disposition 是 `recapture`。
- 讀 index.json 每個 cell 的 `layout.overflow`、`layout.overlap`：有任何一項就判 `fix`；`clipped` 只列出，不擋。
- Input 加 users.md 路徑；矩陣的欄仍然來自 render.json roles。

## 7. render.js 量溢出

- `scripts/render.js` 每張截圖後用 `Runtime.evaluate` 量三層，結果寫進 `<stem>.layout.json`，`--config` 時 guest 的 cell 帶 `layout` 欄（`render.js:228-232`；要登入的角色沒有 DevTools 用的登入 profile，記 `layout: null`），另記面積最大的頂層區塊 `largest` 與首屏內的 `data-action`（`firstScreen`）；stdout 照舊只印檔案路徑：
  - 整頁：`documentElement.scrollWidth > clientWidth` → `overflow: page`。
  - 每個頂層 `[data-block]`（不量子孫）：`scrollWidth > clientWidth` 或 `scrollHeight > clientHeight`，computed `overflow-x`／`overflow-y` 是 `visible` → `overflow`；是 `hidden`／`clip`，又沒有被排除 → `clipped`（x 軸只有 `text-overflow: ellipsis` 排除；y 軸只有 `line-clamp` 排除，省略號不排除 y）；是 `auto`／`scroll` → 不記。
  - 頂層 `[data-block]` 的 rect 兩兩相交 → `overlap`。
- 對 mockup 的 `?state=extreme` 頁也能跑（`render.js:142-148` 保留 query）。

## 8. 文件與測試

- `docs/02-architecture/pipeline.md` 的 survey 與 design 段記下地圖的欄位、確認方式與流向。
- `tests/` 加測試：
  - survey 與 design 的注入規則含新句子。
  - `docs/02-architecture/users.md` 存在，角色名等於 fankeel 自己 render.json 的 roles。
  - `render.js`：固定寬度、`overflow: visible` 的 80 字區塊記 `overflow`；同一區塊改 `overflow: hidden`、沒有省略號，記 `clipped` 不記 `overflow`；加上 `text-overflow: ellipsis` 後兩者都不記；固定高度被撐高的區塊記 `overflow`；兩塊 rect 交疊記 `overlap`。

## 延後（這個任務不做）

- landing 取向規則加 `[persuade]` 標記、operate 模式略過它們。使用者沒要求，等 Operate 小節落地後再看要不要。
- 真專案 seed 塞最長值後再跑 `render.js`：有 seed 才做，沒有就只驗 mockup 的極端頁。

## 完成標準（可失敗）

在使用者說「還行，但沒有到驚艷」的那個有角色的專案（有 render.json roles）跑一次 survey → design，下列任一條不過就是失敗：

- survey.md 沒有 `users:` 行；或地圖少於 2 個角色；或角色名和該專案 render.json `roles[].name` 不符；或 users.md 沒有畫面骨架段；或 survey gate 選項一沒列出地圖。
- design.md 沒有每角色一列的流程、步數與入口畫面最大區塊。
- 每個角色的入口畫面 mockup 裡，面積最大的頂層 `data-block`（以 `getBoundingClientRect` 面積計）不是 users.md 該角色「要解決的問題」指到的區塊；或該區塊裡沒有 `data-action` 控制項；或該控制項的 `rect.top` 超出首屏高度。
- mockup 任一畫面頂層 `data-block` 超過 7 個；或沒有至少兩個角色的入口畫面最大區塊不同。
- 對 mockup 的 `?state=extreme` 跑 `render.js`，單頁寫出的 `<stem>.layout.json`（`render.layout.json`）有任何 `overflow` 或 `overlap`。
- render-reviewer 矩陣少任何一個角色的欄，或出現 `contradicted`。

真的一擊到位留給 verify：用 `render.js --act` 對入口畫面做一步 click，再截圖確認目標區塊出現在 DOM。

和以前的差別：那個專案上一次 mockup 的入口畫面，最大區塊是通用清單或導覽，和角色要解決的問題沒有對應；新的每個角色都對得上。

## 沒驗的

- 那個專案有沒有 seed 或 fixture 能塞最長值，還沒看；沒有的話，極端值只在 mockup 驗得到。
- 網路上 SaaS 產品（Linear、Stripe、Polaris、Atlassian）的實站與現成 overflow 偵測做法沒有開過；§7 的三層判法是判官依知識提出的。
