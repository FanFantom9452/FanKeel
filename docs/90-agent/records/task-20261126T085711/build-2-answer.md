{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點 11-26，webpush 私鑰權限已修好，進 verify 重驗嗎？\n\n做了什麼：把 webpush 私鑰檔改成建立暫存檔時就帶 0o600，並補了一個測試。\n結果：webpush 與 registry 相關測試 139 過、0 掛；私鑰不再有先寫後改權限的空窗。\n要你決定：要進 verify 重驗這一列，還是先暫停。\n還沒驗過或有風險：新測試只在 POSIX 跑，這台 Windows 上被 skip，沒親眼看過紅綠；tests/sources-doc.test.js 因鄰座未列入的頁面而紅，不是本輪造成；沒有另派 reviewer。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗私鑰檔權限這一列；改動只有 3 個檔，其餘計畫內容沒有重開。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先請 reviewer 看這個 diff，或在 POSIX 機器上跑新測試。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定；修正已經提交，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點 11-26，webpush 私鑰權限已修好，進 verify 重驗嗎？\n\n做了什麼：把 webpush 私鑰檔改成建立暫存檔時就帶 0o600，並補了一個測試。\n結果：webpush 與 registry 相關測試 139 過、0 掛；私鑰不再有先寫後改權限的空窗。\n要你決定：要進 verify 重驗這一列，還是先暫停。\n還沒驗過或有風險：新測試只在 POSIX 跑，這台 Windows 上被 skip，沒親眼看過紅綠；tests/sources-doc.test.js 因鄰座未列入的頁面而紅，不是本輪造成；沒有另派 reviewer。": "Go to Verify (Recommended)"
  }
}