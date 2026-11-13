{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : neighbour waiter，要進入驗證嗎？\n\n做了什麼：三項任務全部完成並通過逐項審查，收尾再做整枝審查、快速套件與 docs-check，修掉七項發現中確認的五項。\n結果：快速套件 8241 通過、0 失敗；因為三項功能都有測試，所以 wait.js --for、持有者看見等待者、land 紅燈等待都已能運作。\n要你決定：是否進入 Verify，驗證整枝變更。\n還沒驗過或有風險：等待者尚未顯示於 station 頁與等待者自己的提示；渲染測試未設 FANKEEL_BROWSER；收尾修正後的樹只跑過相關測試與一次全套件前的狀態。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "三項任務完成、快速套件全綠、整枝審查已處理；進入驗證會再以對抗審查與變異測試檢查。"
        },
        {
          "label": "Stay in Build",
          "description": "再補等待者在 station 頁與等待者自身提示的顯示，這是設計沒要求的選項。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接手 Verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : neighbour waiter，要進入驗證嗎？\n\n做了什麼：三項任務全部完成並通過逐項審查，收尾再做整枝審查、快速套件與 docs-check，修掉七項發現中確認的五項。\n結果：快速套件 8241 通過、0 失敗；因為三項功能都有測試，所以 wait.js --for、持有者看見等待者、land 紅燈等待都已能運作。\n要你決定：是否進入 Verify，驗證整枝變更。\n還沒驗過或有風險：等待者尚未顯示於 station 頁與等待者自己的提示；渲染測試未設 FANKEEL_BROWSER；收尾修正後的樹只跑過相關測試與一次全套件前的狀態。": "Go to Verify (Recommended)"
  }
}