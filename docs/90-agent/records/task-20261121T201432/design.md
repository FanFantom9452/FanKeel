# design — 重新設計 station 手機版 /m

frontend: yes — 整個任務就是手機畫面（/m），所以 mockup 直接畫手機寬 412。

## Situation

誰：使用者本人（users.md 的 guest），人不在電腦前，用 Samsung 手機經 Tailscale 開 /m，常常是單手、零碎時間。
什麼時候開：某個 session 停在 gate 或 AskUserQuestion 等他；或想看某個 session 做到哪、順手交代一句。
拿來比的對象：Claude mobile。原本那些功能 /m 都要做得到，再加上 fankeel 的東西。

Q1. 現在哪個 session 在等我、它在問什麼？
Q2. 這個 session 剛剛說了什麼、做到第幾站？
Q3. 我怎麼直接回它一句話（不想先按「接上」）？
Q4. 這題 gate 或 AskUserQuestion，我怎麼直接選答案？
Q5. fankeel 多給我什麼：站點進度、這個任務的 TODO、可以叫哪個 skill（問判官、開新任務）？

confirmed: 對，就這五題 — Q1 第一個畫面，Q3、Q4 是 session 頁的主要操作，Q5 疊在對話上面。
mockup: sketches 4 detail · phone 412 — 使用者：「先看四個方向；多一個主要操作畫面」（手機畫面本身，題 2 不問）
direction: B 對話為主（未定稿） — 使用者：「B 對話為主」，接著說「但是還是不夠好用」（sketch-B.html）
direction: B 對話為主，改成手勢分層 — 使用者：「你可以再繪製看看 你太過想要馬上將所有內容放進來了 但是我們要盡量利用手勢滑動 等等不同功能 顯示某些區塊內容」；勾選的四個毛病：要點好幾下才到、回覆比 Claude mobile 弱、fankeel 只是顯示、對話太長難讀（sketch-B.html）

## Sketches

A 收件匣 — 繞著「等我的事」（狀態）組織；進出：一條等我的卡片串，點卡片就地展開作答或回覆；第一眼最大：最上面那張 gate 卡，選項直接在卡上
B 對話為主 — 繞著 session（物件）組織，像 Claude mobile；進出：session 列表點進全螢幕對話，返回回列表；第一眼最大：session 列表（每列一行最新訊息與站點）
C 指令台 — 繞著「我要下的指令」（動作）組織；進出：底部常駐指令列切換目標 session、帶 skill 快捷，不必進頁面；第一眼最大：所有 session 混排的動態時間線
D 維持現狀 — 現在／完成兩個分頁不動；session 頁補上對話、回覆框與作答


## Use

- When 有 session 停在 gate 或 AskUserQuestion，guest wants to 在首頁那一列直接選答案，so that 不用點進去就放行。
- When 想知道某個 session 做到哪，guest wants to 先看每站結論的摘要、需要才展開原始對話，so that 長對話不必從頭捲。
- When 要交代一句話，guest wants to 在 session 頁底部直接打字或語音送出（不先按接上），so that 跟 Claude mobile 一樣順。
- When 要叫 fankeel 做事，guest wants to 從回覆框往上滑出 skill 面板一鍵送出（下一站、問判官、看 diff、從 TODO 開任務），so that fankeel 不只是顯示。
- When 要看站點、改過的檔、TODO，guest wants to 在 session 頁左右滑換分頁，so that 畫面一次只放一種內容。

畫面原則（使用者原話的落地）：一個畫面只放一種內容，其餘藏在手勢後面——列表左滑露出動作、session 頁左右滑換分頁、回覆框上滑露出 skill 面板、gate 從底部升起的 sheet 下滑可收起。每個手勢都要有看得見的提示（把手、分頁點、半露的按鈕），也要有點按的替代路徑。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 回答 gate | 首頁 → 等你那列左滑 → 點選項（或點列 → session 頁 gate sheet 已升起 → 點選項） | 首頁 session 列表 | 首頁（改）、session 頁 gate sheet（新）；現在／完成分頁合成一頁列表 | session 列表 | 那一列變成「已回答 · Go to Build」，`data-action="answer"` |
| F2 | guest | 讀進度 | 首頁 → 點 session → 摘要卡 → 點卡展開原始對話 | 首頁 | session 頁「摘要」分頁（新） | 每站結論卡 | 展開的卡顯示該站原始訊息，`data-action="expand-turns"` |
| F3 | guest | 回一句 | session 頁 → 回覆框打字 → 送出 | session 頁 | session 頁回覆框（改，拿掉接上鈕） | 對話 | 訊息出現在對話底，標「已送達」，`data-action="say"` |
| F4 | guest | 叫 skill | session 頁 → 回覆框上滑 → skill 面板 → 點一顆 | session 頁 | skill 面板（新） | skill 面板 | 對話底出現「已送出 /fankeel-ask」，`data-action="run-skill"` |
| F5 | guest | 看關卡、Diff、派工、軌跡 | session 頁 → 左滑 → 關卡 → 左滑 → Diff → 左滑 → 派工 → 軌跡 | session 頁 | 站點、檔案、TODO 分頁（新，原 /m 檔案頁併入） | 該分頁內容 | 分頁點停在目標分頁，內容可讀，`data-action="swipe-pane"` |

