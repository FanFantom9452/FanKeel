{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 背景瀏覽器紀錄器，第二輪驗證通過，進 Land 嗎？\n\n做了什麼：我重跑 fast suite、docs-check 與兩個相關測試，並派一個對抗審查者檢查 owners 修法與測試。\n結果：fast suite 8260 過、2 敗，兩敗屬其他任務的 todo 檔；owners 修法與新測試成立，對抗者沒推翻任何一項。\n要你決定：是否進 Land，或先處理其他任務遺留的紅測試。\n還沒驗過或有風險：ps 分支（非 Windows）只讀過沒實跑，測試也只覆蓋 win32；suite 仍有 2 敗，docs-check 仍有 1 條無關的失效引用。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "因為 owners 修法、測試、引用修正都已驗證，剩下的 2 敗屬其他任務；Land 會跑完整 suite 再決定。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，由你指定還要查的項目，例如在 Linux 上實跑 ps 分支。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定是否進 Land。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 背景瀏覽器紀錄器，第二輪驗證通過，進 Land 嗎？\n\n做了什麼：我重跑 fast suite、docs-check 與兩個相關測試，並派一個對抗審查者檢查 owners 修法與測試。\n結果：fast suite 8260 過、2 敗，兩敗屬其他任務的 todo 檔；owners 修法與新測試成立，對抗者沒推翻任何一項。\n要你決定：是否進 Land，或先處理其他任務遺留的紅測試。\n還沒驗過或有風險：ps 分支（非 Windows）只讀過沒實跑，測試也只覆蓋 win32；suite 仍有 2 敗，docs-check 仍有 1 條無關的失效引用。": "Go to Land (Recommended)"
  }
}