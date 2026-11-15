{
  "questions": [
    {
      "header": "Plan→Build",
      "options": [
        {
          "description": "核准計畫並開始 build：A、C、D 三組同時做，B 等 A 完成；之後每站都自動選 Recommended，不再停下來問。",
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
        },
        {
          "description": "核准計畫並開始 build，但 build、verify、land 每一站結束時仍停下來問你。",
          "label": "Go to Build — 每站照問"
        },
        {
          "description": "留在 plan 改計畫，例如調整分組、拿掉某一項，或改某個 task 派的模型。",
          "label": "Stay in Plan"
        },
        {
          "description": "停在 plan，四份組計畫都已寫好，下次從 build 接著做。",
          "label": "暫停 Plan"
        }
      ],
      "question": "Plan -> Build | fankeel : TODO 全表盤點：Ready 五項，照四組十個 task 開始 build 嗎？"
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : TODO 全表盤點：Ready 五項，照四組十個 task 開始 build 嗎？": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}