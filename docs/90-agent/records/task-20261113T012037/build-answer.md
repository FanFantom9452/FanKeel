{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 一次寫對，要進 Verify 嗎？",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "九個任務都已 commit 並過 review，套件只剩兩項與本批無關的紅燈；Verify 會再獨立檢查一次。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 再看 held port 計時測試是否在 base 也紅，但這與本批改動無關，通常不必。"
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
    "Build -> Verify | fankeel : gate 一次寫對，要進 Verify 嗎？": "Go to Verify (Recommended)"
  }
}