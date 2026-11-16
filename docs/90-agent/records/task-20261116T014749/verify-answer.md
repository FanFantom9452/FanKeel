{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 帳號記錄，徽章只有 jsdom 證據，進 land 嗎？\n\n做了什麼：我跑了快速測試、docs-check、account-record 測試，派 render reviewer 和 adversary 各一個，並在 main 上比對紅燈。\n結果：快速測試 8801 pass、7 fail，7 條都不是這次改動造成；adversary 沒有擊倒任何一列，chip 長暱稱換行三個寬度都可讀。\n要你決定：進行中暱稱徽章沒有端到端看過，要接受 jsdom 測試當證據進 land，還是先補看。\n還沒驗過或有風險：registry 到進行中徽章的整條路徑沒有真實畫面證據；main 還沒合鄰座程式碼，land 要先合並重跑全套。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "7 條紅都有出處，adversary 無擊倒；徽章靠 jsdom 測試佐證，land 先合 main 再跑全套。"
        },
        {
          "label": "Stay in Verify",
          "description": "先在測試 station 上改 03:00 帳號暱稱並拍進行中頁，補上徽章的真實畫面；代價是再一輪 render。"
        },
        {
          "label": "Back to Build",
          "description": "把沒有讀者的 sight.login 與 limits 的 login 欄位拿掉，並補 accountsOf 守衛的測試。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，verify 報告與證據都已留下。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 帳號記錄，徽章只有 jsdom 證據，進 land 嗎？\n\n做了什麼：我跑了快速測試、docs-check、account-record 測試，派 render reviewer 和 adversary 各一個，並在 main 上比對紅燈。\n結果：快速測試 8801 pass、7 fail，7 條都不是這次改動造成；adversary 沒有擊倒任何一列，chip 長暱稱換行三個寬度都可讀。\n要你決定：進行中暱稱徽章沒有端到端看過，要接受 jsdom 測試當證據進 land，還是先補看。\n還沒驗過或有風險：registry 到進行中徽章的整條路徑沒有真實畫面證據；main 還沒合鄰座程式碼，land 要先合並重跑全套。": "Go to Land (Recommended)"
  }
}