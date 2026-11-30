{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 盤點分段注入與工作卡，第 5 輪修完了，要進 Verify 嗎？\n\n做了什麼：我改了 pm-gate-render-rows 的 ready 選擇器。我也改了 scrollTo 的還原方式。四個延後的小問題合成一條 TODO。\n結果：兩個被改的測試都過。fast suite 在 main 上有 6 個失敗，4 個單獨重跑通過，另外 2 個查不到名稱。\n要你決定：是否進 Verify，由它重跑 fast suite，並查出那 2 個沒名稱的失敗。\n還沒驗過或有風險：fast suite 跑在 main 而非 worktree，有 2 個失敗沒認出來。sel?.id 不存在，沒修。TODO 檔尚未提交。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，由它在 worktree 重跑 fast suite，順便查出那 2 個沒認出名稱的失敗。頁面沒有變動，不需要新的 render ship。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先自己查出 fast suite 那 2 個沒名稱的失敗，再決定要不要進 Verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要進 Verify 還是回 Build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 盤點分段注入與工作卡，第 5 輪修完了，要進 Verify 嗎？\n\n做了什麼：我改了 pm-gate-render-rows 的 ready 選擇器。我也改了 scrollTo 的還原方式。四個延後的小問題合成一條 TODO。\n結果：兩個被改的測試都過。fast suite 在 main 上有 6 個失敗，4 個單獨重跑通過，另外 2 個查不到名稱。\n要你決定：是否進 Verify，由它重跑 fast suite，並查出那 2 個沒名稱的失敗。\n還沒驗過或有風險：fast suite 跑在 main 而非 worktree，有 2 個失敗沒認出來。sel?.id 不存在，沒修。TODO 檔尚未提交。": "Go to Verify (Recommended)"
  }
}