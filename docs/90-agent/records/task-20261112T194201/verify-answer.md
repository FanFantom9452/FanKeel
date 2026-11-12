{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著未取得的 mutation 與 render 判定進入 Land 嗎？",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進入 Land：存活的 bench.js:161 與 render、skill-size 上限記入收工清單。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify：目前無法再取得 mutation（需從 HEAD 切 worktree）或 render（需啟動程式），多留也補不了。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build：為 bench.js:161 補測試（存活的 mutation）；會延後 Land。"
        },
        {
          "label": "暫停",
          "description": "暫停：保留現狀，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，帶著未取得的 mutation 與 render 判定進入 Land 嗎？": "Go to Land (Recommended)"
  }
}