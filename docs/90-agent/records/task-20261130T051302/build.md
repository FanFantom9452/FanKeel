# build — Pane 無站台按鈕可啟動 station

- hooks/pane.ts — pressStart 背景跑 station.js serve --detach，starting 時不重跑，成功先設 seen.station，失敗留原因，12 秒上限
- hooks/pane-svg.ts — Act 加 press start；footSvg 畫啟動／啟動中／失敗三種外框鈕，失敗字樣裁短、版本號先讓位
- hooks/pane-status.ts — 無站台列的 start segs
- hooks/pane-lang.ts — foot.start／starting／startFail（zh/en/both）
- tests/pane-start-press.test.js (new) — idle → starting（第二按不再跑）→ live，失敗 → 重按，exit 0 無紀錄，丟錯／逾時
- tests/pane-foot-labels.test.js、pane.test.js、pane-status.test.js — 舊「/fankeel」虛線框與「station 未啟動」斷言改成啟動鈕
- docs/01-guide/what-runs.md、profile.md、docs/02-architecture/users.md — 改寫成按下會啟動

done: 1 of 1 — 無 plan，檔案表一列（一個 implementer，sonnet；另一個 reviewer、一個 fixer）
docs-check: 兩頁過時句子由 fixer 修掉；docs-check 的輸出被背景化沒讀到，未確認
task-check: none
listed: 完整 suite 沒跑成（suite.js 在 worktree 找不到 session），改跑 pane*、overview-parity、sources-doc：541 過、1 掛。掛的是 sources-doc，因為別的任務的 docs/90-agent/records/task-20261129T142248/design.md 沒列進 sources.md 的 Cited by，不是本次改的。
deferred: footSvg 舊的虛線 idle 分支與 foot.idleLong／idleShort／foot.noStation 已無人發出，reviewer 建議刪；pane-svg-ask 與 pane-todo-donut 測試仍用它們，所以留著，值得另開 TODO。

未驗證：Desktop 真機上 `$.process.run` 的 env 選項與 stderr 欄位是照設計假設的，測試只用假引擎；reviewer 沒能跑 mutation（只讀分析），突變由 implementer 手動跑過。

render: 補了 pane-overview 無站台三態（idle／starting／failed），render reviewer 第四輪 disposition: ship，存在 .fankeel/build/task-20261130T051302/render-verify.md；a11y 的 305 reflow 與 32px 點擊區與既有 Pane 鈕相同，判為舊有。render 三態是 pane-overview-start-idle／-starting／-failed 三個獨立頁（states 只能 empty|loading|error），第四輪 ship；render.json 與測試的改動待 commit（build-render-commit.md）。

reads:
render-verify.md — render reviewer ship 紀錄，task.js stage verify --render 用
hooks/pane.ts — pressStart 與狀態
hooks/pane-svg.ts — footSvg 三種按鈕
tests/pane-start-press.test.js — 新測試

```json gate
{
  "plain": {
    "done": "做了什麼：我請一個 implementer 實作無站台的啟動鈕，一個 reviewer 審過，兩頁過時文件由 fixer 改掉。",
    "result": "結果：沒站台時底列是可按的「啟動監控站」，按下顯示「啟動中…」不會重跑，起來後變回「監控站」，失敗寫原因可重按；pane 相關測試 541 過。",
    "decide": "要你決定：是否進 verify，以及未用到的舊虛線分支要不要另開 TODO 清掉。",
    "risk": "還沒驗過或有風險：Desktop 真機上 node 能不能跑 station.js 沒按過；完整 suite 沒跑成，sources-doc 一個測試掛在別的任務的記錄頁上。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "short": "進 verify",
      "question": "Build -> Verify | fankeel : Pane 無站台啟動鈕已做完並審過，進 verify？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進 verify 跑完整 suite 與 docs-check，並檢查 sources-doc 那個非本次造成的掛點。" },
        { "label": "Stay in Build", "description": "留在 build，先處理舊虛線分支的清理或其他修改。" },
        { "label": "暫停 Build", "description": "先停，next 記成「build 完成待 gate：Pane 啟動站台按鈕」。" }
      ]
    }
  ],
  "next": "build 完成待 gate：Pane 啟動站台按鈕"
}
```
