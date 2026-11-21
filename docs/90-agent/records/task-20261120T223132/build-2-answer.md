{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，suite 剩 2 項因刪檔被擋的紅燈，怎麼走？\n\n做了什麼：我修了 8 項紅測試，commit 三個，重跑 fast suite 後剩 2 項。\n結果：suite 是 7439 pass、2 fail，兩項都因為未追蹤的 tiktok-sources.md 還在，刪檔被 hook 擋下。\n要你決定：要帶著這 2 項已知紅燈進 Verify，還是先解除刪檔限制再回來。\n還沒驗過或有風險：因為沒派 reviewer、沒看畫面、I 組沒做、舊頁沒刪，這些仍是缺口。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "剩下 2 項紅燈只因 tiktok-sources.md 刪不掉；進 Verify 重驗，刪檔、I 組、render 審查寫進收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，等你解除刪檔限制後刪 tiktok-sources.md 與 9 個舊頁，再補 I 組。"
        },
        {
          "label": "暫停",
          "description": "先停住，等你決定刪檔與啟動 station 的限制。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，suite 剩 2 項因刪檔被擋的紅燈，怎麼走？\n\n做了什麼：我修了 8 項紅測試，commit 三個，重跑 fast suite 後剩 2 項。\n結果：suite 是 7439 pass、2 fail，兩項都因為未追蹤的 tiktok-sources.md 還在，刪檔被 hook 擋下。\n要你決定：要帶著這 2 項已知紅燈進 Verify，還是先解除刪檔限制再回來。\n還沒驗過或有風險：因為沒派 reviewer、沒看畫面、I 組沒做、舊頁沒刪，這些仍是缺口。": "Go to Verify (Recommended)"
  }
}