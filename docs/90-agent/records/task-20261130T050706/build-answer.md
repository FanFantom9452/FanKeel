{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 自動打包已做完並通過相關測試，進驗證嗎？\n\n做了什麼：我做完設計檔案表的六列：背景打包的指令、啟動它的 autopack.js、四個停下點、SessionEnd、land 說明和測試，並修正審查找到的三個問題。\n結果：相關測試全綠；停下或關掉 session 時會在背景打包，每個 session 只留最新一包。\n要你決定：你要決定是否進 verify，由 verify 在 commit 後跑完整測試並實測 SessionEnd。\n還沒驗過或有風險：因為改動還沒 commit，所以完整 fast suite 還沒跑；sources-doc 測試在主樹也紅；Desktop 刪 session 是否觸發 SessionEnd 沒驗證。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進驗證：commit 後跑完整 suite，並實測 SessionEnd 與背景行程。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，再補測試或調整實作。"
        },
        {
          "label": "暫停 Build",
          "description": "任務停在 build，下次接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 自動打包已做完並通過相關測試，進驗證嗎？\n\n做了什麼：我做完設計檔案表的六列：背景打包的指令、啟動它的 autopack.js、四個停下點、SessionEnd、land 說明和測試，並修正審查找到的三個問題。\n結果：相關測試全綠；停下或關掉 session 時會在背景打包，每個 session 只留最新一包。\n要你決定：你要決定是否進 verify，由 verify 在 commit 後跑完整測試並實測 SessionEnd。\n還沒驗過或有風險：因為改動還沒 commit，所以完整 fast suite 還沒跑；sources-doc 測試在主樹也紅；Desktop 刪 session 是否觸發 SessionEnd 沒驗證。": "Go to Verify (Recommended)"
  }
}