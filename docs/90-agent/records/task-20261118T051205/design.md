# design — TODO 全表盤點：station 重排 + Pane foot

scale: restructure screens（合併頁、改導覽；殼 `Shell` 保留，只換 LOGO 與 nav 項）

## 0. 打開 station 的人要知道什麼（gate 上定）

用 fankeel 做自動化開發的 PM／系統開發者：同時跑好幾個任務，人不在電腦前，任務之間抽空看 30 秒。首頁依急迫程度回答三題：

1. 有沒有事卡在我身上？哪些關卡等我、等多久；哪些 session 停了或互搶檔案。（不處理，自動化就停）
2. 額度今天夠不夠？各帳號 5h／7d 剩多少、照現在速度幾點用完。（用完全部停）
3. 任務進度怎樣？每個任務走到第幾站、本站耗時比該站中位多還少、今天落地幾件、每件多少錢。

首頁 KPI 四磚：等你（最久等多久）· 5h 剩 %（約幾點用完）· 7d 剩 %（約哪天用完）· 今日落地（件數 · 每件 $）。下方：卡在你身上（關卡＋停了＋衝突）· 額度 5h（走勢＋預估線、各帳號）· 任務進度（每任務一列：route 圓點、本站、本站耗時/中位、花費；超過中位標 ⚠）。

gate 上定：任務進度是首頁主體，例外於「最多 5 列」，全列、卡片內捲；卡在你身上排序為關卡 → 衝突 → 停了，同類按等待時間。手機首屏至少露出最逾時的一個任務（含 ⚠）。

已有資料：各帳號 5h／7d 額度（Spend.tsx spend-quota）、各站中位（Project.tsx project-rail）、落地數與每筆落地（Projects.tsx）。7d 用完預估已有（`lib/quota.js:248` `forecast`，24h 速度，Spend.tsx `line7`）。assumed：5h「約幾點用完」的預估（目前沒有人在算），KPI 走勢線的歷史計數。

其餘各頁要回答的問題：

| 頁 | 來這頁要知道什麼 |
|---|---|
| 關卡 | 它在問什麼、它做了什麼、我選哪個 |
| session | 這個任務做到哪、為什麼停、花多少、要不要停它 |
| Sessions | 最近做了哪些、哪些停了沒收、哪種做法比較貴 |
| 專案 | 哪個專案最急（關卡、Blocked、到期 TODO）、各專案落地速度與每件花費 |
| 花費 | 錢花在哪（種類、agent 類型、最貴任務）、各帳號額度與用完預估 |
| 文件（含週報分頁） | 找到並讀一份文件、哪些頁過期；這週做了什麼、哪些問題要我回 |
| 設定 | 手機配對、語言、專案設定建議 |
| Pane | 這個 session 現在要不要我、遠端連了沒 |

## Use

- When 某個 session 停在關卡，guest wants to 一眼看到它在問什麼並回答，so that 那個 session 不再空等。
- When 想知道現在誰在跑、誰停了，guest wants to 在同一頁看完等你／在跑／停了，so that 不必在首頁、即時、清單三頁之間跳。
- When 一個 session 花太多或跑太久，guest wants to 打開它看各站、花費、對話，so that 決定要不要停它。
- When 停了沒收的 session 堆起來，guest wants to 一次清掉，so that 清單只剩活的。
- When 想比較兩三個任務的花費和節奏，guest wants to 勾選後並排，so that 看出哪種做法比較貴。
- When 想知道哪個專案卡住，guest wants to 看各專案的關卡、Blocked、到期 TODO，so that 先處理最急的。
- When 月底看錢，guest wants to 看花在哪、各帳號額度剩多少，so that 決定換帳號或收手。
- When 找一份文件或看哪頁過期，guest wants to 搜尋並直接讀，so that 不用開編輯器。
- When 每週寫週報，guest wants to 在 station 裡讀、回覆問題，風格與其他頁一致，so that 週報看起來是同一個產品。
- When 要配對手機或換語言，guest wants to 到設定頁一步做完。
- When 在 Claude Code 裡看 Pane，guest wants to 在 overview 最上面看到遠端狀態並一點就開，so that 不用到 foot 找、foot 也不再疊字。

roles: guest（docs/02-architecture/users.md，roles ↔ render.json: match）

