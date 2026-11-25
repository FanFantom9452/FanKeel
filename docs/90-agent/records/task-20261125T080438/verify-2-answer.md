{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : Pane TODO 分頁與入口 lint 驗完了，進 land 嗎？\n\n做了什麼：我重跑了 fast suite、八個相關測試檔，並在 base 的乾淨 archive 裡重跑四個紅的測試，另派一位 adversary 審查。\n結果：7719 過、3 紅，加 sources-doc 一紅；四個都在 base 就紅或來自 base 前的旁邊文件，不是這次造成；相關測試 182/182。\n要你決定：要不要進 land；紅的那四個是旁邊 session 的，不擋這次。\n還沒驗過或有風險：Pane 沒在 live 引擎上跑過；source.test 的紅只靠讀檔判斷，沒在 base 上實跑重現。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "程式與測試成立，四個紅不是這次造成；進 land 時四個紅仍在，land 會照紅的規則處理。"
        },
        {
          "label": "Stay in Verify",
          "description": "想先在 live Pane 上手動看過再進 land 時選這個；這站沒辦法啟動程式。"
        },
        {
          "label": "Back to Build",
          "description": "沒有被推翻的項目；只有想補「Pane TODO｜其餘畫面沒畫」那條時才選。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在 verify，next 設成「進 land，先處理四個旁邊 session 的紅」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : Pane TODO 分頁與入口 lint 驗完了，進 land 嗎？\n\n做了什麼：我重跑了 fast suite、八個相關測試檔，並在 base 的乾淨 archive 裡重跑四個紅的測試，另派一位 adversary 審查。\n結果：7719 過、3 紅，加 sources-doc 一紅；四個都在 base 就紅或來自 base 前的旁邊文件，不是這次造成；相關測試 182/182。\n要你決定：要不要進 land；紅的那四個是旁邊 session 的，不擋這次。\n還沒驗過或有風險：Pane 沒在 live 引擎上跑過；source.test 的紅只靠讀檔判斷，沒在 base 上實跑重現。": "Go to Land (Recommended)"
  }
}