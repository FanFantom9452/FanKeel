{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，三項退回都修好了，進 Verify 嗎？\n\n做了什麼：我修了 node --test 撿起 vitest 測試的問題、補上手機接手按鈕、讓被拒的送出保留輸入，並重跑套件與 render 審查。\n結果：快速套件 8859 通過、26 失敗；其中被拒刪除造成的測試要等 276 個舊檔刪除才會綠，另有幾項先前就紅，land 與 todo-check 共 4 項我沒歸因。\n要你決定：是否帶著這份清單進 Verify，由 Verify 去歸因 land、todo-check 的 4 項並判斷舊頁刪除如何執行。\n還沒驗過或有風險：assets/station-v2/app.js、app.css 仍未提交，276 個舊頁刪除仍排隊，land.test.js 與 todo-check 的 4 個紅沒有歸因，adversary 還沒跑。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "快速套件 26 個紅，一半是被拒刪除排隊中，進 Verify 歸因 land 與 todo-check 的 4 項並補 adversary。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先自己對照 base 查 land.test.js 的 3 個 clean 與 todo-check 的 1 項。"
        },
        {
          "label": "暫停",
          "description": "先停，由你看過清單與 render 判定再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，三項退回都修好了，進 Verify 嗎？\n\n做了什麼：我修了 node --test 撿起 vitest 測試的問題、補上手機接手按鈕、讓被拒的送出保留輸入，並重跑套件與 render 審查。\n結果：快速套件 8859 通過、26 失敗；其中被拒刪除造成的測試要等 276 個舊檔刪除才會綠，另有幾項先前就紅，land 與 todo-check 共 4 項我沒歸因。\n要你決定：是否帶著這份清單進 Verify，由 Verify 去歸因 land、todo-check 的 4 項並判斷舊頁刪除如何執行。\n還沒驗過或有風險：assets/station-v2/app.js、app.css 仍未提交，276 個舊頁刪除仍排隊，land.test.js 與 todo-check 的 4 個紅沒有歸因，adversary 還沒跑。": "Go to Verify (Recommended)"
  }
}