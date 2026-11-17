{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著 26 個已歸因的紅進 Land 嗎？\n\n做了什麼：我重跑快速套件與 docs-check，派一位 adversary 查證據，逐項歸因 26 個失敗。\n結果：三項退回都成立；26 個紅裡約 15 個是舊頁測試（本任務的 v2 切換造成，要等 276 個刪除才會綠），其餘是機器環境或先前就紅。\n要你決定：是否帶著這份清單進 Land，在 Land 執行 276 個舊檔刪除讓整套轉綠。\n還沒驗過或有風險：刪除要你批准才會執行，沒刪之前整套是紅的；app.js、app.css 未提交；我沒做 mutation 測試，也沒重現 2800 與 1716。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "約 15 個舊頁測試要在 Land 執行 276 個刪除才會綠；若刪除仍被拒，Land 的整套檢查會擋下。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，補做 mutation 測試與重現 2800、1716，再決定。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build 處理 5066 與 6975 這兩項未確認歸因的測試；刪除本身 Build 也被拒，不會因此變綠。"
        },
        {
          "label": "暫停",
          "description": "先停，由你看過歸因再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，帶著 26 個已歸因的紅進 Land 嗎？\n\n做了什麼：我重跑快速套件與 docs-check，派一位 adversary 查證據，逐項歸因 26 個失敗。\n結果：三項退回都成立；26 個紅裡約 15 個是舊頁測試（本任務的 v2 切換造成，要等 276 個刪除才會綠），其餘是機器環境或先前就紅。\n要你決定：是否帶著這份清單進 Land，在 Land 執行 276 個舊檔刪除讓整套轉綠。\n還沒驗過或有風險：刪除要你批准才會執行，沒刪之前整套是紅的；app.js、app.css 未提交；我沒做 mutation 測試，也沒重現 2800 與 1716。": "Go to Land (Recommended)"
  }
}