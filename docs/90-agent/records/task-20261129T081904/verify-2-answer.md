{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 兩個新紅已修、eval 3/3，要進 Land 嗎？\n\n做了什麼：我重跑了 fast 套件、skill-size 與 profile 兩個測試，並讀了 security-lens 重跑的逐次結果。\n結果：兩個新紅已轉綠，security-lens 3/3，fast 套件只剩已知的 source.test.js 一項紅。\n要你決定：要不要進 Land。\n還沒驗過或有風險：完整套件只信 build 在 commit 6d5e969a 的記錄；這輪沒派 adversary；costliest 行未在 fixture 畫出。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land：只剩已知的 source 與 sources-doc 兩項紅，land 會跑完整套件再把關。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify：我再派 adversary 讀證據，或在第二輪修正 commit c00da5bd 重跑完整套件。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停；兩個修正已提交在 worktree，之後可接著進 Land。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 兩個新紅已修、eval 3/3，要進 Land 嗎？\n\n做了什麼：我重跑了 fast 套件、skill-size 與 profile 兩個測試，並讀了 security-lens 重跑的逐次結果。\n結果：兩個新紅已轉綠，security-lens 3/3，fast 套件只剩已知的 source.test.js 一項紅。\n要你決定：要不要進 Land。\n還沒驗過或有風險：完整套件只信 build 在 commit 6d5e969a 的記錄；這輪沒派 adversary；costliest 行未在 fixture 畫出。": "Go to Land (Recommended)"
  }
}