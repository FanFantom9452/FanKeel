{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 設計站扇出已驗證，進 land 嗎？\n\n做了什麼：我在乾淨基準上對照了 5 個紅，實際跑了 fanout.js write --stage design，並對新測試做了 5 次變異。\n結果：5 個變異全殺掉；5 個紅有 4 個在基準上同樣紅，另一個單獨跑是綠；沒有推翻的項目，沒有頁面變假。\n要你決定：是否進 land。\n還沒驗過或有風險：產出的 Workflow 腳本沒有真的被跑過；長 heredoc 約 7.8K 字元會讓 fanout.js 失敗，skill 沒警告；scratch 下兩個暫存目錄沒刪。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "5 個變異全殺掉、5 個紅與本次無關、adversary 沒推翻任何一列；殘留風險記在報告裡，不擋 land。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，例如要求真的開一次 Workflow 跑那支腳本再回來。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補上 skill 對長 heredoc 的警告或修那個文法小錯，再重新驗證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 設計站扇出已驗證，進 land 嗎？\n\n做了什麼：我在乾淨基準上對照了 5 個紅，實際跑了 fanout.js write --stage design，並對新測試做了 5 次變異。\n結果：5 個變異全殺掉；5 個紅有 4 個在基準上同樣紅，另一個單獨跑是綠；沒有推翻的項目，沒有頁面變假。\n要你決定：是否進 land。\n還沒驗過或有風險：產出的 Workflow 腳本沒有真的被跑過；長 heredoc 約 7.8K 字元會讓 fanout.js 失敗，skill 沒警告；scratch 下兩個暫存目錄沒刪。": "Go to Land (Recommended)"
  }
}