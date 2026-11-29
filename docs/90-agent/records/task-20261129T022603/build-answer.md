{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？\n\n做了什麼：做了什麼：我照 render 審查補了兩項：任務分頁無計畫時的本站步驟頁（含讀不到狀態）進了 render.json，pane-todo 清單改用三組都有的 fixture。\n結果：結果：pane 測試 525 個全過；新頁由 tests/pane-todo-press.test.js 寫出，三行群組說明都畫得出來；pane-todo 原本就有按開第一條再 Esc 的 open 狀態，沒再加。\n要你決定：要你決定：是否進 verify；點擊目標太小與 328 寬側捲兩項，早有一條既有 TODO 記著；我沒改，也沒再開。\n還沒驗過或有風險：還沒驗過或有風險：新頁與改過的清單我沒有重新請 render reviewer 拍，disposition 仍是上一輪的 fix；桌面版量格高仍是你的事（pane-40）。",
      "header": "Build→Verify",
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
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？\n\n做了什麼：做了什麼：我照 render 審查補了兩項：任務分頁無計畫時的本站步驟頁（含讀不到狀態）進了 render.json，pane-todo 清單改用三組都有的 fixture。\n結果：結果：pane 測試 525 個全過；新頁由 tests/pane-todo-press.test.js 寫出，三行群組說明都畫得出來；pane-todo 原本就有按開第一條再 Esc 的 open 狀態，沒再加。\n要你決定：要你決定：是否進 verify；點擊目標太小與 328 寬側捲兩項，早有一條既有 TODO 記著；我沒改，也沒再開。\n還沒驗過或有風險：還沒驗過或有風險：新頁與改過的清單我沒有重新請 render reviewer 拍，disposition 仍是上一輪的 fix；桌面版量格高仍是你的事（pane-40）。": "Go to Verify (Recommended)"
  }
}