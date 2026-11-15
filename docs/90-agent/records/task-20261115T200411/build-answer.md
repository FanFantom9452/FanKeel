{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 每任務檢查，要進 verify 嗎？\n\n做了什麼：B、A、C、D、E 五組共 11 個 task 都做完並各自 review 過，F 組（Trovara 實地驗收）留給使用者。\n結果：build 現在在第一個 BASE 前取基準，每個任務提交後先跑 suite.js --task 再派 reviewer，紅的退回同一個 implementer，ledger.js complete 沒有綠的紀錄就拒絕。全套件 8785 過、6 失敗，失敗的測試都在鄰座或使用者未 commit 的 TikTok 頁與 clean 上。\n要你決定：要不要現在進 verify，還是先處理那 6 個非本次造成的紅燈，或要求補端到端冒煙測試。\n還沒驗過或有風險：沒有在真的臨時 repo 裡跑過一次完整的 build 流程；整支分支 review 的三條防護缺口只記成 TODO 沒修；docs-flow 頁的新行只有 DOM 證明，沒有截圖。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "verify 逐條對設計的成功條件找會變紅的測試，並在暫存 repo 真跑一次，6 個紅燈也在那裡查。F 組已排進收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：補一個臨時 repo 的端到端冒煙測試，或先把 TODO 裡三處防護缺口修掉。代價是多一輪 implementer 與 reviewer，之後仍要進 verify。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定。程式碼與文件都已 commit，F 組也已記在收工清單，什麼都不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 每任務檢查，要進 verify 嗎？\n\n做了什麼：B、A、C、D、E 五組共 11 個 task 都做完並各自 review 過，F 組（Trovara 實地驗收）留給使用者。\n結果：build 現在在第一個 BASE 前取基準，每個任務提交後先跑 suite.js --task 再派 reviewer，紅的退回同一個 implementer，ledger.js complete 沒有綠的紀錄就拒絕。全套件 8785 過、6 失敗，失敗的測試都在鄰座或使用者未 commit 的 TikTok 頁與 clean 上。\n要你決定：要不要現在進 verify，還是先處理那 6 個非本次造成的紅燈，或要求補端到端冒煙測試。\n還沒驗過或有風險：沒有在真的臨時 repo 裡跑過一次完整的 build 流程；整支分支 review 的三條防護缺口只記成 TODO 沒修；docs-flow 頁的新行只有 DOM 證明，沒有截圖。": "Go to Verify (Recommended)"
  }
}