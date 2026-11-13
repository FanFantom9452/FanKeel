{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : land 只測自己的 commit 驗完了，進 land 嗎？\n\n做了什麼：做了什麼：我在 fankeel 本身跑了乾淨 checkout 的完整 suite，也在 382312343 上對照三個紅燈，並請一位對抗審查讀了證據。\n結果：結果：完整跑 8419 過、4 敗，新測試 6 案全過；兩個 file:// 案在改動前就紅，其他紅燈單獨跑會過，應是埠或瀏覽器環境造成。\n要你決定：要你決定：是否接受 `--baseline mine` 找不到 commit 時仍標成 `mine@sha` 的邊角缺口，帶著進 land。\n還沒驗過或有風險：還沒驗過或有風險：EADDRINUSE 與 board 案是否本來就會偶發紅只是推論，缺口那一點沒經 opus 複核。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；缺口只在手動跑 --baseline mine 且沒有自己的 commit 時才發生，會誤標基準，我會把它記成待辦。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 修 revertMine 零 commit 時要拒絕、started 缺漏先擋、uncommittedClaims 加 catch，再回來驗。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，例如先派 opus 複核對抗審查的三點再決定。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，之後從 verify 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : land 只測自己的 commit 驗完了，進 land 嗎？\n\n做了什麼：做了什麼：我在 fankeel 本身跑了乾淨 checkout 的完整 suite，也在 382312343 上對照三個紅燈，並請一位對抗審查讀了證據。\n結果：結果：完整跑 8419 過、4 敗，新測試 6 案全過；兩個 file:// 案在改動前就紅，其他紅燈單獨跑會過，應是埠或瀏覽器環境造成。\n要你決定：要你決定：是否接受 `--baseline mine` 找不到 commit 時仍標成 `mine@sha` 的邊角缺口，帶著進 land。\n還沒驗過或有風險：還沒驗過或有風險：EADDRINUSE 與 board 案是否本來就會偶發紅只是推論，缺口那一點沒經 opus 複核。": "Go to Land (Recommended)"
  }
}