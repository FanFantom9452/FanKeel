{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 同類產品先例已落地，進 verify？\n\n做了什麼：一個 sonnet implementer 做完 design 檔案表的五列，reviewer 抓到一個測試缺口，補完後 commit 兩次。\n結果：草圖缺三行合格先例時，design guard 現在會拒派；direction.md 與使用者指南都加了這一步。相關測試全過。\n要你決定：要不要進 verify。\n還沒驗過或有風險：fast suite 有 2 個紅，都在別的 session 的 judgements 頁，不是本次的檔案；guard 只查格式，查不出網址是否真的打開過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 查驗；兩個 suite 紅屬別的 session 的 judgements 頁，會一併交代，不由這個 task 改。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理那兩個紅再進 verify。"
        },
        {
          "label": "暫停 Build",
          "description": "next：從 build 關卡繼續，實作已 commit 在 main。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 同類產品先例已落地，進 verify？\n\n做了什麼：一個 sonnet implementer 做完 design 檔案表的五列，reviewer 抓到一個測試缺口，補完後 commit 兩次。\n結果：草圖缺三行合格先例時，design guard 現在會拒派；direction.md 與使用者指南都加了這一步。相關測試全過。\n要你決定：要不要進 verify。\n還沒驗過或有風險：fast suite 有 2 個紅，都在別的 session 的 judgements 頁，不是本次的檔案；guard 只查格式，查不出網址是否真的打開過。": "Go to Verify (Recommended)"
  }
}