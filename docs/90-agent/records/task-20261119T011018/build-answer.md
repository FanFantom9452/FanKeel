{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，是否帶著 B、C、F 尚未 render 驗證的狀態進 Verify？\n\n做了什麼：七組都已建完；我另外修了遠端 chip 改動造成的 plugin validate 紅燈（commit cce30d7ab）。\n結果：A、D、E、G 已 complete；B、C、F 已 commit 且 code review 乾淨。fast suite 修前 4 項紅，修好 1 項，其餘 3 項是未追蹤雜檔造成的。\n要你決定：是否照交棒進 Verify；重啟 station 後重拍畫面、刪雜檔都排進收工清單。\n還沒驗過或有風險：B、C、F 的 render reviewer 回 recapture，因為 28888 的 station 還在服務舊 bundle（仍寫「測站」），畫面沒有在新 bundle 上驗證；A 任務 3 的桌面 Pane 實機測試沒做；contract、seen、pane 三支測試在雜檔移除前仍紅。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify；B、C、F 的重拍與雜檔清理已記到收工清單，在 station 重啟後處理。依交棒選此項。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，不進 Verify；現在無法重啟 station，所以留下也補不了 render 驗證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；你重啟 station 後再回來，B、C、F 才能重拍並完成 ledger。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，是否帶著 B、C、F 尚未 render 驗證的狀態進 Verify？\n\n做了什麼：七組都已建完；我另外修了遠端 chip 改動造成的 plugin validate 紅燈（commit cce30d7ab）。\n結果：A、D、E、G 已 complete；B、C、F 已 commit 且 code review 乾淨。fast suite 修前 4 項紅，修好 1 項，其餘 3 項是未追蹤雜檔造成的。\n要你決定：是否照交棒進 Verify；重啟 station 後重拍畫面、刪雜檔都排進收工清單。\n還沒驗過或有風險：B、C、F 的 render reviewer 回 recapture，因為 28888 的 station 還在服務舊 bundle（仍寫「測站」），畫面沒有在新 bundle 上驗證；A 任務 3 的桌面 Pane 實機測試沒做；contract、seen、pane 三支測試在雜檔移除前仍紅。": "Go to Verify (Recommended)"
  }
}