{
  "questions": [
    {
      "header": "Plan→Build",
      "options": [
        {
          "description": "核准計畫並開始 build。之後每一站都直接走 Recommended，不再停下來問；reg 和 wait-commit 兩組先同時跑。",
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
        },
        {
          "description": "核准計畫並開始 build，但之後每一站的 gate 照常停下來問你。",
          "label": "Go to Build — 每站照問"
        },
        {
          "description": "留在 plan 改計畫，例如讓第三方 session 的 commit 也能叫醒等待者，或調整分組。",
          "label": "Stay in Plan"
        },
        {
          "description": "停在 plan，next 會設為「plan 待核准後進 build」。",
          "label": "暫停 Plan"
        }
      ],
      "question": "Plan -> Build | fankeel : 鄰座等待通知，核准這 10 個任務開始 build？"
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 鄰座等待通知，核准這 10 個任務開始 build？": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}