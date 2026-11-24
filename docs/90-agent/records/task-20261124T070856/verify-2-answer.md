{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : worktree gc，第二輪驗證通過，要進 audit 嗎？\n\n做了什麼：重跑 fast suite、docs-check，並派一個對抗審查檢查五個修正，包含已接受的行集合限制。\n結果：fast suite 7555 通過 0 失敗；五個修正都成立；對抗審查只找到 scanners.md 兩句文件說錯，已由 fixer 改好。\n要你決定：是否進 audit。\n還沒驗過或有風險：新測試沒有重做破壞，只靠讀測試判斷；macOS 與 Windows 8.3 短檔名沒檢查；跑的是 --fast，land 才跑完整版。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；scanners.md 兩句修正會先由 commit 檔提交，其餘沒有待辦。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，例如要先對新測試做破壞驗證；目前只靠讀測試判斷。"
        },
        {
          "label": "暫停",
          "description": "停在 verify；scanners.md 的修改在 worktree，等 commit 檔提交。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : worktree gc，第二輪驗證通過，要進 audit 嗎？\n\n做了什麼：重跑 fast suite、docs-check，並派一個對抗審查檢查五個修正，包含已接受的行集合限制。\n結果：fast suite 7555 通過 0 失敗；五個修正都成立；對抗審查只找到 scanners.md 兩句文件說錯，已由 fixer 改好。\n要你決定：是否進 audit。\n還沒驗過或有風險：新測試沒有重做破壞，只靠讀測試判斷；macOS 與 Windows 8.3 短檔名沒檢查；跑的是 --fast，land 才跑完整版。": "Go to Audit (Recommended)"
  }
}