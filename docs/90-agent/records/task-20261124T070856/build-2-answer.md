{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : worktree gc，五個問題都修了，要進 verify 嗎？\n\n做了什麼：修了 verify 確認的五點：暫存樹加入沒人在用的條件、判斷分支是否已併入時加比對增刪行、registered() 接上 real、補會變紅的測試、orient 出錯會印提示。\n結果：相關測試 220 通過 0 失敗，各新測試都用破壞驗證會變紅；reviewer 審出的文件舊句與缺少刪行測試也已補上。\n要你決定：是否進 verify 重新驗證，或留在 build 再看。\n還沒驗過或有風險：判斷分支是否已併入時只比行集合，重複既有行的 amend 仍會漏；macOS 與 8.3 短檔名沒檢查；這輪沒重跑完整 fast suite。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重跑 fast suite、docs-check 與對抗審查，確認這五點真的被修掉；修改在 worktree 裡，由 commit 檔提交後才會進分支。"
        },
        {
          "label": "Stay in Build",
          "description": "再留在 build，例如要先改掉行集合比較的限制；目前它是已記錄的接受限制。"
        },
        {
          "label": "暫停",
          "description": "停在 build；改動在 implementer 的 worktree，尚未提交，commit 檔已備好。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : worktree gc，五個問題都修了，要進 verify 嗎？\n\n做了什麼：修了 verify 確認的五點：暫存樹加入沒人在用的條件、判斷分支是否已併入時加比對增刪行、registered() 接上 real、補會變紅的測試、orient 出錯會印提示。\n結果：相關測試 220 通過 0 失敗，各新測試都用破壞驗證會變紅；reviewer 審出的文件舊句與缺少刪行測試也已補上。\n要你決定：是否進 verify 重新驗證，或留在 build 再看。\n還沒驗過或有風險：判斷分支是否已併入時只比行集合，重複既有行的 amend 仍會漏；macOS 與 8.3 短檔名沒檢查；這輪沒重跑完整 fast suite。": "Go to Verify (Recommended)"
  }
}