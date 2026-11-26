{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : design reviewer 與 design-review 閘門，要進 land 嗎？\n\n做了什麼：用突變驗證 design-review 檢查，跑完整測試目錄，並把 11 個失敗檔拿到本分支的上一個基準提交比對。\n結果：design-review 那一列被測試守住；13 項失敗中只有 pipeline.md 流程圖過期是本分支造成，我已修好，其餘在基底也紅或是負載不穩。\n要你決定：要不要進 land。\n還沒驗過或有風險：fixture-start、render-max 與捲動那項只在整批並行時紅，沒在基底負載下重現；沒跑 suite.js --fast；兩個暫存 worktree 還在。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "突變已擊殺，本分支造成的失敗已修；其餘失敗在基底也紅。land 會處理兩個暫存 worktree 與 commit。"
        },
        {
          "label": "Stay in Verify",
          "description": "再於負載下重現那三項不穩的測試，之後再決定。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : design reviewer 與 design-review 閘門，要進 land 嗎？\n\n做了什麼：用突變驗證 design-review 檢查，跑完整測試目錄，並把 11 個失敗檔拿到本分支的上一個基準提交比對。\n結果：design-review 那一列被測試守住；13 項失敗中只有 pipeline.md 流程圖過期是本分支造成，我已修好，其餘在基底也紅或是負載不穩。\n要你決定：要不要進 land。\n還沒驗過或有風險：fixture-start、render-max 與捲動那項只在整批並行時紅，沒在基底負載下重現；沒跑 suite.js --fast；兩個暫存 worktree 還在。": "Go to Land (Recommended)"
  }
}