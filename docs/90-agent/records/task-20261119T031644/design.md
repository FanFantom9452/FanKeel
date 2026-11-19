# design — TODO 全表盤點 + station 版面重新設計（從手機 /m 開始）

## Use

- When 人不在電腦前、拿起手機, the user wants to 一眼看出有沒有 session 在等自己, so that 不會讓 session 停在 gate 上空等。
- When 有 gate 在等, the user wants to 在手機上看懂問題、選一個、送出, so that session 從下一站接著跑。
- When 沒有東西在等, the user wants to 掃一眼每個 session 跑到哪、額度剩多少, so that 知道要不要回電腦。
- When 某個 session 要人推一把, the user wants to 對它說一句話、接上遠端或停下它, so that 不用回到電腦前。

## Situation

誰：這台電腦唯一的使用者（users.md 的 guest），人不在桌前，透過 Tailscale 打開手機 /m。
什麼情況：通勤、開會中、躺著，單手、一次看幾秒鐘就放下。
使用者原話（survey gate）：「APP 設計應該都是收闔 滑動操作等等 還有 單個畫面要顯示甚麼 不要單個畫面 顯示太多」；慢、找不到、點不到、看不懂四種都中。

每個畫面要回答的問題，最急的先：

Q1. 現在有沒有 session 在等我？有幾個？（打開不用捲就看得到）
Q2. 等我的那個在問什麼？我能不能直接在這裡選好、送出，並看到它送到了？
Q3. 每個 session 現在在做什麼、跑到哪一站、有沒有卡住？
Q4. 額度還剩多少，夠不夠撐到這些 session 跑完？
Q5. 要對某個 session 說一句話、接上遠端或停下它，從哪裡進去？
Q6. 今天做完了哪些？

版面原則（從原話來）：一個畫面只回答一到兩題；細節收在可展開的列或從下往上滑出的面板裡；分頁之間可以左右滑。

confirmed: 照這樣畫 — Q1 有沒有人等我 → Q2 直接回答 gate → Q3 各 session 跑到哪 → Q4 額度 → Q5 說話、接遠端、停止 → Q6 今天做完的；一個畫面只答一到兩題，細節收進展開列或底部滑出面板。

版面原則（使用者 tune r-0086 原話）：「怎麼都是 文字按鈕 APP 設計通常是 減少單個畫面或是卡片 盡可能減少顯示文字 盡可能使用 SVG 或是 圖片 加速理解這樣」— 按鈕用圖示（lucide，station-ui 已有）加 aria-label，不放文字；狀態用圖示與顏色點表示，少用字；每張卡只留一行主文字。

/m 結構修正（使用者 tune r-0088 原話，四則）：「1. 另外一個地方顯示」（額度條）「2. 點下去就會跳轉到這個 SESSION 的聊天室 因為有時候需要看上面有甚麼內容」（gate 卡）「3. 應該說 要舊式 全部點進去看 這樣設計」（session 列）「4. 我們不是有 語音辨識功能 這些也加入嗎?」（gate 自己寫的答案）
- 額度：從「現在」頁頂移到頂列的小量表圖示，點開底部面板看 5 小時與週（位置是 session 的判斷，使用者沒指定）。
- gate 卡：點下去進那個 session 的頁面，聊天內容在上，gate 釘在底部，可以邊看邊答。
- session 列：不再原地展開、不再有 ⋮ 動作面板；點一列就進 session 頁（drill-in）。session 頁：頂部返回、任務、route 點點；中間聊天內容；底部一排圖示：說一句話（含語音）、遠端、停止、看改的檔。
- gate 自己寫的答案與說一句話都用 MobileMedia.tsx 已有的語音輸入（Mic、SpeechRecognition，只填字不自動送）。

桌面修正（使用者 tune r-0089 原話，三則，等判官的資訊架構定了一起畫）：「1. HEADER 列 設計 也要設計看看」（d-topbar）「2. 多帳號的時候要怎麼設計?」（d-now-quota）「3. 自由輸入欄位 語音輸入呢」（d-gate 自己寫的答案）
- 頂列要重新設計，不只照抄現有的 Shell。
- 額度要能顯示多個帳號：每個帳號各自的 5 小時與週，並標出哪個 session 用哪個帳號。
- 桌面 gate 自己寫的答案也加語音輸入（同 MobileMedia.tsx 的 SpeechRecognition）。

## Flows

