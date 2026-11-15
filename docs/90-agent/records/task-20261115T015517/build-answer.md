{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 卡頓取證，是否進入 verify？\n\n做了什麼：卡頓取證的五個群組都已建好並提交，我跑了 fast suite，另外修掉第一輪紅燈的四個原因。\n結果：suite 為 8534 通過、1 條失敗；那一條 land 測試單獨重跑通過，最後一個 commit 是 commit 727313ad3。\n要你決定：要不要進入 verify，讓對抗式審查與逐項驗證接手檢查。\n還沒驗過或有風險：conhost --headless 沒有實際執行；launchctl、systemctl、crontab 的錯誤文字沒在 Windows 以外驗證；B 組第二輪修正沒有再審查；@slow 測試留到 land。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "五個群組都已提交，fast suite 綠燈（一條 land 測試重跑後通過）；verify 會逐項驗證並檢查 B 組未驗證的項目。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再補審 B 組第二輪修正，或處理 land 測試在其他程序干擾下的紅燈；代價是 verify 延後。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，所有提交保留在這個任務的分支，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 卡頓取證，是否進入 verify？\n\n做了什麼：卡頓取證的五個群組都已建好並提交，我跑了 fast suite，另外修掉第一輪紅燈的四個原因。\n結果：suite 為 8534 通過、1 條失敗；那一條 land 測試單獨重跑通過，最後一個 commit 是 commit 727313ad3。\n要你決定：要不要進入 verify，讓對抗式審查與逐項驗證接手檢查。\n還沒驗過或有風險：conhost --headless 沒有實際執行；launchctl、systemctl、crontab 的錯誤文字沒在 Windows 以外驗證；B 組第二輪修正沒有再審查；@slow 測試留到 land。": "Go to Verify (Recommended)"
  }
}