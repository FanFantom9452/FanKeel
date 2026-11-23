{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : handoff-upstream-index，建置已收尾，進 verify 嗎？\n\n做了什麼：五組計畫的 commit 都已進這個任務的分支，快速 suite 7511 過、0 敗，全分支審查沒有擋下的問題。\n結果：上游檢查、todo.js --from、三份 skill 的冷讀規則、第一站先讀判決都已就位。\n要你決定：是否進 verify；layout.md 沒列新腳本、design skill 與 task.js 對只有原話的 TODO 規則不一致，兩點留給 verify 判斷。\n還沒驗過或有風險：沒有實跑 mutation，也沒把分支拿掉看測試變紅；各組 ledger 沒逐組記錄。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 逐項核對需求與上游；layout.md 少列新腳本、design skill 與 task.js 對只有原話的 TODO 規則不一致，這兩點會帶過去判斷。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先補 layout.md 的腳本列與統一那條冷讀規則，再重跑快速 suite；多花一輪，但 verify 會少兩個待辦。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 verify；已落地的 commit 都在 這個任務的分支，之後可從 verify 接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : handoff-upstream-index，建置已收尾，進 verify 嗎？\n\n做了什麼：五組計畫的 commit 都已進這個任務的分支，快速 suite 7511 過、0 敗，全分支審查沒有擋下的問題。\n結果：上游檢查、todo.js --from、三份 skill 的冷讀規則、第一站先讀判決都已就位。\n要你決定：是否進 verify；layout.md 沒列新腳本、design skill 與 task.js 對只有原話的 TODO 規則不一致，兩點留給 verify 判斷。\n還沒驗過或有風險：沒有實跑 mutation，也沒把分支拿掉看測試變紅；各組 ledger 沒逐組記錄。": "Go to Verify (Recommended)"
  }
}