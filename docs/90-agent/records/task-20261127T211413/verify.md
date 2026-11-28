結論：測試全綠，規格逐項大致成立，但有三件事沒證實，建議退回 build 補，不建議直接進 audit。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session dcd8776b-55b5-4194-9ffb-5c9a7a807f21 --fast --root F:/ymlab/fankeel
suite: 8330 pass, 0 fail @ a985f741 — workers: 31 — halved for 2 other active sessions
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
  ... and 37 more, not listed   （皆為既有的 moved 參照，本次未新增）
```

```
$ node -e "reportHtml(...)"   （worktree，lib/mdhtml.js）
連結、巢狀條列、.md-table 容器、key:value dl、toc [{id:r-1}]、gate 區塊已去除、truncated false
```

規格逐項（plan 在 docs/90-agent/plans/2026-11-28-gate-report-design.md）：

- §1 每站注入 gate 連結：held（lib/render.js 取消 controlling 條件，render／stages 測試過）。
- §2 共用渲染器：held（上列 node 輸出；tests/mdhtml.test.js 存在並在快測內通過）。
- §3 gate 頁摺疊、跳到、看原稿、path:line 連結：partly held。gate ...0008 在 1280 與 412 走完展開、跳到、看原稿、連結到檔案分頁，沒有溢出；但渲染審查三次都回 `recapture`（缺步驟檔、測試用 gate 沒有標題），從沒回 `disposition: ship`。
- §4、§5 Pane SVG 進度列與 planOf：held（tests/pane-v3-overview.test.js:284 斷言 `data-row="build-progress"`，相關 282 個測試過）。
- 上游判決：`upstream: none`，無表格。
- ledger：0 of 12，`ledger.js ranges` 無資料，所以沒有逐任務 verifier，改在本階段驗。
- build／lint：package.json 只宣告 test 與 test:fast，無 build、lint（none declared）。

沒證實的三項：
1. 表格在自己的框內橫向捲動：測試用 gate 的表格只有兩個窄欄，沒溢出，捲動沒被練到，只有 station-ui/src/components/GatePage.css:112 的 CSS 為證。
2. `station.link` 設為空且七站都受控時，build 區塊 2427 字，超過 2400 上限（lib/stages.js:888-903、lib/profile.js:63），沒有測試，build.md 自己也承認。
3. v3 長報告在寬螢幕改為預設收起，最長的測試報告 543 字低於 `FOLD_AT` 600（station-ui/src/v3/task/GatePage.tsx:12），沒有實拍；另 v3 的 render.json 頁指向 28888，那是主樹舊版 bundle，會拍到舊畫面。

docs: 沒有新增錯誤的頁面（docs-check 無新發現）。
fixed here: none。
adversary: 擊敗 4 列，我保留 3 列→ build：渲染從未 ship（列 4）、`station.link` 為空超限無測試（列 6）、快測只有建置端自述與本次重跑為證，本次已重跑 8330 全過，所以列 5 不成立。第 4 點「gatereport.js 新增 renameSync」我查了 `git diff da80d83d1..HEAD -- lib/gatereport.js`，沒有新增 renameSync（`lib/gatereport.js:453` 是既有行），不成立。安全 lens：0 findings。
未能檢查：mockup-match 兩組（pane-todo、f-gate-survey）都不涉及本次改的頁面，沒跑；鍵盤操作、a11y 的 `wk-split`／`pm-btn` 3px 間距（Work 外殼，非本次改動）沒有基準圖。

reads:
.fankeel/build/task-20261127T211413/verify.md — 本報告
.fankeel/build/task-20261127T211413/scratch/verify-evidence.md — 證據列
lib/stages.js — station.link 為空時的 2400 字上限
station-ui/src/components/GatePage.css — 表格捲動規則（112 行）
station-ui/src/v3/task/GatePage.tsx — FOLD_AT 與寬螢幕收起

```json gate
{
  "plain": {
    "done": "重跑快測 8330 全過，逐項對規格，派渲染審查三次與一位對手審查員。",
    "result": "規格大致成立；但渲染審查沒有 ship 紀錄，表格捲動沒練到，station.link 為空時超出 2400 字上限無測試。",
    "decide": "要退回 Build 補這三項，還是接受風險直接進 Audit？",
    "risk": "渲染審查三次都是 recapture，所以頁面行為只有 gate ...0008 的實拍為證；ledger 是 0 of 12。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : gate 報告渲染器與 Pane 進度條，三項未證實，要進 Audit 嗎？",
      "options": [
        {
          "label": "Go to Audit",
          "description": "快測 8330 全過、對手審查沒有安全問題；但渲染沒有 ship 紀錄、表格捲動未練到、station.link 為空時超 2400 字無測試，這三項帶進 Audit 不處理。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 補三件事：用寬表格拍一次展開的 gate 頁、為 station.link 為空補測試或縮短規則、重跑渲染審查取得 ship；之後再回 Verify。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，next 寫明下次選 Back to Build，補渲染與字數問題。"
        }
      ]
    }
  ],
  "next": "回 Build：寬表格渲染、station.link 為空超 2400 字、重取 ship"
}
```
