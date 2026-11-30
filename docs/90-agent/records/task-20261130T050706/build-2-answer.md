{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 三處修正已完成，進驗證嗎？\n\n做了什麼：修了 verify 指出的三處：cmdTask 註解歸位、leave.js 檔頭改寫、autopack 子行程被殺時也會留下 start 記錄，並補了一個測試。\n結果：autopack 與 record-bundle 測試共 23 項全過，新測試在移除 start 行或順序錯時會轉紅。\n要你決定：要回 Verify 再驗一次，還是留在 Build 補跑整套 fast suite。\n還沒驗過或有風險：整套 fast suite 這一輪沒重跑，因為只改註解、log 與一個測試；docs-check 也未跑。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "修正都在，相關測試全過；驗證會重跑整套測試。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先自己補跑 fast suite 再決定。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 三處修正已完成，進驗證嗎？\n\n做了什麼：修了 verify 指出的三處：cmdTask 註解歸位、leave.js 檔頭改寫、autopack 子行程被殺時也會留下 start 記錄，並補了一個測試。\n結果：autopack 與 record-bundle 測試共 23 項全過，新測試在移除 start 行或順序錯時會轉紅。\n要你決定：要回 Verify 再驗一次，還是留在 Build 補跑整套 fast suite。\n還沒驗過或有風險：整套 fast suite 這一輪沒重跑，因為只改註解、log 與一個測試；docs-check 也未跑。": "Go to Verify (Recommended)"
  }
}