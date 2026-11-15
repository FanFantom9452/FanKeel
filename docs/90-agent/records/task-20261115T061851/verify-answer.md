{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，對手找到兩個已確認缺口，怎麼走？\n\n做了什麼：我跑了 fast suite（8569 過 3 敗）、docs-check、用 Chrome 拍了 station 說明頁兩個鑽入圖的格子，並請對手審查員與另一位 opus 覆核。我也用 git 重數 Trovara 分支，修了報告第 10 行。\n結果：兩格鑽入圖都正常；Trovara 的 99 是 87 本地加 12 遠端，報告已更正；三條紅燈都不是這次造成的。\n要你決定：要不要先回 build 補兩個已確認的缺口（todo 按鈕的「開啟中…」、stall 標記的測試），再 land。\n還沒驗過或有風險：Desktop 實機滑過、按下與六個 tab 我沒驗，要使用者親手點；按下後移出再放開的底色、rejected.js 讀不到 stdin 兩項只是疑似；Trovara 報告裡「分支沒清」的原因仍是推測。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "直接 land：兩個已確認缺口、三條紅燈與 Desktop 實機未驗都帶上線。Trovara 修正已提交。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補兩條：todo 按鈕也走 pressStation（否則終端與 Desktop 不同），與 stall 標記的測試；補完再回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你在真 Desktop 點完滑過、按下與六個 tab 再決定。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 verify 接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，對手找到兩個已確認缺口，怎麼走？\n\n做了什麼：我跑了 fast suite（8569 過 3 敗）、docs-check、用 Chrome 拍了 station 說明頁兩個鑽入圖的格子，並請對手審查員與另一位 opus 覆核。我也用 git 重數 Trovara 分支，修了報告第 10 行。\n結果：兩格鑽入圖都正常；Trovara 的 99 是 87 本地加 12 遠端，報告已更正；三條紅燈都不是這次造成的。\n要你決定：要不要先回 build 補兩個已確認的缺口（todo 按鈕的「開啟中…」、stall 標記的測試），再 land。\n還沒驗過或有風險：Desktop 實機滑過、按下與六個 tab 我沒驗，要使用者親手點；按下後移出再放開的底色、rejected.js 讀不到 stdin 兩項只是疑似；Trovara 報告裡「分支沒清」的原因仍是推測。": "Back to Build (Recommended)"
  }
}