{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Pane 無站台啟動鈕已做完並審過，進 verify？\n\n做了什麼：做了什麼：我請一個 implementer 實作無站台的啟動鈕，一個 reviewer 審過，兩頁過時文件由 fixer 改掉。\n結果：結果：沒站台時底列是可按的「啟動監控站」，按下顯示「啟動中…」不會重跑，起來後變回「監控站」，失敗寫原因可重按；pane 相關測試 541 過。\n要你決定：要你決定：是否進 verify，以及未用到的舊虛線分支要不要另開 TODO 清掉。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 真機上 node 能不能跑 station.js 沒按過；完整 suite 沒跑成，sources-doc 一個測試掛在別的任務的記錄頁上。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 跑完整 suite 與 docs-check，並檢查 sources-doc 那個非本次造成的掛點。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理舊虛線分支的清理或其他修改。"
        },
        {
          "label": "暫停 Build",
          "description": "先停，next 記成「build 完成待 gate：Pane 啟動站台按鈕」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Pane 無站台啟動鈕已做完並審過，進 verify？\n\n做了什麼：做了什麼：我請一個 implementer 實作無站台的啟動鈕，一個 reviewer 審過，兩頁過時文件由 fixer 改掉。\n結果：結果：沒站台時底列是可按的「啟動監控站」，按下顯示「啟動中…」不會重跑，起來後變回「監控站」，失敗寫原因可重按；pane 相關測試 541 過。\n要你決定：要你決定：是否進 verify，以及未用到的舊虛線分支要不要另開 TODO 清掉。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 真機上 node 能不能跑 station.js 沒按過；完整 suite 沒跑成，sources-doc 一個測試掛在別的任務的記錄頁上。": "Go to Verify (Recommended)"
  }
}