首頁 session 列表

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 任務名 | 重新設計 station 手機版 | 把 station 的手機版從兩個分頁改成可以讀對話回覆作答並疊上站點 TODO skill（截斷一行） | 0：「沒有開著的 session」＋開新任務；1；12 |
| 最新一行 | 「Go to Design 已通過，正在畫草圖」 | 300 字的一句（截一行） | — |
| 站點 | design 2/7 | land 7/7 | 無 route（非 fankeel session） |
| 等你的題目 | 要進 build 嗎？3 個選項 | 4 個選項，每個 100 字描述 | 0 列在等 → 區塊收起 |

session 頁

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| 摘要卡 | 每站一張：結論一句＋時間 | 7 站全走完，結論各 200 字 | 0：剛開，只有任務句；1；7 |
| 原始對話 | 一站 20 則 | 一站 400 則、含 50 KB 工具輸出（摺起） | — |
| 改過的檔 | 3 個 | 120 個 | 0：「還沒改檔」 |
| TODO | 本任務 2 筆 | 30 筆 | 0：「這個任務沒有 TODO」 |
| skill | 下一站、問判官、看 diff、從 TODO 開任務、暫停 | 8 顆 | — |

## Mockup — first piece (shell + F1)

page: .fankeel/build/2026-11-22-mobile-station/mockup.html
quality: polish — .fankeel/build/task-20261121T201432/mockup-review.md
failing checks (after one fix pass, not re-reviewed):
- m-waiting: 作答按鈕在畫面上三分之一，不在拇指區（等你的列釘在最上）
- m-dock: 沒有底部目的地列（現在／完成合併後只剩一個目的地）
- m-topbar, m-session-head, m-panes-nav: 控制項 44px，operate.md 要 28–40、app.md 要 48dp
- m-list, m-session-head: 任務名截成一行
- m-waiting, m-open, m-summary, m-gate-sheet: 12px 間距、40px 縮排不在 operate.md 刻度上
- m-gate-sheet, m-skills: 圓角 10/6 沿用 station，不是外減內距
- m-skills: 5 顆 skill，超過 4 個選擇
- m-gate-sheet (extreme): 4 選項加自己打字回答共 5 個
- m-list, m-summary: 載入超過 10 秒沒有進度條
- m-topbar（更多）, m-reply（麥克風）: 只有圖示的按鈕
- m-reply: 輸入框標籤視覺上隱藏
- m-list, m-panes: RTL 不翻轉
- m-gate-sheet: 非 modal 的 role=dialog
not checked: 沒有 reviewer 實際拖過手勢或走鍵盤；淺色主題沒拍
- 語音輸入走 JUSSAY 語音轉文字自動轉；要不要另外安裝待定（TODO 待決定，使用者 11-23）

## Navigation (使用者 11-23：「NAV BAR 請參考 STATION 所有功能 然後 + 漢堡選單 看更多詳細畫面」)

- 底部 4 格照桌面 station 主導覽：現在 · 工作 · 檔案 · 回顧。現在＝等你、在跑、48 小時完成（摺起）；工作＝session 列表點進 session 頁。
- 左上 ☰ 開抽屜，放細項：回顧的子頁（總覽、儀表板、探索、花費、週報）、TODO 全表、開新任務、專案切換（fankeel／trovara）、設定（配對、語音 JUSSAY）、關於。
- session 頁左右滑的分頁照桌面 SessionTabs：對話 · 關卡 · Diff · 派工 · 軌跡；頂端分頁點與標籤可點。

## Shell, revised (使用者 11-23)

使用者原話：「漢堡選單應該永遠在左上角出現 因為他是大部分功能的入口 … 左側 PANEL 收合 中間主視窗 右側 PANEL 然後 左上 漢堡選單 右上 ICON(其他功能選單) 然後 漢堡選單切到哪個 中間就顯示哪一個的設計」
- 三欄：左 panel（☰，永遠在左上，收合）＝導覽；中間＝主視窗，左 panel 選哪個就顯示哪個；右 panel（右上 icon）＝目前畫面的其他功能。
- 底部分頁列拿掉（使用者：「好」）；session 頁的對話 · 關卡 · Diff · 派工 · 軌跡改進右 panel，中間只放對話（使用者：「可以」）。
- 規模（使用者 11-23：「今天有可能有很多專案哦 不會只有兩個 然後 多台機器呢」）：專案不只兩個，要能搜尋、釘選、最近活動在前；多台機器已有 lib/peers.js（配對別台 station，mobile.json 的 merge() 把別台的列標上 `machine`，關機的列標 `was`、gate 拿掉）。
read at design: lib/mobile.js
read at design: lib/peers.js
- 已查：別台機器由這台 station 轉送（/station/peer/<machine>/…，scripts/station.js:1265；允許清單 lib/peers.js:173 含 /answer、/phone/say、/phone/attach、/station/stop、檔案讀取；用本機存的 token，lib/peers.js:179）；手機 session 頁帶 ?m=<machine>（Mobile.tsx:68、MobileSession.tsx:179）。未查：gate 作答元件是否也帶 base。

