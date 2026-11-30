{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 修正都成立，進 Land 嗎？\n\n做了什麼：我在 worktree 驗了第二輪 build 的三處修正，跑了整套 fast suite 和 docs-check。\n結果：8637 項通過，1 項在高負載下失敗，單獨重跑通過；docs-check 沒有這次改動造成的新問題。\n要你決定：要進 Land，還是留在 Verify。\n還沒驗過或有風險：真實 SessionEnd 後子行程是否存活、Desktop 刪除行為都沒驗；這一輪也沒派 adversary。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "三處修正都成立，suite 唯一的失敗單獨重跑就過；進 Land 會跑完整測試再合併。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，自己再重跑 fixture-start 測試或補派 adversary。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 修正都成立，進 Land 嗎？\n\n做了什麼：我在 worktree 驗了第二輪 build 的三處修正，跑了整套 fast suite 和 docs-check。\n結果：8637 項通過，1 項在高負載下失敗，單獨重跑通過；docs-check 沒有這次改動造成的新問題。\n要你決定：要進 Land，還是留在 Verify。\n還沒驗過或有風險：真實 SessionEnd 後子行程是否存活、Desktop 刪除行為都沒驗；這一輪也沒派 adversary。": "Go to Land (Recommended)"
  }
}