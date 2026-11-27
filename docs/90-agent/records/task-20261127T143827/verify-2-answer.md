{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 同類產品先例驗證完，進 land？\n\n做了什麼：跑了 fast suite、三個相關測試檔與 docs-check，並派一個 adversary 讀證據。\n結果：同類產品先例的檢查在 36 個相關測試下全過；adversary 只糾正「21 字」的說法，程式沒錯。\n要你決定：要不要進 land。\n還沒驗過或有風險：fast suite 仍有紅（sources-doc 與 source.test.js），不是本次檔案造成；source.test.js 我沒有單獨重跑；guard 只查格式，不查網址是否真的打開過。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；suite 的紅屬別的 task，以及已歸檔的「判決 related 鍵讓 source.test.js 紅」那條 TODO，不由這個 task 改。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，先單獨重跑 source.test.js 再決定。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build，處理 suite 的紅再回來。"
        },
        {
          "label": "暫停 Verify",
          "description": "next：從 verify 關卡繼續，實作已在 main。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 同類產品先例驗證完，進 land？\n\n做了什麼：跑了 fast suite、三個相關測試檔與 docs-check，並派一個 adversary 讀證據。\n結果：同類產品先例的檢查在 36 個相關測試下全過；adversary 只糾正「21 字」的說法，程式沒錯。\n要你決定：要不要進 land。\n還沒驗過或有風險：fast suite 仍有紅（sources-doc 與 source.test.js），不是本次檔案造成；source.test.js 我沒有單獨重跑；guard 只查格式，不查網址是否真的打開過。": "Go to Land (Recommended)"
  }
}