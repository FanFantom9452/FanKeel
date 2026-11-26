{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 圖真實測試四問題，兩項退回修正做完了，要回 verify 嗎？\n\n做了什麼：我派了 1 個 fixer 與 1 個 opus implementer：改了設計檔第 5 行的 upstream 路徑，並加了帶 gate.board 的 render fixture，兩個頁面都拍了。\n結果：source 測試新的失敗已消失，只剩舊的 scripts/why.js 失敗；桌面寬度的 11 組總覽寬 723px，沒有破版。\n要你決定：你要決定現在回 verify，還是先處理手機 412 寬時板子被 pane 裁掉右側的問題。\n還沒驗過或有風險：這輪沒派 reviewer 與 render reviewer；板子是 fixture 檔而不是 gateboard.js 產生的；412 寬首屏看不到整張總覽；pele 失敗仍然靜默。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 verify 重跑快速測試與 render；source 新失敗已消，412 寬被裁的問題交給 verify 的 render reviewer 判。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理 412 寬時板子被 pane 裁掉右側、首屏看不到整張總覽的問題。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，之後回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 圖真實測試四問題，兩項退回修正做完了，要回 verify 嗎？\n\n做了什麼：我派了 1 個 fixer 與 1 個 opus implementer：改了設計檔第 5 行的 upstream 路徑，並加了帶 gate.board 的 render fixture，兩個頁面都拍了。\n結果：source 測試新的失敗已消失，只剩舊的 scripts/why.js 失敗；桌面寬度的 11 組總覽寬 723px，沒有破版。\n要你決定：你要決定現在回 verify，還是先處理手機 412 寬時板子被 pane 裁掉右側的問題。\n還沒驗過或有風險：這輪沒派 reviewer 與 render reviewer；板子是 fixture 檔而不是 gateboard.js 產生的；412 寬首屏看不到整張總覽；pele 失敗仍然靜默。": "Go to Verify (Recommended)"
  }
}