## Flows

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 回答等你的關卡 | 現在 → 卡片「回答」→ 選項 → 送出 (3) | 現在 | 現在 (merged: home + live)；關卡 | 要你做的事（等你卡片） | 卡片離開「等你」，toast 出現復原；`data-action="answer"` |
| F2 | guest | 看一個 session 做到哪、花多少 | 現在 → 列 → session (2) | 現在 | session | session 頭（任務、站、花費） | session 頁頭顯示該任務、route 與花費 |
| F3 | guest | 清掉停了沒收的 session | Sessions → 停了沒收 → 清掉這 N 個 (2) | Sessions | Sessions (merged: sessions + list) | session 表 | 停了沒收群組消失、toast 可復原；`data-action="clear-stale"` |
| F4 | guest | 比較兩三個 session | Sessions → 勾 2–3 → 比較 (3) | Sessions | Sessions | 比較區 | 並排出現 2–3 欄；`data-action="compare"` |
| F5 | guest | 找最急的專案 | 專案 → 列 → 專案細節 (2) | 專案 | 專案 (merged: projects 表 + project 細節成主從兩欄) | 專案表 | 右欄顯示該專案 TODO 與關卡 |
| F6 | guest | 看錢與額度 | 花費 (1) | 花費 | 花費 | 每日花費圖 | 頁頂 KPI 與額度表顯示 |
| F7 | guest | 找並讀一份文件 | 文件 → 搜尋 → 點結果 (3) | 文件 | 文件 | 閱讀欄 | 右欄顯示該文件 |
| F8 | guest | 讀週報並回覆 | 文件 → 週報分頁 → 最新一期 → 回覆一題 (4) | 文件 | 週報（報告改讀 station token） | 報告本體 | 回覆送出；報告配色與殼一致 |
| F9 | guest | 配對手機 | 設定 → 配對 (2) | 設定 | 設定 | 手機配對 | QR 出現 |
| F10 | guest | 看遠端並打開 | Pane overview → 遠端 chip (1) | Pane | Pane（foot 剩一列；遠端移到 overview 頂） | overview | 遠端 chip 在 overview 第一列；`data-action="remote"` |

removed screens: home 與 live 併成「現在」；sessions 與 list 併成「Sessions」；projects 與 project 併成主從的「專案」。舊網址轉到新頁。

## 1. 每一頁的共同規則

- 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。
- 一頁一個最大區塊；其餘收成次要欄或摺疊。
- 同一份資料只在一頁畫完整版，其他頁只放計數與連結（目前 session 列在 home、live、sessions、list 四頁都畫）。
- 一套元件：卡片、表格、篩選 chip、KPI 列共用同一組 class，與 shadcn token（`station-ui/src/index.css:53`）一致。
- Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard）：每頁上方一列等寬 KPI 磚（數字＋走勢線），下方等大工具卡格；每張卡同一個框、同一條標題列（標題・計數・看全部›），最多 5 列內容，超過的進「看全部」。卡片之間不混用不同樣式；顏色只用來標狀態。
- 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊，次要區塊摺成一列計數；資料多時只在區塊內部捲，區塊底放「看全部」。手機用分頁切換區塊，不把所有區塊疊成一長條。

## 2. 殼與導覽

- LOGO 換回舊版六段蜂巢環 SVG ＋「測站」（舊版 `assets/station/index.html:23`，a76361f4f 之前），取代 `Shell.tsx:130` 的 `Hexagon`。
- 側欄五項：現在 · Sessions · 專案 · 花費 · 文件；週報是文件裡的一個分頁（gate 上決定，operate 規則最多 5 項）；設定留在頂列。

## 3. 週報

- 報告 HTML 的核心 token 改從 React station 的 token 取（現在 `lib/weekly-render.js:140` `tokens()` 抄的是已退役的 `assets/station/station.css:7`）。
- `assets/weekly/report.css` 只留報告專屬的 `--aud-*` 與版面。

## 4. Pane

- `footSvg`（`hooks/pane-svg.ts:762`）第一列拿掉：模型、思考與版本號不畫（Desktop 已顯示模型與 effort）；foot 只剩監控站按鈕與 EN。
- 遠端 chip 移到 overview 第一列，可點：`press: 'remote'`，未連上時 `$.command.run` 開 Remote Control。
- 圓盤 `DN_CSS` 只在第一次畫時帶（`hooks/pane.ts` state 記住已播過的圓盤）。

## 5. mockup agent 自己派審查

