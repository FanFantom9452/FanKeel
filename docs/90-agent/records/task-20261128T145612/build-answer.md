{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 三段驗收，build 已完成，要進 verify 嗎？\n\n做了什麼：八組計畫的程式、測試與 76 條 TODO 條目都改完並審查過，最後修掉自己造成的五個紅測試。\n結果：快測試 8424 過、1 失敗，那一個是別的任務留下的 source.test；ledger 只有 A 到 D 組記了完成，E、F、G 因為 task-check 沒有基準而記不進去。\n要你決定：是否進 verify；E、F、G 的 complete 要等收工時刪 task-check.json 重跑基準後補記。\n還沒驗過或有風險：Pane 詳情的 render 審查回 fix 未處理、很多驗收只是弱證明、source.test 紅燈不是這次造成。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "快測試只剩 source.test 一個別人的紅；E、F、G 的 complete 排進收工清單，verify 會逐條檢查驗收與 Pane 詳情。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再處理 Pane render 的 fix 與弱證明，但不能刪 task-check.json，complete 仍記不進去。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你決定是否放行刪除 task-check.json 後再補記 ledger。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 三段驗收，build 已完成，要進 verify 嗎？\n\n做了什麼：八組計畫的程式、測試與 76 條 TODO 條目都改完並審查過，最後修掉自己造成的五個紅測試。\n結果：快測試 8424 過、1 失敗，那一個是別的任務留下的 source.test；ledger 只有 A 到 D 組記了完成，E、F、G 因為 task-check 沒有基準而記不進去。\n要你決定：是否進 verify；E、F、G 的 complete 要等收工時刪 task-check.json 重跑基準後補記。\n還沒驗過或有風險：Pane 詳情的 render 審查回 fix 未處理、很多驗收只是弱證明、source.test 紅燈不是這次造成。": "Go to Verify (Recommended)"
  }
}