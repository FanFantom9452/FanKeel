{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 一次寫對，修補輪完成，是否進入 Verify？",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "修補與測試都到位，e2e 全過；剩下的兩個失敗一個是負載造成、一個是鄰居 card.md 的登記，Verify 會再跑一次。"
        },
        {
          "label": "Stay in Build",
          "description": "先在這裡補 sources.md 的 Cited by 列，讓 sources-doc 測試轉綠，再進 Verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要不要處理兩個失敗。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 一次寫對，修補輪完成，是否進入 Verify？": "Go to Verify (Recommended)"
  }
}