scale: restructure screens — 四個分頁合成「現在」「完成」兩個，可左右滑；原「等你」併進現在頁頂端，原「遠端」併進每個 session 的動作面板；原「卡你／額度／進度」三張分段卡拿掉。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 回答一個 gate | 打開 /m → 點 gate 卡 → 選一個 → 送出 | 現在 | 現在（merged：等你）、gate 面板（底部滑出，existing sheet） | m-gates | 卡片變成「已送出」，`data-action="send"` |
| F2 | guest | 看某個 session 跑到哪 | 現在 → 點 session 列展開 | 現在 | 現在（merged：進度、卡你） | m-sessions | 展開後看得到站別、最近一句、卡住原因，`data-action="expand"` |
| F3 | guest | 看額度 | 現在頁頂的額度條 → 點開 | 現在 | 現在（merged：額度） | m-quota | 看得到剩餘百分比與重置時間，`data-action="quota"` |
| F4 | guest | 對 session 說一句話、接遠端或停下 | session 列 → 動作鈕 → 底部面板選一項 | 現在 | 動作面板（new；merged：遠端分頁、composer、停止） | m-actions | 送出後列上出現「已送」，`data-action="act"` |
| F5 | guest | 看今天做完的 | 左右滑或點「完成」 | 完成 | 完成（kept） | m-done | 列出今天 land 的任務，`data-action="tab-done"` |

### 現在

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| gate 卡：任務名 + 問題 | 「TODO 全表盤點」/「Survey -> Design，照這份盤點進 design？」 | 60 字任務名 + 140 字問題、4 題 | 0：一行「沒有人在等你」；1；4 |
| session 列：任務、站、狀態 | 「station 重新設計 · design · 在跑」 | 60 字任務名、stage 6/7、CLASH | 0：「沒有 session 開著」；1；12 |
| 額度條 | 5 小時 42%、週 18% | 99%、重置 4h59m | 讀不到：「額度讀不到」 |

### 完成

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| 完成列：任務、時間、花費 | 「0.244.0 Pane」 14:02 $3.1 | 60 字任務名、$128.40 | 0：「今天還沒有做完的」；1；20 |

## Situation — 桌面 station 與檔案檢視

read at design: station-ui/src/lib/route.ts
read at design: scripts/station.js
read at design: lib/remote.js
added at gate: station-ui/src/components/Shell.tsx

誰：同一位使用者，坐在電腦前；目標是 station 能滿足大部分需求，看檔案時不必再開 IDE（使用者原話：「希望 STATION 可以滿足大部分需求 甚至是 取代 IDE 可以查看檔案」）。
什麼情況：好幾個 session 同時在跑，開在第二個螢幕或瀏覽器分頁，時不時回來看，有時要打開某個 session 改過的檔、看 diff、順手改一行。
範圍（使用者 11-19 決定）：同一任務分三片 — /m（已畫）→ 桌面外框與導覽 → 檔案檢視；桌面可以看也可以改，寫檔只開給本機（remote.policy 的 LOCAL）；手機只能看，看不了的就下載。

每個畫面要回答的問題，最急的先：

D1. 現在哪個 session 在等我、在問什麼？（任何一頁都看得到）
D2. 這個 session 改了哪些檔、改成怎樣？（claims → 檔案 → diff，一路點過去）
D3. 我要找的那個檔在哪？打開來看內容。（檔案樹、搜尋）
D4. 順手改一行、存檔，存的檔沒有撞到別的 session 宣告過的檔？
D5. 各 session 跑到哪、花了多少、額度還剩多少？
D6. 手機上：這個檔長什麼樣子？看不了就下載。

## Screens — 每個功能看到什麼（桌面與手機檔案）

使用者原話：「照上面 還要加上 每個功能 我要看到甚麼 這樣的設計」。每一列寫一個畫面：要回答哪幾題、由上到下看到什麼、能做什麼、刻意不放什麼。

