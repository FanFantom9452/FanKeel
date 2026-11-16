{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 帳號記錄，任務 3 render 還是 fix，要進 verify 嗎？\n\n做了什麼：三個任務裡我做完並審查了任務 1 和 2，任務 3 的程式與測試也完成，但 render 審查沒給 ship。\n結果：ledger 顯示 2 of 3；快速測試 7 條紅，其中 3 條在 main 上同樣紅，1 條是我們改的表已還原，另外 3 條我沒逐一比對。\n要你決定：要不要在任務 3 還沒拿到 render ship 的情況下進 verify，由 verify 補看進行中頁的暱稱徽章。\n還沒驗過或有風險：任務 3 的 render 判定仍是 fix：進行中頁暱稱徽章沒看到，花費頁帳號篩選 chip 在長暱稱時換行；快速測試還有 3 條紅未比對；main 要先合鄰座程式碼才能 land。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "任務 3 的程式與測試已過審，進 verify 驗進行中暱稱徽章與 chip 換行；ledger 仍記 2 of 3，render 缺口由 verify 補。"
        },
        {
          "label": "Stay in Build",
          "description": "再修 chip 換行並再跑一輪 render；進行中徽章在這台機器上仍看不到，所以 render 可能仍不是 ship。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，build 結果與兩個決策 TODO 都已留下。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 帳號記錄，任務 3 render 還是 fix，要進 verify 嗎？\n\n做了什麼：三個任務裡我做完並審查了任務 1 和 2，任務 3 的程式與測試也完成，但 render 審查沒給 ship。\n結果：ledger 顯示 2 of 3；快速測試 7 條紅，其中 3 條在 main 上同樣紅，1 條是我們改的表已還原，另外 3 條我沒逐一比對。\n要你決定：要不要在任務 3 還沒拿到 render ship 的情況下進 verify，由 verify 補看進行中頁的暱稱徽章。\n還沒驗過或有風險：任務 3 的 render 判定仍是 fix：進行中頁暱稱徽章沒看到，花費頁帳號篩選 chip 在長暱稱時換行；快速測試還有 3 條紅未比對；main 要先合鄰座程式碼才能 land。": "Go to Verify (Recommended)"
  }
}