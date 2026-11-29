{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，這版要怎麼處理？\n\n做了什麼：我們跑了快速套件與 docs-check，並派了對抗審查和渲染審查各一位。\n結果：套件仍有紅燈，渲染審查結論是重拍，對抗審查推翻了標頭上限、Escape 測試、舊數字等多項。\n要你決定：要回 Build 修這些項目，還是先停下。\n還沒驗過或有風險：H1 的 PM 明細表、標頭、Escape、圖片 alt 完全沒有渲染驗證；build 各任務是否真的有跑也沒查子代理逐字稿。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 修紅燈、標頭上限、空轉測試與舊數字，再重拍渲染；現在進 Land 會帶著紅燈和未驗證的 UI。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，先用有 ready 選擇器的逐頁拍法補完 v3 渲染審查，再決定要不要回 Build。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再接；目前沒有任何檔案被改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : TODO 全表盤點，這版要怎麼處理？\n\n做了什麼：我們跑了快速套件與 docs-check，並派了對抗審查和渲染審查各一位。\n結果：套件仍有紅燈，渲染審查結論是重拍，對抗審查推翻了標頭上限、Escape 測試、舊數字等多項。\n要你決定：要回 Build 修這些項目，還是先停下。\n還沒驗過或有風險：H1 的 PM 明細表、標頭、Escape、圖片 alt 完全沒有渲染驗證；build 各任務是否真的有跑也沒查子代理逐字稿。": "Back to Build (Recommended)"
  }
}