| 畫面 | 回答 | 看到什麼（由上到下） | 能做什麼 | 不放這裡 |
|---|---|---|---|---|
| 外框（每一頁） | D1 | 左側導覽：現在、Sessions、檔案（新）、專案、花費、文件；頂列：「N 個在等你」chip、⌘K 搜尋、設定 | 點 chip 直接打開最早那個 gate；⌘K 找 session、檔案、文件 | 各頁自己的篩選 |
| 現在 | D1、D5 | ① 等你的 gate 卡：任務、站別、問題、選項直接列出 ② 在跑的 session：任務、route 點點（第幾站）、最近一句、花費 ③ 額度條：5 小時、週，重置時間 | 在卡上直接選選項、送出；點 session 進詳細頁 | 花費圖、歷史、TODO |
| Session 詳細 | D2、D5 | 頂部：任務、route 點點、模型、花費、狀態；分頁：經過、**改的檔（新）**、對話、花費、派工、任務卡。改的檔：每個檔的路徑、+/− 行數、最後改的時間 | 點一個檔 → 右邊直接出 diff；從 diff 跳到檔案頁看全文 | 別的 session 的檔 |
| 檔案（新） | D3、D4 | 左：專案切換、檔案樹（git 狀態 M/A/?、被哪個 session 宣告的小標）、搜尋框（檔名與內容）；右：路徑、git 狀態、宣告者；內容（行號、語法上色）；切換「內容 / diff（對 HEAD）」 | 打開、搜尋、看 diff；「編輯」→ 改 → Ctrl+S 存檔；檔案被別的在跑 session 宣告時，存檔前先警告並寫出是哪個任務 | 終端機、git 提交、開新 session |
| Gate 頁 | D1 | 照現狀：報告、問題、選項 | 照現狀 | — |
| Sessions、專案、花費、文件、設定 | D5 | 照現狀，只換到新外框裡；設定頁補上 `design.phone` | 照現狀 | — |
| 手機：檔案（新，唯讀） | D6 | 從 /m 的 session 動作面板進「改的檔」→ 檔名清單 → 點開看內容（自動換行、行號可關）；看不了的檔（太大、二進位）只顯示大小與「下載」 | 看、下載；不能編輯 | 檔案樹、搜尋、存檔 |

存檔的規則：寫檔的入口放進 remote.policy 的 LOCAL 集合，配對過的手機一律 403；讀檔與下載只允許 git 追蹤的檔、不能有 `..`、要有大小上限，比照 `/station/doc` 的 readDoc（scripts/docs-health.js:80）。

confirmed: 照這樣畫 — D1 誰在等我 → D2 session 改了哪些檔與 diff → D3 檔案樹與搜尋 → D4 改一行存檔、不撞別人宣告的檔 → D5 進度與花費 → D6 手機看或下載；每個畫面看到什麼照 ## Screens 的表（使用者 11-19 確認）。

### 桌面流程

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F6 | guest | 看某個 session 改了什麼 | 現在 → 點 session → 改的檔 → 點一個檔 | 現在 | Session 詳細（改的檔分頁 new） | d-changes | 右邊出現那個檔的 diff，`data-action="open-diff"` |
| F7 | guest | 找一個檔打開看 | 導覽「檔案」→ 搜尋或展開樹 → 點檔 | 檔案 | 檔案（new） | d-viewer | 內容有行號與上色，`data-action="open-file"` |
| F8 | guest | 改一行存檔 | 檔案頁 → 編輯 → 改 → Ctrl+S | 檔案 | 檔案（new） | d-viewer | 顯示「已存 HH:MM」；被宣告的檔先出警告，`data-action="save"` |
| F9 | guest | 從任何頁回答 gate | 頂列「N 個在等你」→ 選 → 送出 | 任何頁 | 外框（refine） | d-topbar | 卡片變「已送出」，`data-action="open-gate"` |

## 效能 — 不能比 Zed 卡

使用者原話：「這樣會不會很負擔 … VSCODE 是 ELECTRON 框架 然後我現在用 ZED 我們這個不能太卡」。

- station 不加 Electron：它是使用者原本瀏覽器裡的一個分頁，後端是已經在跑的 node station.js；不多一個執行檔、不多一份 Chromium。
- 編輯器只在打開「檔案」頁時才載入（Vite 動態 import 拆成獨立 chunk）；其他頁的 bundle 不變大。編輯器用 CodeMirror 6，不用 Monaco（VS Code 的編輯器）；station-ui 目前沒有任何編輯器套件。
- 檔案樹、內容、diff 只畫看得到的那幾行（虛擬捲動）；5000 行的檔不一次放進 DOM。
- 檔案內容按需要才抓，一個檔一次請求；不放進每 3 秒重抓的 station-data。
- 預算（verify 量，至少五次取中位數）：其他頁的 app.js 不比現在的 801,766 bytes 大超過 5%；打開 5000 行的檔到看到內容 < 300 ms；在 5000 行的檔裡捲動不掉幀（長任務 < 50 ms）。

## Approach

照核准的方向重排 station：V4 外框（頂列 現在／工作／檔案／回顧），現在＝等你與在跑一屏、工作＝任務卡加分頁與改的檔抽屜、檔案＝桌面可看可改的新子系統、回顧＝總覽／儀表板／探索／花費四子分頁，先補 registry 的派工花費資料，手機 /m 改 drill-in，並把 Ready 與遠端 chip 一起修。

