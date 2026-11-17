{
  "questions": [
    {
      "header": "Build→Verify",
      "options": [
        {
          "description": "進入 verify，由它重跑測試並逐項比對全套失敗名稱與起點的差異。",
          "label": "Go to Verify (Recommended)"
        },
        {
          "description": "留在 build，先自己比對 12 個失敗的名稱，或對 task.js 補一次 reviewer。",
          "label": "Stay in Build"
        },
        {
          "description": "先停下，之後再接著做。",
          "label": "暫停"
        }
      ],
      "question": "Build -> Verify | fankeel : plan 站三個漏洞，是否進入 verify？"
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : plan 站三個漏洞，是否進入 verify？": "Go to Verify (Recommended)"
  }
}