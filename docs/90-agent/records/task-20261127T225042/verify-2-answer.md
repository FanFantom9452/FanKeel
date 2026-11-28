{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : PM 視角 station，驗證都成立，是否進 audit？\n\n做了什麼：我跑了快速測試與兩個 pm 測試檔，在副本上刪掉 thread.js:111 看測試轉紅，並看了三張 render 截圖。\n結果：R17、:111、兩處靜默 catch、去批准已送出與全文展開四項都成立；快速測試 8377 通過，兩個失敗單獨重跑都過。\n要你決定：是否進 audit。\n還沒驗過或有風險：CSS 突變沒有重跑（突變器 worktree 缺這個分支的檔案），adversary 沒派；land 時 render.json 等三個檔案會與 main 衝突。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：R17、thread.js:111、兩處 catch 與兩列 render 都驗過成立；CSS 突變沒重跑、adversary 沒派，是已知缺口。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify 補派 adversary 與 CSS 突變；不改程式，只多花一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : PM 視角 station，驗證都成立，是否進 audit？\n\n做了什麼：我跑了快速測試與兩個 pm 測試檔，在副本上刪掉 thread.js:111 看測試轉紅，並看了三張 render 截圖。\n結果：R17、:111、兩處靜默 catch、去批准已送出與全文展開四項都成立；快速測試 8377 通過，兩個失敗單獨重跑都過。\n要你決定：是否進 audit。\n還沒驗過或有風險：CSS 突變沒有重跑（突變器 worktree 缺這個分支的檔案），adversary 沒派；land 時 render.json 等三個檔案會與 main 衝突。": "Go to Audit (Recommended)"
  }
}