| file | change | dispatch |
|---|---|---|
| station-ui/src/components/Shell.tsx、lib/route.ts | V4 頂列四分頁、鈴鐺、偏好齒輪；舊 8 個 PageKey 轉到新四頁 | implementer, sonnet |
| station-ui/src/components/Now.tsx | gate 卡、撞檔、停了沒收、在跑列＋花費占比條、額度環、今日落地 | implementer, sonnet |
| station-ui/src/components/Work.tsx（新）、Session.tsx、SessionTabs.tsx、GatePage.tsx、Board.tsx | Sessions／TODO 左欄、任務卡、分頁（diff、Gate、派工、經過、對話）、改的檔抽屜、面板選單與分隔線 | implementer, sonnet |
| station-ui/src/components/Files.tsx（新）；scripts/station.js、lib/remote.js、lib/files.js（新） | 四種樹檢視、內容／diff、編輯存檔、宣告警告；讀檔路由限 git 追蹤、無 `..`、有上限，寫檔路由進 LOCAL；CodeMirror 6 動態載入 | implementer, sonnet |
| station-ui/src/components/Review.tsx（新）、Spend.tsx、lib/station.js | 回顧四子分頁共用期間／版本段；以任務為單位、同指標一種算法、版本日取 commit | implementer, sonnet |
| lib/usage.js、lib/registry.js、docs/90-agent/reference/registry.md | registry `spend` 補 agent 類型與每次派工花費 | implementer, sonnet |
| lib/profile.js | `ui.side`、`ui.preview`、`ui.files.mode` 機器層鍵（面板位置自動記住） | implementer, sonnet |
| station-ui/src/components/Mobile.tsx、Mobile.css | 現在／完成兩分頁、gate 卡進聊天、session 頁、改過的檔唯讀看檔、麥克風、列距 16px、`.m-away-sum` 換行 | implementer, sonnet |
| lib/handoff.js、lib/render.js、skills/fankeel-build/SKILL.md；hooks/pane.ts；station-ui/src/lib/profile-setup.ts；docs/02-architecture/users.md | group 報告檔名帶計畫名；遠端 chip 被拒顯示原因；`design.phone`；`nature: tool, app` 與 `## Screens` | implementer, sonnet |
| assets/station-v2/ | 重建 bundle、重拍各頁 | implementer, sonnet |

proves it done: 先寫會紅的測試 — 配對手機 POST 寫檔路由得 403、`../` 與未追蹤檔讀不到；registry `spend` 有 agent 類型與派工花費，刪掉 transcript 後回顧仍算得出；同一任務兩個 session 在回顧只算一筆；舊 hash（#/sessions、#/spend…）落到新四頁；/m 只有兩分頁且第一張 gate 卡在第一屏；兩個 plan 的 group 報告路徑不同；pressRemote 被拒時 chip 顯示原因。render reviewer 走每個 mockup 都 `walk ok`；效能三個預算各量五次取中位數。
against the map: .fankeel/map.md 的 station-ui/ 一列（React + Vite，build 提交在 assets/station-v2/）— 沒有衝突；檔案檢視與回顧是新頁，map 上沒有對應頁。
unverified: CodeMirror 6 加回顧圖表後的 bundle 大小與 5000 行打開時間，要到 build 才量得到。
spec: docs/90-agent/plans/2026-11-19-station-redesign-design.md

mockups：
- 現在／工作：http://127.0.0.1:7833/.fankeel/build/2026-11-19-station-concepts/synthesis.html — quality: polish — .fankeel/build/2026-11-19-station-concepts/mockup-review-v4.md
- 檔案：http://127.0.0.1:7833/.fankeel/build/2026-11-19-station-desktop/mockup.html — quality: polish — .fankeel/build/2026-11-19-station-desktop/mockup-review.md
- 工作 › 改的檔：http://127.0.0.1:7833/.fankeel/build/2026-11-19-station-desktop/mockup-F6.html — quality: polish — .fankeel/build/2026-11-19-station-desktop/mockup-review-F6.md
- 回顧：http://127.0.0.1:7833/.fankeel/build/2026-11-19-station-concepts/review-final.html — quality: polish — .fankeel/build/2026-11-19-station-concepts/mockup-review-final.md
- 手機 /m：http://127.0.0.1:7833/.fankeel/build/2026-11-19-m-redesign/mockup.html — quality: polish — .fankeel/build/task-20261119T031644/mockup-review.md
- 手機看檔：http://127.0.0.1:7833/.fankeel/build/2026-11-19-m-redesign/mockup-D6.html — quality: polish — .fankeel/build/2026-11-19-m-redesign/mockup-review.md

