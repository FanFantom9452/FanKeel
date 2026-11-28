{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 報告渲染器與 Pane 進度條，三項補完了，要進 Verify 嗎？\n\n做了什麼：做了什麼：照退回的三項做完，拍了寬表格頁，縮短規則並加測試，渲染審查跑到第四輪。\n結果：結果：渲染審查回 ship，station.link 為空時 build 區塊降到 2398 字，快測 8330 過；但 ledger 還是 0 of 12。\n要你決定：要你決定：ledger 被基準就紅的 ban-check 擋住，要先修 「ban-check 基線全紅」那筆 TODO 再記完成，還是直接進 Verify？\n還沒驗過或有風險：還沒驗過或有風險：我沒用實作者而是直接改原始碼，docs-check 有 200 條提醒沒處理，字數只剩 2 字餘裕。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "三項都有證據：渲染審查 ship、字數有測試、快測 8330 過；進 Verify 時 ledger 仍是 0 of 12（ban-check 基線全紅擋住），Verify 要照 git 紀錄驗。"
        },
        {
          "label": "Stay in Build",
          "description": "先修 ban-check 基線全紅的 11 行 renameSync，讓 ban-check 轉綠，再把 12 個任務記為完成；這是另一件事，會多花一輪。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 寫明下次選 Go to Verify 或先修 ban-check 基線全紅。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 報告渲染器與 Pane 進度條，三項補完了，要進 Verify 嗎？\n\n做了什麼：做了什麼：照退回的三項做完，拍了寬表格頁，縮短規則並加測試，渲染審查跑到第四輪。\n結果：結果：渲染審查回 ship，station.link 為空時 build 區塊降到 2398 字，快測 8330 過；但 ledger 還是 0 of 12。\n要你決定：要你決定：ledger 被基準就紅的 ban-check 擋住，要先修 「ban-check 基線全紅」那筆 TODO 再記完成，還是直接進 Verify？\n還沒驗過或有風險：還沒驗過或有風險：我沒用實作者而是直接改原始碼，docs-check 有 200 條提醒沒處理，字數只剩 2 字餘裕。": "Go to Verify (Recommended)"
  }
}