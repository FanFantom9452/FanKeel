{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，m-away 兩格未拍，要進 Verify 嗎？\n\n做了什麼：我修了 render.json 的 5 格選擇器、給 fixture 加 --no-local，並重拍專案頁、sessions 與手機頁。\n結果：7 個格子拍得到，專案頁看到「卡住」；m-away 兩格因為 28891 還跑舊 fixture 沒拍到，G 因此仍是 0 of 3。\n要你決定：要不要帶著 m-away 未驗證直接去 Verify，還是你先重啟 28891 再回來重拍。\n還沒驗過或有風險：兩個核可的刪除被 hook 擋下，檔案還在；sessions 的「N 時 M 分」沒看到；v2-home-empty 本來就失敗未處理。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify；選擇器已修、7 格拍到，m-away 兩格與兩個刪除記在收工清單，由 Land 前處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build；你先重啟 :28891（加 --no-local），我再重拍 m-away 並記 G 完成。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，已提交的內容保留，你想好再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，m-away 兩格未拍，要進 Verify 嗎？\n\n做了什麼：我修了 render.json 的 5 格選擇器、給 fixture 加 --no-local，並重拍專案頁、sessions 與手機頁。\n結果：7 個格子拍得到，專案頁看到「卡住」；m-away 兩格因為 28891 還跑舊 fixture 沒拍到，G 因此仍是 0 of 3。\n要你決定：要不要帶著 m-away 未驗證直接去 Verify，還是你先重啟 28891 再回來重拍。\n還沒驗過或有風險：兩個核可的刪除被 hook 擋下，檔案還在；sessions 的「N 時 M 分」沒看到；v2-home-empty 本來就失敗未處理。": "Go to Verify (Recommended)"
  }
}