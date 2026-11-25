{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Pane TODO 分頁與入口 lint 做完了，進 verify 嗎？\n\n做了什麼：我把三組六個 task 全部做完：plan lint 現在會查流程表入口，Pane 的 notes 分頁換成 TODO 分頁並能讀 survey 報告。\n結果：每個 task 都有審查，render reviewer 三輪後判定 ship；fast suite 7719 過，剩 3 個紅加 sources-doc 一個紅，都來自旁邊 session 的文件。\n要你決定：要不要進 verify 驗證，交棒後照 Recommended 走。\n還沒驗過或有風險：沒有對 live 的 Pane 跑過；那四個紅沒有在 base 上重跑證明不是這次造成；mockup 其餘畫面留在 TODO 條目「Pane TODO｜其餘畫面沒畫」。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "六個 task 都過審查與 render，交給 verify 逐列驗證；四個旁邊 session 造成的紅會在那站再看一次。"
        },
        {
          "label": "Stay in Build",
          "description": "沒有待決的事；想再補 Pane TODO 其餘畫面或重跑 base 比對時選這個。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build，next 設成「進 verify，先看四個旁邊 session 的紅」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Pane TODO 分頁與入口 lint 做完了，進 verify 嗎？\n\n做了什麼：我把三組六個 task 全部做完：plan lint 現在會查流程表入口，Pane 的 notes 分頁換成 TODO 分頁並能讀 survey 報告。\n結果：每個 task 都有審查，render reviewer 三輪後判定 ship；fast suite 7719 過，剩 3 個紅加 sources-doc 一個紅，都來自旁邊 session 的文件。\n要你決定：要不要進 verify 驗證，交棒後照 Recommended 走。\n還沒驗過或有風險：沒有對 live 的 Pane 跑過；那四個紅沒有在 base 上重跑證明不是這次造成；mockup 其餘畫面留在 TODO 條目「Pane TODO｜其餘畫面沒畫」。": "Go to Verify (Recommended)"
  }
}