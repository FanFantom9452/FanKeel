{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 鄰座等待與通知，修正輪驗過了，要進 land 嗎？\n\n做了什麼：我重跑了 fast suite、單獨跑了 serve.test.js、跑了 docs-check，並派了 4 個 mutator 套用 mutation。\n結果：suite 8840 過、3 紅，3 紅在 base 就紅；4 個 mutation 全被殺；第一輪的 5 個缺陷都消失。\n要你決定：要進 land，還是先補對抗審查或兩行錯誤輸出的測試。\n還沒驗過或有風險：SendMessage 實送沒驗；這一輪沒派對抗審查；兩處新錯誤輸出沒測試；三個 station 狀態只靠單元測試。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "suite 只剩 3 個 base 既有紅，4 個 mutation 全被殺；land 時由主控試一次 SendMessage。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補派一位對抗審查，或補 a11y 與 base 的對照。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要進 land 還是補查。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 鄰座等待與通知，修正輪驗過了，要進 land 嗎？\n\n做了什麼：我重跑了 fast suite、單獨跑了 serve.test.js、跑了 docs-check，並派了 4 個 mutator 套用 mutation。\n結果：suite 8840 過、3 紅，3 紅在 base 就紅；4 個 mutation 全被殺；第一輪的 5 個缺陷都消失。\n要你決定：要進 land，還是先補對抗審查或兩行錯誤輸出的測試。\n還沒驗過或有風險：SendMessage 實送沒驗；這一輪沒派對抗審查；兩處新錯誤輸出沒測試；三個 station 狀態只靠單元測試。": "Go to Land (Recommended)"
  }
}