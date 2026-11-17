{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，10 個 .ts 測試是本任務造成的，退回 build 嗎？\n\n做了什麼：我逐項比對計畫開始前的提交判斷 37 個失敗誰造成，並用 fixer 修了兩個 docs 頁。\n結果：10 個 station-ui .test.ts 與頁數、lifetime 兩項是本任務造成，後兩項已修；其餘為先前已紅或舊頁刪除排隊中。\n要你決定：是否退回 build 讓 node --test 不再撿起 .test.ts，並補手機 /phone/attach 與 Composer 送出被拒不清空輸入。\n還沒驗過或有風險：我沒派 adversary，也沒有重現 2800；app.js、app.css 仍未提交，276 個舊頁刪除仍排隊。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "讓 node --test 不再撿起 vitest 的 .test.ts，並補手機 /phone/attach 與 Composer 被拒不清空輸入。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 Verify，補跑 adversary 與重現 2800，再決定。"
        },
        {
          "label": "Go to Land",
          "description": "帶著 10 個 .ts 紅進 land；land 要求整套綠，會被擋下。"
        },
        {
          "label": "暫停",
          "description": "先停，由你看過歸因再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : TODO 全表盤點，10 個 .ts 測試是本任務造成的，退回 build 嗎？\n\n做了什麼：我逐項比對計畫開始前的提交判斷 37 個失敗誰造成，並用 fixer 修了兩個 docs 頁。\n結果：10 個 station-ui .test.ts 與頁數、lifetime 兩項是本任務造成，後兩項已修；其餘為先前已紅或舊頁刪除排隊中。\n要你決定：是否退回 build 讓 node --test 不再撿起 .test.ts，並補手機 /phone/attach 與 Composer 送出被拒不清空輸入。\n還沒驗過或有風險：我沒派 adversary，也沒有重現 2800；app.js、app.css 仍未提交，276 個舊頁刪除仍排隊。": "Back to Build (Recommended)"
  }
}