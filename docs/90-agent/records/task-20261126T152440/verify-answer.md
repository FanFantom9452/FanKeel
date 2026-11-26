{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 入口避讓驗完，兩列被打掉，進 land 嗎？\n\n做了什麼：我跑了 worktree 內的完整 fast suite、docs-check，並派一位 adversary 審查 todoholders 這次的範圍。\n結果：7951 個測試過 7940、紅 2；一條是別任務漏列 card.md（main 也紅），一條是連接埠逾時測試，都不在本次改動內。\n要你決定：你要決定直接進 land，還是先回 build 修 adversary 打掉的兩列。\n還沒驗過或有風險：task.js:680 在 --claude-dir 與環境變數不同時，start 可能不拒絕 orient 標在做的 id；拒絕不開 worktree 的測試缺正向對照；連接埠測試沒在 main 重跑。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；兩列都是邊角（--claude-dir 與環境變數不同、測試缺對照），主要路徑已測過，可當 TODO 留下。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 把 task.js:680 改成 claudeDir(opts)，並補 --force 會開 worktree 的對照斷言，再回 verify。"
        },
        {
          "label": "暫停 Verify",
          "description": "什麼都不動；next 設成：回來從 verify gate 決定進 land 或回 build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 入口避讓驗完，兩列被打掉，進 land 嗎？\n\n做了什麼：我跑了 worktree 內的完整 fast suite、docs-check，並派一位 adversary 審查 todoholders 這次的範圍。\n結果：7951 個測試過 7940、紅 2；一條是別任務漏列 card.md（main 也紅），一條是連接埠逾時測試，都不在本次改動內。\n要你決定：你要決定直接進 land，還是先回 build 修 adversary 打掉的兩列。\n還沒驗過或有風險：task.js:680 在 --claude-dir 與環境變數不同時，start 可能不拒絕 orient 標在做的 id；拒絕不開 worktree 的測試缺正向對照；連接埠測試沒在 main 重跑。": "Go to Land (Recommended)"
  }
}