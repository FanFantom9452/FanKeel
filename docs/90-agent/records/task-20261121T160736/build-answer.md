{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，A 的 render 沒過、B 與 D 沒做，要進 Verify 嗎？\n\n做了什麼：我做完 todo.js amend、手機輪詢止血的程式碼，並把「等版面重新設計任務」那條改成等手機版重做；B 的截圖和 D 的 Desktop 實點沒做。\n結果：E 完成；A 的 gzip、timeout 與重建 bundle 已 commit，但 render 審查沒過所以 ledger 沒記完成；快取重寫那兩條因量到 1 次過期重寫而保持開著。\n要你決定：你要決定是先進 Verify，由 verify 重啟 station 後補 render 與截圖，還是回 Build 先重啟 28888 再補。\n還沒驗過或有風險：gzip 沒有在跑著的 station 上實測，也沒在手機上試；兩個測試紅燈（contract、seen）來自鄰居的未追蹤檔，不是這輪。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "照 Recommended 走：把 A 的 render 缺口、B 的三組截圖與 D 的 Desktop 實點全記進收工清單，進 Verify 驗已 commit 的 amend 與 gzip 程式。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，等你放行重啟 28888 並起 28889-28891 後補 A 的 render 和 B 的截圖。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build，next 記成：重啟 station 後補 A render 與 B 截圖。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，A 的 render 沒過、B 與 D 沒做，要進 Verify 嗎？\n\n做了什麼：我做完 todo.js amend、手機輪詢止血的程式碼，並把「等版面重新設計任務」那條改成等手機版重做；B 的截圖和 D 的 Desktop 實點沒做。\n結果：E 完成；A 的 gzip、timeout 與重建 bundle 已 commit，但 render 審查沒過所以 ledger 沒記完成；快取重寫那兩條因量到 1 次過期重寫而保持開著。\n要你決定：你要決定是先進 Verify，由 verify 重啟 station 後補 render 與截圖，還是回 Build 先重啟 28888 再補。\n還沒驗過或有風險：gzip 沒有在跑著的 station 上實測，也沒在手機上試；兩個測試紅燈（contract、seen）來自鄰居的未追蹤檔，不是這輪。": "Go to Verify (Recommended)"
  }
}