仍未過的檢查（取捨，各附 data-block）：
- 圖示沒有字 — now-runs、drawer-files、d-mode、board-toolbar：使用者要求圖示優先。
- 間距 12px、圓角 10/6 不在 operate 尺度上 — now-gates、pn-*、q-builder：沿用 station 現有值。
- 同一指標兩種算法（$26.1 中位數／$27.4 平均）— r3-metrics、pn-cost-task：build 統一一種。
- 回顧專案名沒有截斷 — v4-topbar（review-final）：build 共用同一頂列元件。
- 對比沒用工具量 — 全部：探針讀不到 oklch。

```json gate
{
  "plain": {
    "done": "比了四張概念稿、四種側邊欄、三種回顧，照你選的畫成六張 mockup，spec 已重寫。",
    "result": "外框是 V4 頂列四分頁；回顧合成四個子分頁；遺漏的 19 項功能都排了位置；六張審查都是 polish。",
    "decide": "這六張 mockup 和 spec 可不可以照著做；可以就進 plan 拆任務。",
    "risk": "派工花費今天只在 transcript 裡，要先補進 registry；bundle 大小和開檔速度還沒量；範圍很大。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : station 重新設計，照這六張 mockup 做？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准六張 mockup 與 spec：V4 四分頁、回顧四子分頁、檔案（桌面可改）、/m；判決 station-desktop-ia 與 profile-prefs" },
        { "label": "Stay in Design", "description": "還有地方要改：在任一張 mockup 上點區塊留言，或直接說哪張哪裡不對" },
        { "label": "暫停", "description": "next 記「六張 mockup 待核准，網址在 design.md 的 mockups 段」" }
      ]
    }
  ],
  "next": "回來時從 design gate 接著答；核准就進 plan。"
}
```

## 方向定案（2026-11-19，概念稿比較後）

- 四張概念稿（concepts/concept-A..D.html）比較後，使用者原話：「A 部分 很適合當作首頁 快速理解當前情況 然後 B 和 D 都要 可是 左側 CHAT 部分 可能不是這麼重要 … 右側可以快速看到 改了那些東西 還可以看詳細的 這個就很重要 還有之前設計的任務卡 或是 此任務花費占比 或是總攬占比」。
- 外框：sidebar.html 的 V4 — 現在／工作／回顧是頂列分頁，偏好是頂列齒輪；工作頁左側只剩 Sessions 停靠欄。
- 現在：concept A＋今日花費占比條＋撞檔、停了沒收、今日落地（synthesis.html ①⑥）。
- 工作：B 的工作台骨架；中央任務卡＋分頁（diff、Gate 完整頁與白板、派工、經過、對話）；右側 D 的改的檔抽屜；左欄 Sessions／TODO 切換；面板選單換邊、位置自動記住（判決 docs/90-agent/judgements/2026-11-19-station-profile-prefs.md，兩題照 pick）（synthesis.html ②–⑬）。
- 回顧：使用者選 R1＋R2＋R3＋花費組成，合成一頁四個子分頁：總覽（R3）／儀表板（R1）／探索（R2）／花費（spend.html）（review-final.html）。原話：「這個數據 對我來說非常重要 因為之後我們才可以做 跨版本 跨任務 比較 到底好不好」「我原本想要設計成專業的平台的感覺」。
- 偏好設定頁：延後（使用者：「偏好習慣是後面」）；這輪設定頁照舊搬進外框。
- 遺漏盤點：missing-features.md（19 項）；專案、文件、週報、設定這輪照舊頁搬進外框。

## 資料缺口（回顧要靠它們）

- 依 agent 類型、每次派工的花費只在 transcript 裡（lib/usage.js:510、:539；lib/detail.js:907、:920），registry `spend` 只存到模型。transcript 不在就算不出：前 30 天 $5,226 只有 $1,782 拆得出類型；290/435 session 有派工明細。→ build：把 agent 類型與派工花費寫進 registry `spend`。
- 回顧目前一個 session 算一筆完成；同一任務多個 session 會重複。→ build：以任務為單位彙總。
- 版本標記用「第一個跑該版本的 session 日」，沒有發版日。→ 從 `chore: 0.x.0 -` commit 取日期。
- 未收集：verify 失敗、審查退回重做、每任務改了幾行。鄰居 session「補派工量測」在補任務類別、gate 退回理由、改檔數與 plan task 數 — plan 時對齊，不重做。
- 手機沒有推播（只有輪詢）。不在這輪範圍，記為後續。
