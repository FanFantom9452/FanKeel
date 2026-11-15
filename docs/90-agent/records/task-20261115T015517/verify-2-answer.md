{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 卡頓取證，四個突變殺三個，存活的平手選擇要不要補測試？\n\n做了什麼：我確認沒有基線的報告已與 stall.md 一致，並在這個任務的 worktree 上真的跑了四個突變檢查。\n結果：快速套件 8535 通過；四個突變殺掉三個，存活的是 stall-report.js:69 的平手選擇。\n要你決定：要帶著這個未被測試守住的平手選擇進 audit，還是回 build 補一條平手測試。\n還沒驗過或有風險：land.js:51 只由 @slow 測試守住，land 才會跑；conhost --headless 與非 Windows 的錯誤文字從未真跑。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：存活的只有報告引用哪張警報快照的平手規則，不影響快照與關程序；land.js:51 由 @slow 測試守住，land 階段會跑。"
        },
        {
          "label": "Back to Build",
          "description": "回 build：補一條兩張警報 CPU 相同、應選最新的測試，讓 lib/stall-report.js:69 的突變被殺掉；多一輪 build 與 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：不改任何東西，等你想看更多證據再決定。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，所有提交都留在這個任務的分支上，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 卡頓取證，四個突變殺三個，存活的平手選擇要不要補測試？\n\n做了什麼：我確認沒有基線的報告已與 stall.md 一致，並在這個任務的 worktree 上真的跑了四個突變檢查。\n結果：快速套件 8535 通過；四個突變殺掉三個，存活的是 stall-report.js:69 的平手選擇。\n要你決定：要帶著這個未被測試守住的平手選擇進 audit，還是回 build 補一條平手測試。\n還沒驗過或有風險：land.js:51 只由 @slow 測試守住，land 才會跑；conhost --headless 與非 Windows 的錯誤文字從未真跑。": "Go to Audit (Recommended)"
  }
}