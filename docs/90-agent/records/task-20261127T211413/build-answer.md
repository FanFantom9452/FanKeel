{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 只印連結＋共用渲染器、Pane SVG 進度條，要進 Verify 嗎？\n\n做了什麼：把 12 個任務全部做完，每個都有一位 reviewer 看過，整條分支審查找出的 5 項也修掉了。\n結果：快測最後一次 8329 過、1 個 serve 測試單獨重跑通過；v2 渲染審查沒有缺陷，v3 手機與連結間距的缺陷已修。\n要你決定：要進 Verify 重新核對規格與渲染，還是先留在 Build 補渲染審查與 ledger？\n還沒驗過或有風險：修好 v3 後沒有再送渲染審查，所以沒有 ship 紀錄；ledger 顯示 0 of 12；build 區塊在 station.link 為空時超過 2400 字。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "12 個任務都已寫完並審過，快測綠；進 Verify 會重跑渲染審查（補上 v3 修好後的 ship 紀錄）、對規格逐項驗證，並補記 ledger。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build：補一輪渲染審查和 ledger 記錄、處理 station.link 為空時 build 區塊 2427 字的問題，之後再問一次。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 寫明接著進 Verify，下次從這個關卡繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 只印連結＋共用渲染器、Pane SVG 進度條，要進 Verify 嗎？\n\n做了什麼：把 12 個任務全部做完，每個都有一位 reviewer 看過，整條分支審查找出的 5 項也修掉了。\n結果：快測最後一次 8329 過、1 個 serve 測試單獨重跑通過；v2 渲染審查沒有缺陷，v3 手機與連結間距的缺陷已修。\n要你決定：要進 Verify 重新核對規格與渲染，還是先留在 Build 補渲染審查與 ledger？\n還沒驗過或有風險：修好 v3 後沒有再送渲染審查，所以沒有 ship 紀錄；ledger 顯示 0 of 12；build 區塊在 station.link 為空時超過 2400 字。": "Go to Verify (Recommended)"
  }
}