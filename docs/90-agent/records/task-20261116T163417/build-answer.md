{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，快速套件 37 個失敗已分類，要進 Verify 嗎？\n\n做了什麼：27 份群組計畫全部記為完成，最後補上 S4 的 tune 托盤拖曳任務；快速套件跑完，8856 通過、37 失敗。\n結果：失敗中約 20 個由被拒的舊頁刪除造成，另有 17 個不能由刪除解釋，已逐一列在報告裡。\n要你決定：是否進 Verify 讓它處理這些不明失敗與排隊的刪除，或留在 Build。留下的話，先修 station-ui 的測試，再修 S5 條目的路徑紅。\n還沒驗過或有風險：我沒有確認，十個 station-ui 測試在計畫前是否已紅。tune 托盤任務的 ship 評分沒有重拍圖。276 個舊頁刪除仍未執行。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入驗證。被拒的 276 個刪除與不明失敗會帶到 Verify 與收工清單處理，不會被忽略。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先派 fixer 修 station-ui .ts 測試與 S5 新增 TODO 條目的路徑紅等本任務相關的失敗，再重跑套件。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，由你看過 suite.tap 與分類後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，快速套件 37 個失敗已分類，要進 Verify 嗎？\n\n做了什麼：27 份群組計畫全部記為完成，最後補上 S4 的 tune 托盤拖曳任務；快速套件跑完，8856 通過、37 失敗。\n結果：失敗中約 20 個由被拒的舊頁刪除造成，另有 17 個不能由刪除解釋，已逐一列在報告裡。\n要你決定：是否進 Verify 讓它處理這些不明失敗與排隊的刪除，或留在 Build。留下的話，先修 station-ui 的測試，再修 S5 條目的路徑紅。\n還沒驗過或有風險：我沒有確認，十個 station-ui 測試在計畫前是否已紅。tune 托盤任務的 ship 評分沒有重拍圖。276 個舊頁刪除仍未執行。": "Go to Verify (Recommended)"
  }
}