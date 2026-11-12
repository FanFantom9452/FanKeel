{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，build 已完成，進入 verify？",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "三個 task 皆完成並已 review；進 verify 重跑 suite，確認 station 三個失敗是否為環境問題。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再查那三個 station 測試失敗，再決定是否進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再接續；已完成的 task 不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，build 已完成，進入 verify？": "Go to Verify (Recommended)"
  }
}