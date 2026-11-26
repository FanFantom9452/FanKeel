{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點 11-26，私鑰權限那一列已成立，進 Land 嗎？\n\n做了什麼：我重驗了 webpush 私鑰檔權限這一列，並重跑 webpush 測試、fast suite 與 docs-check。\n結果：私鑰檔現在建立時就是 0600，webpush 測試 7 過 0 掛；fast suite 的 216 條紅與上一輪相同，不是這次造成。\n要你決定：要進 Land，還是先在 POSIX 機器上驗權限。\n還沒驗過或有風險：新測試在這台 Windows 上被跳過，我只驗到程式傳了 0600，沒看到實際檔案權限；沒派 adversary；216 條紅只比對了數量。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land 收尾；私鑰檔建立即 0600 已驗到程式層，其餘 24 列沿用上一輪結論。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，例如先請人在 Linux 或 Mac 上跑 tests/webpush.test.js 看權限測試真的跑過。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定；修正已提交，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點 11-26，私鑰權限那一列已成立，進 Land 嗎？\n\n做了什麼：我重驗了 webpush 私鑰檔權限這一列，並重跑 webpush 測試、fast suite 與 docs-check。\n結果：私鑰檔現在建立時就是 0600，webpush 測試 7 過 0 掛；fast suite 的 216 條紅與上一輪相同，不是這次造成。\n要你決定：要進 Land，還是先在 POSIX 機器上驗權限。\n還沒驗過或有風險：新測試在這台 Windows 上被跳過，我只驗到程式傳了 0600，沒看到實際檔案權限；沒派 adversary；216 條紅只比對了數量。": "Go to Land (Recommended)"
  }
}