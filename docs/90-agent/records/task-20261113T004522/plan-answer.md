{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : TODO 條目改寫，照這份 20 個任務的 plan 進 build？",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核可 plan，開始 build。之後 verify、audit、land 都自動選 Recommended，只有硬停才問你。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核可 plan，開始 build，之後每一站的關卡都照常問你。適合想一條條看 37 條改寫結果的時候。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 修改。可以重寫某幾條的標題或說明，也可以讓 todo-check 的新 error 只在這個 repo 生效，或順便改 todo.js migrate，避免其他專案升級後滿是紅字。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，plan 已經 commit 進 worktree。回來後在 plan 關卡決定要不要進 build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : TODO 條目改寫，照這份 20 個任務的 plan 進 build？": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}