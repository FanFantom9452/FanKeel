{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，收尾已完成，是否進入 Verify？\n\n做了什麼：九組 23 個任務全部做完並提交，收尾又修了第一次套件跑出的 8 項紅測試，並提交 B 組留下的那條新 TODO。\n結果：第二次快速套件 8365 過 2 敗；2 敗中一個是環境的 port 測試，另一個已修並單獨重跑通過。\n要你決定：是否進入 Verify 讓對手審查與整體驗證接手。\n還沒驗過或有風險：修完 source.test.js 後沒重跑整套；port 測試沒在 main 驗證是否本來就紅；FANKEEL_BROWSER 未設；docs-check 還剩 6 筆引用待 land 處理。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "23 個任務都完成並審過，快速套件只剩一個環境測試和一個已修的測試；Verify 會再跑整套與對手審查，順便確認這兩項。"
        },
        {
          "label": "Stay in Build",
          "description": "先在 build 重跑整套快速套件，確認 source.test.js 已綠；多花約 4 分鐘，結果多半同上。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接續；已提交的內容不受影響。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，收尾已完成，是否進入 Verify？\n\n做了什麼：九組 23 個任務全部做完並提交，收尾又修了第一次套件跑出的 8 項紅測試，並提交 B 組留下的那條新 TODO。\n結果：第二次快速套件 8365 過 2 敗；2 敗中一個是環境的 port 測試，另一個已修並單獨重跑通過。\n要你決定：是否進入 Verify 讓對手審查與整體驗證接手。\n還沒驗過或有風險：修完 source.test.js 後沒重跑整套；port 測試沒在 main 驗證是否本來就紅；FANKEEL_BROWSER 未設；docs-check 還剩 6 筆引用待 land 處理。": "Go to Verify (Recommended)"
  }
}