- `agents/fankeel-mockup.md` 的 tools 加 `Agent`；畫完、lint 乾淨後，它在同一回應派 `fankeel-render-reviewer` 與每個模組一個 `fankeel-reviewer`，自己修 `polish` 一次，再回報。截圖與審查的過程不留在 mockup agent 的 context（使用者要求）。
- 主對話只收結論：url、data-block、各審查的沒過項；`rework` 照舊問使用者。
- design skill 第 3 步與 `lib/stages.js` 的 design 規則改成這個分工；render 審查回傳寫成 mockup-review.md 由派它的那一方存檔（render reviewer 沒有 Write）。

## 6. 使用情境先行，寫成擋得住的規則（使用者 gate 上併入）

- 起因：這輪 design 跳過 skill 第 1 步「先問誰、在什麼情境打開」，`## Use` 從現有頁倒推，畫了兩版版型才由使用者點出要以 PM 情境出發（11-13 Factory v2 判決 pick B 只落了區塊清單，情境沒有擋點）。
- design.md 在派 mockup 前必須有 `## Situation`：誰、在什麼情境、首頁與每頁要回答的問題（依急迫程度），末行 `confirmed: <使用者確認的那題答案>`。
- 派 `fankeel:fankeel-mockup` 時，design.md 沒有 `## Situation` 或沒有 `confirmed:` 就拒絕（hook 擋 Agent 呼叫，比照 `hooks/gate.js` 的 gate 檢查），訊息教先問情境。
- render 審查與模組審查逐題走：每題回 `answer Q<n>: <在哪個 data-block 第一眼看到>` 或 `missing Q<n>`；`missing` 等同 `stuck:`。
- 與 ## 5 同批改：`skills/fankeel-design/SKILL.md` 第 1、3 步、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`lib/stages.js` design 規則。

## Data per screen

| screen | field | typical | extreme | 0 / 1 / many |
|---|---|---|---|---|
| 現在 | 等你卡片 | 1–2 張 | 6 張、選項 4 個、問題 120 字 | 0：說「沒有在等你的」 |
| 現在 | 在跑 | 3 列 | 15 列、子 agent 8 層 | 0 / 1 / 15 |
| Sessions | 列 | 10/頁 | 任務名 80 字、$1,234.56 | 停了沒收 0 / 23 |
| 專案 | 專案 | 6 | 路徑 70 字、TODO 43 | 1 / 12 |
| 花費 | 帳號 | 2 | 4、額度 100%+ | 1 / 4 |
| 週報 | 期數 | 8 | 40 | 0 |
| Pane | 遠端 | 已連 | 讀不到（null） | — |

## Review fixes carried into build

- 要你做的事 one look on every page: the bordered banner with icon (as session/docs/settings draw it); sessions, spend, projects follow it. Filters and extra buttons sit beside it, not instead of it.
- Phone 文件: tabs above the KPI tiles, tiles in 2 columns, so search shows in the first view.
- `assets/station/station.css` is still read by `scripts/judge.js` (map line 48): §3 switches only the weekly report's tokens; judge.js keeps its link until its own page moves.

spec: .fankeel/build/2026-11-18-station-rework/mockup.html (+ mockup-session, -sessions, -projects, -spend, -docs, -settings, -pane .html)

```json gate
{
  "plain": {
    "done": "我照 PM 的三個問題畫好「現在」，再派 7 個 agent 畫完 session、Sessions、專案、花費、文件、設定、Pane 共 8 張頁，並請審查員逐頁對問題審過一次。",
    "result": "8 張頁都在第一眼答得出該頁的問題，桌機 1440×900 都不用捲，外框、導覽和卡片一致；只有「要你做的事」那一列有三種長相，手機文件頁的搜尋被擠到底。",
    "decide": "你要決定這 8 張 mockup 能不能照著做，然後進 plan，和 11 條 TODO、Pane、搜尋範圍判決、mockup agent 自審、情境先行一起拆。",
    "risk": "5h 用完預估、各種走勢線、session 停止的接口目前沒有程式在算或提供，要在 build 新做；送出後的狀態（週報回覆、QR、比較）只看了靜態畫面，沒有實際點過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這 8 張 mockup 做嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准 8 張 mockup（mockup.html 與 7 張分頁）和 design.md；兩個審查小修在 build 做；搜尋範圍照 judgements/2026-11-18-search-scope.md 的 pick。" },
        { "label": "Stay in Design", "description": "某幾張還要改：在頁面上點選某一塊送出修改，或直接說哪裡不對，改完再問一次。" },
        { "label": "暫停", "description": "mockup 和 design.md 先存著，什麼都不做；next 設為「design 關卡：8 張 mockup 待核准」。" }
      ]
    }
  ]
}
```
