{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點 11-26，24 個 task 做完，進 verify 嗎？\n\n做了什麼：我把 11 組、26 個 task 裡的 24 個做完並各由 reviewer 看過，推播、卡片、guard、bench 等都已 commit。\n結果：fast suite 7947 過、216 掛，其中絕大部分是鄰座 session 還沒提交的檔案；屬於本輪、還紅的只剩 docs/README.md 頁數那一條測試。\n要你決定：你要決定進 verify。另外有一組重複段落沒判，要你點頭它是不是故意保留。\n還沒驗過或有風險：Web Push 只用假的權限和推播管理器走過，真的鎖屏 iPhone 收到問題與 Pane TODO 分頁重開確認，都是你自己的手。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗這 24 個 task。README 頁數那條紅測試和兩個你自己的手（重開看 Pane、真機鎖屏收推播）留到 land 與收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先處理 audit.json 裡 design skill 與 implementer 階梯那組沒判的重複段落，或先收掉磁碟上殘留的 worktree。"
        },
        {
          "label": "暫停 Build",
          "description": "停在這裡，所有 commit 都已落地。next 設成：build 完成 24/26，回來從 build gate 接著問。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點 11-26，24 個 task 做完，進 verify 嗎？\n\n做了什麼：我把 11 組、26 個 task 裡的 24 個做完並各由 reviewer 看過，推播、卡片、guard、bench 等都已 commit。\n結果：fast suite 7947 過、216 掛，其中絕大部分是鄰座 session 還沒提交的檔案；屬於本輪、還紅的只剩 docs/README.md 頁數那一條測試。\n要你決定：你要決定進 verify。另外有一組重複段落沒判，要你點頭它是不是故意保留。\n還沒驗過或有風險：Web Push 只用假的權限和推播管理器走過，真的鎖屏 iPhone 收到問題與 Pane TODO 分頁重開確認，都是你自己的手。": "Go to Verify (Recommended)"
  }
}