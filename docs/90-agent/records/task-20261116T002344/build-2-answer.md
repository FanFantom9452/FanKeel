{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 鄰座等待與通知，修正輪做完了，要回 verify 嗎？\n\n做了什麼：我修了 verify 退回的 5 件事：過期的測試釘、列表欄位改名、wait.js 重複擋、沉默的錯誤、station 的 render。也記了 3 個 station 任務完成。\n結果：fast suite 8838 過、5 紅；5 紅都不是這次造成的（3 個 base 就紅，serve 的 2 個單獨跑是綠），docs-check 只剩舊頁的 bare-code。\n要你決定：要回 verify 驗修正，還是先留在 build。\n還沒驗過或有風險：SendMessage 實送沒驗；兩處新的錯誤輸出沒有測試；a11y 目標大小與 base 對照沒做；long、no-why、gone 三個狀態只靠單元測試。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "五件事都修了、3 個 station 任務有 render ship；verify 再驗一次 suite 與缺陷是否已消失。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，只在你想先補那兩處沉默錯誤輸出的測試，或補 a11y base 對照時使用。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要回 verify 還是補測試。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 鄰座等待與通知，修正輪做完了，要回 verify 嗎？\n\n做了什麼：我修了 verify 退回的 5 件事：過期的測試釘、列表欄位改名、wait.js 重複擋、沉默的錯誤、station 的 render。也記了 3 個 station 任務完成。\n結果：fast suite 8838 過、5 紅；5 紅都不是這次造成的（3 個 base 就紅，serve 的 2 個單獨跑是綠），docs-check 只剩舊頁的 bare-code。\n要你決定：要回 verify 驗修正，還是先留在 build。\n還沒驗過或有風險：SendMessage 實送沒驗；兩處新的錯誤輸出沒有測試；a11y 目標大小與 base 對照沒做；long、no-why、gone 三個狀態只靠單元測試。": "Go to Verify (Recommended)"
  }
}