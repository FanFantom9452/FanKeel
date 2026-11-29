- hooks/pane-steps.ts (新) — 從 session 的 toolUses 還原本站步驟（update_plan、TodoWrite）
- hooks/pane-lang.ts、pane-status.ts — 照提案頁的 zh/en 字串表改用詞，分組多一行說明，任務分頁無計畫時列本站步驟
- hooks/pane.ts、pane-tabs.ts、pane-svg.ts — 開 FANKEEL_PANE_PROBE 才畫尺規（明確 px 的條紋），probe 行多印 hover 格 x/y/fine 與 body 格數
- tests/pane-steps.test.js、pane-probe.test.js (新)；其餘 11 個 pane 測試改成新字串
- docs/01-guide/profile.md、docs/90-agent/todo/pane-40.md — 頁面用詞跟著改；使用者量測任務記成 TODO

done: 4 of 4 — 檔案表四列（steps 模組、用詞、本站步驟接線、probe 尺規）都已提交並審過；使用者那列（桌面版截圖）是 hands，記在 pane-40
docs-check: 修了 profile.md 兩處舊標籤；剩下的 moved/gone 發現（users.md、patrol-5 計畫）在這次改動前就有，沒動
task-check: pass（suite.js --task 2 pass 0 fail）
listed: none

審查：兩位 fankeel-reviewer。第一列 clean；後三列 5 項，4 項已修（註解與 profile.md 用詞），1 項（probe 的非數字 x/y 不報錯，只有尺規會送，數字永遠有）不修。docs/03-decisions/2026-11-25-pane-todo-tab.md 仍寫「回到 TODO 清單」：這是寫完不改的決策頁，記為 Ruling，不改。
沒做、沒驗：suite.js --fast 這個 session 沒有登記（"no active entry"），我改跑 node --test tests/pane*.test.js + sources-doc + map-reading-order，529 全過；整個 tests/ 的全跑被背景化沒拿到結果。尺規沒在真的桌面版跑過；$.session.messages() 是否帶 update_plan 也沒驗，讀不到時任務分頁顯示「這個 session 讀不到步驟清單」。
hands: 使用者列（桌面版截圖量格高）不在這站做，已記成 pane-40，也列進收工清單。漂移修法（A 改常數 或 畫與點同一單位）要等量測後才選，這站沒修漂移。


本輪補做（render 審查 fix）：
- tests/pane-todo-press.test.js、.fankeel/render.json — 新頁 pane-tasks-steps（任務分頁無計畫的本站步驟，讀不到狀態放 error）；pane-todo 清單改用三組 fixture，三條群組說明都在頁上
- 修 2（328x32 點擊目標）、修 3（328 寬側捲）：pane-33.md 已寫「305 寬側捲、終端列按鈕不到 44」，不再開 TODO，也沒動
- open 狀態：pane-todo 本來就有（act 按第一條、shot open、Esc），不用加
- 沒做：沒重拍；render-verdict.md 是控制端交代我寫的

reads:
hooks/pane.ts — probe 尺規、stepsFor、ui.message 的 hover
hooks/pane-steps.ts — stepsOf 的套用規則
hooks/pane-status.ts — stepsBlock 與 detailBlock
docs/90-agent/todo/pane-40.md — 使用者要做的量測與判準
.fankeel/build/task-20261129T022603/design.md — 尺規判準與漂移修法

```json gate
{
  "plain": {
    "done": "做了什麼：我照 render 審查補了兩項：任務分頁無計畫時的本站步驟頁（含讀不到狀態）進了 render.json，pane-todo 清單改用三組都有的 fixture。",
    "result": "結果：pane 測試 525 個全過；新頁由 tests/pane-todo-press.test.js 寫出，三行群組說明都畫得出來；pane-todo 原本就有按開第一條再 Esc 的 open 狀態，沒再加。",
    "decide": "要你決定：是否進 verify；點擊目標太小與 328 寬側捲兩項，早有一條既有 TODO 記著；我沒改，也沒再開。",
    "risk": "還沒驗過或有風險：新頁與改過的清單我沒有重新請 render reviewer 拍，disposition 仍是上一輪的 fix；桌面版量格高仍是你的事（pane-40）。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？",
      "short": "進 verify",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "render 審查要的兩頁已補進 render.json 並由測試寫出；verify 會重拍並再審。漂移修法等你在桌面版量完，已記成 pane-40。"
        },
        {
          "label": "Stay in Build",
          "description": "想先再請 render reviewer 重拍新頁、確認 disposition 變 ship：說一聲，我只重拍這兩頁。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build；next 設為「等桌面版量測再做 verify」。"
        }
      ]
    }
  ],
  "next": "build 補完 render 修正，等進 verify；漂移修法等 pane-40 的桌面版量測"
}
```
