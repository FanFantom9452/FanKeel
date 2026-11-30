{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : Pane 啟動鈕新測試全過，完整 suite 沒跑完，進 land？\n\n做了什麼：我跑了新測試 6 個全過，確認 sources-doc 在 main 上也掛，並請一個 reviewer 找漏洞。\n結果：結果：啟動、啟動中不重跑、起來後變站台鈕、失敗可重試都有測試守著；reviewer 沒推翻任何需求。\n要你決定：要你決定：完整 suite 沒跑完，是否仍進 land（land 會跑完整 suite）。\n還沒驗過或有風險：完整 fast suite 被鎖住沒等到；失敗字樣裁短沒有測試；Desktop 真機沒按過。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "land 會跑完整 suite，那裡紅就擋住；sources-doc 的掛點在 main 也有，不是本次造成。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補失敗字樣裁短的測試，再回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等完整 suite 跑完再看結果。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停，next 記成「verify 完成待 gate：Pane 啟動站台按鈕」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : Pane 啟動鈕新測試全過，完整 suite 沒跑完，進 land？\n\n做了什麼：我跑了新測試 6 個全過，確認 sources-doc 在 main 上也掛，並請一個 reviewer 找漏洞。\n結果：結果：啟動、啟動中不重跑、起來後變站台鈕、失敗可重試都有測試守著；reviewer 沒推翻任何需求。\n要你決定：要你決定：完整 suite 沒跑完，是否仍進 land（land 會跑完整 suite）。\n還沒驗過或有風險：完整 fast suite 被鎖住沒等到；失敗字樣裁短沒有測試；Desktop 真機沒按過。": "Go to Land (Recommended)"
  }
}