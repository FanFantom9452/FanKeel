{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，suite 紅 10 項、I 組與 render 審查未做，要怎麼走？\n\n做了什麼：我跑了 fast suite 與 docs-check，核對了工作樹和舊頁檔案是否還在。\n結果：suite 有 10 項失敗，舊頁 9 個檔還在，I 組與 render 審查沒做。\n要你決定：要回 Build 修紅的測試，還是接受缺口直接進 Land。\n還沒驗過或有風險：因為沒派 verifier 與 adversary，也沒看畫面，B、C、D、E、K 的畫面完全沒有實機證據。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "套件紅 10 項，直接 Land 會帶紅進主線；回 build 修測試並補 I 組。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你解除刪檔與啟動 station 的限制後補拍畫面再驗。"
        },
        {
          "label": "Go to Land",
          "description": "忽略紅燈直接收工；舊頁刪除、I 組、render 審查全進收工清單，land 會跑整份套件並可能在那裡被擋。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，等你解除刪檔與啟動 station 的限制或決定怎麼處理紅燈。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，suite 紅 10 項、I 組與 render 審查未做，要怎麼走？\n\n做了什麼：我跑了 fast suite 與 docs-check，核對了工作樹和舊頁檔案是否還在。\n結果：suite 有 10 項失敗，舊頁 9 個檔還在，I 組與 render 審查沒做。\n要你決定：要回 Build 修紅的測試，還是接受缺口直接進 Land。\n還沒驗過或有風險：因為沒派 verifier 與 adversary，也沒看畫面，B、C、D、E、K 的畫面完全沒有實機證據。": "Back to Build (Recommended)"
  }
}