{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 入口避讓，照 bounded 進 design，patrol 撞到被拿走的 id 怎麼辦？\n\n做了什麼：我讀了 orient、task.js start 和 live 判斷的程式，確認目前沒有避讓機制。\n結果：零件都在：orient 已有 live 名單，task.js 已有找活鄰居的函式，所以只要接起來，照 bounded 走。\n要你決定：你要決定 patrol 遇到部分 Ready 被鄰居拿走時，是跳過那些 id，還是整個拒絕。\n還沒驗過或有風險：live 判斷在讀不到時當作活著，所以設定目錄讀不到時，orient 會把所有被登記的 id 都標成別人在做。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：只改 orient 的 TODO 區塊、start --todo、INIT 規則和 skill 一句，不動 station。patrol 跳過被拿走的 id，只拿剩下的。"
        },
        {
          "label": "Stay in Survey",
          "description": "改成 patrol 只要有一個 id 被拿走就整個拒絕，或要把 station、手機 TODO 頁也加 live 標記；我重寫 survey 再問。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改；之後回來從 design 開始。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 入口避讓，照 bounded 進 design，patrol 撞到被拿走的 id 怎麼辦？\n\n做了什麼：我讀了 orient、task.js start 和 live 判斷的程式，確認目前沒有避讓機制。\n結果：零件都在：orient 已有 live 名單，task.js 已有找活鄰居的函式，所以只要接起來，照 bounded 走。\n要你決定：你要決定 patrol 遇到部分 Ready 被鄰居拿走時，是跳過那些 id，還是整個拒絕。\n還沒驗過或有風險：live 判斷在讀不到時當作活著，所以設定目錄讀不到時，orient 會把所有被登記的 id 都標成別人在做。": "Go to Design (Recommended)"
  }
}