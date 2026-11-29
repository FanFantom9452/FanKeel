{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : Pane TODO hover 漂移，第二輪驗證過了，要進 Land 嗎？\n\n做了什麼：重跑 plugin validate --strict 與 527 個 pane 測試，並查 users.md 第 34、35 行為什麼報 moved。\n結果：validate --strict 通過，pane 測試 526 過、0 失敗、1 skip；users.md 的行號引用錯在這次改動之前。\n要你決定：是否現在進 Land；users.md 的舊引用要不要另開一個 docs 任務。\n還沒驗過或有風險：整個 tests/ 與 suite --fast 沒跑（session 沒登記 suite 項目）；hover 漂移是否真的修好要等使用者桌面量測；這輪沒派 adversary。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "plugin validate --strict 與 pane 測試都過；users.md 第 34、35 行的舊引用留給之後單獨修，不擋這次。"
        },
        {
          "label": "Stay in Verify",
          "description": "先在這站補派 fixer 重寫 users.md 第 34、35 行，再進 Land；這會多一個只動 docs 的 commit。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要不要進 Land。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : Pane TODO hover 漂移，第二輪驗證過了，要進 Land 嗎？\n\n做了什麼：重跑 plugin validate --strict 與 527 個 pane 測試，並查 users.md 第 34、35 行為什麼報 moved。\n結果：validate --strict 通過，pane 測試 526 過、0 失敗、1 skip；users.md 的行號引用錯在這次改動之前。\n要你決定：是否現在進 Land；users.md 的舊引用要不要另開一個 docs 任務。\n還沒驗過或有風險：整個 tests/ 與 suite --fast 沒跑（session 沒登記 suite 項目）；hover 漂移是否真的修好要等使用者桌面量測；這輪沒派 adversary。": "Go to Land (Recommended)"
  }
}