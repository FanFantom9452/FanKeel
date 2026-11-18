{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，render 判決是 recapture，要回 Build 嗎？\n\n做了什麼：我跑了快速 suite、設好瀏覽器重跑 bundle 測試、跑 docs-check，並派了一個 adversary 與一個 render reviewer。\n結果：suite 與文件沒有本次造成的問題，但 render 判決是 recapture：5 個 /m 格拍不到、專案頁拍到找不到，所以有一列被擊敗。\n要你決定：回 Build 修 render 選擇器與重拍，還是帶著未驗證項目直接進 Land。\n還沒驗過或有風險：加照片 44px、卡住字樣、sessions 時分字樣都沒在畫面上看過；兩個核可的刪除未執行，contract 與 seen 兩個失敗是推論歸因於你的未追蹤檔。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 修 5 格 /m 選擇器、重拍專案頁與 sessions，並刪兩個已核可的檔；這樣新字樣才有畫面證據。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，不改路線；之後需要你指示再補驗證。"
        },
        {
          "label": "Go to Land",
          "description": "帶著未驗證的畫面進 Land；程式與文件檢查是綠的，但卡住、時分、加照片 44px 沒有親眼看過。"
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
    "Verify -> Build | fankeel : TODO 全表盤點，render 判決是 recapture，要回 Build 嗎？\n\n做了什麼：我跑了快速 suite、設好瀏覽器重跑 bundle 測試、跑 docs-check，並派了一個 adversary 與一個 render reviewer。\n結果：suite 與文件沒有本次造成的問題，但 render 判決是 recapture：5 個 /m 格拍不到、專案頁拍到找不到，所以有一列被擊敗。\n要你決定：回 Build 修 render 選擇器與重拍，還是帶著未驗證項目直接進 Land。\n還沒驗過或有風險：加照片 44px、卡住字樣、sessions 時分字樣都沒在畫面上看過；兩個核可的刪除未執行，contract 與 seen 兩個失敗是推論歸因於你的未追蹤檔。": "Back to Build (Recommended)"
  }
}