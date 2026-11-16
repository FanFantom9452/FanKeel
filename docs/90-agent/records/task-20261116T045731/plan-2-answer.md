{
  "questions": [
    {
      "header": "Plan→Build",
      "options": [
        {
          "description": "核准 plan 並開始 build，之後每一站都自動選 Recommended，不再停下來問；三個 task 會一次派出，都用 opus、high。",
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
        },
        {
          "description": "核准 plan 並開始 build，但之後每一站的 gate 還是照常停下來問你。",
          "label": "Go to Build — 每站照問"
        },
        {
          "description": "plan 要改時選這個，例如不想動 scripts/await.js，或要拿掉判官那段，只做三個站。",
          "label": "Stay in Plan"
        },
        {
          "description": "停在 plan。plan 已經 commit，回來後從 build 接著做。",
          "label": "暫停 Plan"
        }
      ],
      "question": "Plan -> Build | fankeel : dispatch.workflow，照這份三個 task 的 plan 進 build 嗎？"
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : dispatch.workflow，照這份三個 task 的 plan 進 build 嗎？": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}