## Shell, final (使用者 11-23 選「底部列＋收件匣」，依 research-nav.md)

read at design: .fankeel/build/task-20261121T201432/research-nav.md
- 取代上面「Shell, revised」三欄：底部 4 格 等你 · Sessions · TODO · 回顧；首頁＝等你收件匣，gate／提問在列表上就地答掉。
- ☰ 留在左上，只放次要：範圍（機器 × 專案）、檔案、設定（配對、機器、JUSSAY、深淺色）、關於。
- 多專案多機器＝範圍篩選：列表頂端的 機器·專案 chip（開 sheet：機器狀態、釘選、最近、搜尋），每列帶專案與機器標籤、在線燈。
- session 頁是推進去的一層：← 任務名 ••• ；頁內分頁 對話 · 進度 · Diff · 派工 · TODO；底部回覆框；••• 放交還電腦、停止、問判官等。
- 任何東西都不從邊緣滑出；返回一層一層關（sheet → session → 首頁），用 history entry。

## Approach

/m 換成「底部列＋等你收件匣＋推進去的 session 頁」新殼，gate／提問用原型那套長內容呈現，後端補三個缺口（不接上也能回、非 gate 提問也能答、mobile.json 帶提問內容），不再讀 station-data.js。

| file | change | dispatch |
|---|---|---|
| station-ui/src/components/Mobile.tsx | 改成殼：底部列 等你·Sessions·TODO·回顧、☰ 抽屜、範圍 chip、history 返回；拿掉 props.data | implementer, sonnet |
| station-ui/src/components/MobileInbox.tsx（新） | 等你收件匣，列上直接答與復原，關機機器列標 was | implementer, sonnet |
| station-ui/src/components/MobileAsk.tsx（新） | 作答面板：plain 四行、報告大綱收合、寬表轉兩行、多題切換一次送出、複選、其他 | implementer, sonnet |
| station-ui/src/components/MobileSession.tsx | 推進去的頁：分頁 對話·進度·Diff·派工·TODO、回覆框＋快捷 skill、••• | implementer, sonnet |
| station-ui/src/components/MobileFiles.tsx | 移到 ☰ 檔案與 Diff 分頁，內容不動 | implementer, sonnet |
| lib/phone.js | say() 沒接上時先接上再送 | implementer, sonnet |
| scripts/station.js（/answer，:1490） | 接受非 gate 的 AskUserQuestion 答案與自由填寫 | implementer, sonnet |
| lib/mobile.js | mobile.json 等你列帶 questions 與 report | implementer, sonnet |

proves it done: MobileAsk.test.tsx 四題一次 POST /answer（現在沒有這個元件，會失敗）；phone.js say() 未接上回 ok（現在回 409）；mobile.js 等你列帶 questions（現在沒有）。
against the map: station-ui/ 與 lib/phone.js（map 第 88、151 行），無衝突；避開盤點 session 動的 station.js:758、App.tsx useStation、poll.js。
unverified: 非 fankeel gate 的 AskUserQuestion 要怎麼讓 station 接住答案——現在只有 hooks/gate.js 持有的 gate 有 pending 檔，要 plan 先查 hook 能不能攔。
spec: docs/90-agent/plans/2026-11-23-mobile-station-design.md

```json gate
{
  "plain": {
    "done": "做了什麼：我把真實的 846 次提問放進原型，你點過說方向可以；我把做法寫成 8 個檔的表和一份 spec。",
    "result": "結果：前端換成底部列＋等你收件匣的新殼，後端補三個缺口，手機不再讀 11 MB 的 station-data.js。",
    "decide": "要你決定：要不要照這個做法進 plan。",
    "risk": "還沒驗過或有風險：不是 fankeel gate 的 AskUserQuestion，station 現在接不到答案，要 plan 先查 hook 能不能攔；從手機開新任務也還沒查。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 手機版 /m 重新設計，照這個做法進 plan 嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "照 8 個檔的表拆成 plan 任務；plan 先查非 gate 提問怎麼接住答案，再排前端與後端。"},
        {"label": "Stay in Design", "description": "沒有待決的設計問題；只有你想改檔案表、驗收條件或範圍時才選。"},
        {"label": "暫停 Design", "description": "停在 design。next 設成：/m 做法已寫在 design.md 與 spec，等你核可進 plan。"}
      ],
      "multiSelect": false
    }
  ]
}
```
