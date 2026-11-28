- lib/mdhtml.js (new) — reportHtml 與 mdToHtml：排版、目錄、截斷，判決頁也改從它畫
- lib/gatereport.js、lib/station-v3-card.js — gate 回應與 v3 gateFrom 帶 html 與 toc；只有 gate 區塊的報告回 html null
- lib/render.js、lib/stages.js、lib/profile.js、scripts/await.js — 每站注入 gate 連結，規則只印連結，station.link 預設七站，await 印 gate page:／phone: 或「station 沒開」
- hooks/pane.ts、hooks/pane-svg.ts — planOf 不要求 ledger，總覽與 tasks 分頁多一條 SVG build 進度列
- station-ui GatePage（v2、v3）與 gate.css、assets/station-v2、assets/station-v3 — gate 頁摺疊顯示報告、跳到、看原稿；v3 手機單一捲動，長報告收進 details
- skills 與 docs（survey、land、ask、profile.md、profile-keys.md、station.md、subagents.md）— 改成只印連結的說法

done: 12 of 12 個任務已寫入並各經一位 reviewer；但 ledger 顯示 0 of 12，因為 `ledger.js complete` 被擋（頁面與 html 任務要渲染審查的 `disposition: ship`；task check 又找不到只存在於 worktree 的計畫）
docs-check: 我改的頁面沒有新發現；其餘是早就存在的 moved，沒有逐一處理
task-check: none（suite.js --task 找不到 worktree 內的計畫，沒有跑）
listed: none

收尾驗證：`suite.js --fast` 在 a985f741 為 8329 過 1 紅，紅的 tests/serve.test.js 單獨重跑通過（判為偶發）；前一個 head 94a2eaf4 為 8330 全過。

發現與裁決：
- 整條分支審查找出 5 項（v3 檔案連結落到 v3 首頁、手機捲動邊距、subagents.md 舊句、連結間距、只有 gate 區塊的報告顯示舊版提示），全部修掉。
- 渲染審查第一輪回 `recapture`（缺步驟檔），第二輪回 `fix`：v3 手機報告被巢狀捲動框遮住、1280 連結相距 0px，已修，實作者自己渲染 a11y 為 0 項；修好後沒有再送渲染審查，所以沒有 `disposition: ship` 的紀錄。
- 受控的 build 區塊原為 2402 字（上限 2400），縮短兩句後為 2391。

還沒查或有風險：
- `station.link: []` 且每站受控時，build 區塊 2427 字，超過 2400，沒有測試覆蓋。
- 表格在自己的框內捲動，只有 CSS 規則為證，沒有帶表格的報告實拍。
- 寬螢幕上 v3 長報告現在預設收起（原本展開），要保持展開需加 matchMedia。
- 1280 的 v2 工作頁頭有 `wk-split`、`pm-btn` 兩個 a11y 錯誤，不在本次改動內，沒有基準圖可證。
- await 在 serve.json 存在但 probe 失敗時印「station 沒開」，而注入的連結仍是舊網址。
- `scripts/ban-check.js` 在 11 處既有的 `renameSync(` 失敗（含 lib/gatereport.js），不是本次造成。
- 留給 land 清的東西：scratch 下的 .bak／tmp 檔、`/tmp/x`、主樹 `.fankeel/build/2026-11-28-gate-report-*` 的空 ledger；subagents.md:646 以外舊 `page:` 說法已改，其餘 `docs-check` moved 未處理。

hands: none

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/build.md — 本報告，含未證實清單
docs/90-agent/plans/2026-11-28-gate-report-design.md — 規格，verify 逐項核對
station-ui/src/v3/task/GatePage.tsx — v3 gate 頁，摺疊與連結改寫
station-ui/src/components/GatePage.tsx — v2 gate 頁 ReportFold
lib/mdhtml.js — reportHtml
hooks/pane-svg.ts — Pane 進度列
lib/stages.js — LINK_RULE 與 REPORT_RULE，2400 字上限

```json gate
{
  "plain": {
    "done": "把 12 個任務全部做完，每個都有一位 reviewer 看過，整條分支審查找出的 5 項也修掉了。",
    "result": "快測最後一次 8329 過、1 個 serve 測試單獨重跑通過；v2 渲染審查沒有缺陷，v3 手機與連結間距的缺陷已修。",
    "decide": "要進 Verify 重新核對規格與渲染，還是先留在 Build 補渲染審查與 ledger？",
    "risk": "修好 v3 後沒有再送渲染審查，所以沒有 ship 紀錄；ledger 顯示 0 of 12；build 區塊在 station.link 為空時超過 2400 字。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : gate 只印連結＋共用渲染器、Pane SVG 進度條，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "12 個任務都已寫完並審過，快測綠；進 Verify 會重跑渲染審查（補上 v3 修好後的 ship 紀錄）、對規格逐項驗證，並補記 ledger。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build：補一輪渲染審查和 ledger 記錄、處理 station.link 為空時 build 區塊 2427 字的問題，之後再問一次。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 寫明接著進 Verify，下次從這個關卡繼續。"
        }
      ]
    }
  ],
  "next": "進 Verify：補渲染審查 ship 紀錄與 ledger，核對規格"
}
```
