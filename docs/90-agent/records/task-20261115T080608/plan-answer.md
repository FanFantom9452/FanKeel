{
  "questions": [
    {
      "header": "Plan→Build",
      "options": [
        {
          "description": "開始 build，之後每站自動選 Recommended；推送、刪檔、合併會排進收工清單。這份計畫沒有列 Delete 路徑。",
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
        },
        {
          "description": "開始 build，但 verify、audit、land 的每個 gate 仍會停下來問你。",
          "label": "Go to Build — 每站照問"
        },
        {
          "description": "留在 plan 改分組或 task，例如把 F 組第三個 task 由 sonnet 改回 opus。",
          "label": "Stay in Plan"
        },
        {
          "description": "停在這裡；索引、八份組計畫與這份報告都已存好，回來後從 plan 的 gate 接著做。",
          "label": "暫停 Plan"
        }
      ],
      "question": "Plan -> Build | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意照八組 19 個 task 進 build 嗎？"
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意照八組 19 個 task 進 build 嗎？": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}