{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，m-away-long 有溢出，要進 Land 嗎？\n\n做了什麼：我跑了 fast 套件、docs-check，也派 1 個 sonnet render reviewer 拍了 m-away 與 m-away-long。\n結果：兩格都拍到了，但 m-away-long 有橫向溢出，列間距只有 4px，所以 render 判決是 fix，G 仍是 0 of 3。\n要你決定：要回 Build 修溢出與間距，還是接受這些 polish 問題帶著進 Land。\n還沒驗過或有風險：沒派 adversary，20 個 render 格子的選擇器失效未處理，兩個核可的刪除仍沒做，m-away 總覽的 404 是 fixture 缺口或真 bug 還沒判斷。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；溢出、4px 間距與 404 記成 TODO，G 保持 0 of 3，兩個刪除與 prose.style 留在收工清單。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build；在 Mobile.css:82 加 overflow-wrap、處理 m-row 間距與 404，再重拍 m-away 兩格才能記 G 完成。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify；先決定要不要補派 adversary 或 --stress 再往下走。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，已提交的內容保留，你想好再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，m-away-long 有溢出，要進 Land 嗎？\n\n做了什麼：我跑了 fast 套件、docs-check，也派 1 個 sonnet render reviewer 拍了 m-away 與 m-away-long。\n結果：兩格都拍到了，但 m-away-long 有橫向溢出，列間距只有 4px，所以 render 判決是 fix，G 仍是 0 of 3。\n要你決定：要回 Build 修溢出與間距，還是接受這些 polish 問題帶著進 Land。\n還沒驗過或有風險：沒派 adversary，20 個 render 格子的選擇器失效未處理，兩個核可的刪除仍沒做，m-away 總覽的 404 是 fixture 缺口或真 bug 還沒判斷。": "Go to Land (Recommended)"
  }
}