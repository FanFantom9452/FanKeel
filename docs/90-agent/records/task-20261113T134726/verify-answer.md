{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : neighbour waiter，帶著測試缺口進入審計嗎？\n\n做了什麼：在 worktree 直接跑快速套件三次、docs-check，並派出一位對抗審查者讀證據；變異測試因隔離環境缺檔未能執行。\n結果：8240 通過、1 失敗（port 測試，單獨通過，與本次無關）；等待者在鄰座 stand down 後退出有測試證明。\n要你決定：要帶著三個測試缺口進入 Audit，還是退回 Build 補測試。\n還沒驗過或有風險：land 紅燈啟動等待者只是 skill 文字、沒有測試；持有者與等待者兩端沒有接合測試；gone 分支沒測試；變異測試與 suite.js 紀錄沒有做。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "功能行為都成立、套件只剩一項無關的負載性失敗；缺口是測試覆蓋而非錯誤，審計時可再評估要不要補。"
        },
        {
          "label": "Back to Build",
          "description": "補三個測試：land skill 這行的字樣斷言、等待端與持有端的接合測試、gone 分支測試；之後再回 Verify。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接手 Audit。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : neighbour waiter，帶著測試缺口進入審計嗎？\n\n做了什麼：在 worktree 直接跑快速套件三次、docs-check，並派出一位對抗審查者讀證據；變異測試因隔離環境缺檔未能執行。\n結果：8240 通過、1 失敗（port 測試，單獨通過，與本次無關）；等待者在鄰座 stand down 後退出有測試證明。\n要你決定：要帶著三個測試缺口進入 Audit，還是退回 Build 補測試。\n還沒驗過或有風險：land 紅燈啟動等待者只是 skill 文字、沒有測試；持有者與等待者兩端沒有接合測試；gone 分支沒測試；變異測試與 suite.js 紀錄沒有做。": "Go to Audit (Recommended)"
  }
}