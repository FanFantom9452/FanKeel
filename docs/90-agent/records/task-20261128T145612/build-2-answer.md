{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 三段驗收，六個變異與 --transcript 繞過補完了，進 verify 重驗嗎？\n\n做了什麼：我補了 verify 列的六個存活變異的測試，關掉 --transcript 繞過，並讓路徑檢查看每個 token；另派一位審查者看過。\n結果：每個變異套用後只讓指名測試變紅、還原後綠；快測試 8429 過、5 失敗，都不是這次造成。\n要你決定：是否進 verify 重驗，或先暫停。\n還沒驗過或有風險：冒號形式的路徑沒擋，審查者判斷不是真漏洞但沒實跑；5 個失敗我沒單獨重跑後三個負載相關的；變異沒涵蓋 pane、station、skills。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "照 verify 退回的清單補完且每個都證明變紅，進 verify 重驗變異與 transcript。"
        },
        {
          "label": "Stay in Build",
          "description": "再看一輪，例如單獨重跑三個負載相關的失敗或補冒號形式路徑的檢查。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，不動任何檔案。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 三段驗收，六個變異與 --transcript 繞過補完了，進 verify 重驗嗎？\n\n做了什麼：我補了 verify 列的六個存活變異的測試，關掉 --transcript 繞過，並讓路徑檢查看每個 token；另派一位審查者看過。\n結果：每個變異套用後只讓指名測試變紅、還原後綠；快測試 8429 過、5 失敗，都不是這次造成。\n要你決定：是否進 verify 重驗，或先暫停。\n還沒驗過或有風險：冒號形式的路徑沒擋，審查者判斷不是真漏洞但沒實跑；5 個失敗我沒單獨重跑後三個負載相關的；變異沒涵蓋 pane、station、skills。": "Go to Verify (Recommended)"
  }
}