{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : gate 一次寫對，驗證通過，是否進入 Audit？",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進入 Audit。套件只剩兩個已知失敗，修正回合的兩個缺口已有測試覆蓋。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，例如補跑對舊程式碼的紅綠變異測試；代價是多一輪 mutator。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再繼續；目前沒有未提交的修改。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : gate 一次寫對，驗證通過，是否進入 Audit？": "Go to Audit (Recommended)"
  }
}