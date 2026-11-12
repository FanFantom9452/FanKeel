{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，三個 station 測試失敗未在基準比對，進入 land？",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "範圍沒改 station 程式，相關測試全過，失敗很可能是瀏覽器環境；land 會跑完整 suite 再確認。"
        },
        {
          "label": "Stay in Verify",
          "description": "先在基準 commit 上比對三個失敗，再決定。"
        },
        {
          "label": "Back to Build",
          "description": "若認為這三個失敗是本範圍造成，退回 build 處理。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，三個 station 測試失敗未在基準比對，進入 land？": "Go to Land (Recommended)"
  }
}