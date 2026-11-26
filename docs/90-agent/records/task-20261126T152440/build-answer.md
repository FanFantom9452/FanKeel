{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 入口避讓做完，進 verify 嗎？\n\n做了什麼：我做完了 orient 標記、start 拒絕和共用的 todoHolders，三位 reviewer 的 7 條 finding 一輪修完。\n結果：orient 會把別的 live session 拿走的 TODO 標 在做 並不 offer，start --todo 撞到時一行列完並拒絕，--force 放行；相關測試 160 過 1 紅。\n要你決定：你要決定照這個結果進 verify，還是留在 build 再處理。\n還沒驗過或有風險：完整 fast suite 沒跑成；sources-doc 測試紅，原因是別的任務漏列 card.md；Desktop 和 CLI 混跑沒試過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 跑完整 suite 和對抗審查；sources-doc 那條紅是另一個任務造成的，verify 會再看。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補完整 fast suite 或補 mutation 驗證，我做完再問。"
        },
        {
          "label": "暫停 Build",
          "description": "什麼都不動；next 設成：回來從 build gate 繼續入口避讓。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 入口避讓做完，進 verify 嗎？\n\n做了什麼：我做完了 orient 標記、start 拒絕和共用的 todoHolders，三位 reviewer 的 7 條 finding 一輪修完。\n結果：orient 會把別的 live session 拿走的 TODO 標 在做 並不 offer，start --todo 撞到時一行列完並拒絕，--force 放行；相關測試 160 過 1 紅。\n要你決定：你要決定照這個結果進 verify，還是留在 build 再處理。\n還沒驗過或有風險：完整 fast suite 沒跑成；sources-doc 測試紅，原因是別的任務漏列 card.md；Desktop 和 CLI 混跑沒試過。": "Go to Verify (Recommended)"
  }
}