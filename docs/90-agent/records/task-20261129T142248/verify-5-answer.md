{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 盤點分段注入與任務卡，第 5 輪驗證綠燈，進 Audit 嗎？\n\n做了什麼：我在這條分支上跑完快速測試，並確認兩個指定測試通過。\n結果：8748 過、3 個搶 port 的測試掛了，單獨重跑全過，頁面沒有改動。\n要你決定：要不要進 Audit。\n還沒驗過或有風險：ready 選擇器變鬆、TODO 缺行號兩個小問題未修；docs-check 未等到輸出。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "快速測試在本分支綠（3 個 port 測試單獨重跑通過），兩個指定測試通過；兩個小問題記在報告裡留後續。"
        },
        {
          "label": "Stay in Verify",
          "description": "再等 docs-check 的輸出或再挑一次，不推進。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再回來接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 盤點分段注入與任務卡，第 5 輪驗證綠燈，進 Audit 嗎？\n\n做了什麼：我在這條分支上跑完快速測試，並確認兩個指定測試通過。\n結果：8748 過、3 個搶 port 的測試掛了，單獨重跑全過，頁面沒有改動。\n要你決定：要不要進 Audit。\n還沒驗過或有風險：ready 選擇器變鬆、TODO 缺行號兩個小問題未修；docs-check 未等到輸出。": "Go to Audit (Recommended)"
  }
}