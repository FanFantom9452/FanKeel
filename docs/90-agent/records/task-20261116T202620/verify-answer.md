{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 失敗名稱已比對，是否進入 Land？\n\n做了什麼：我重跑了全套 fast 測試，並與起點 commit 比對失敗名稱；又派了一個 reviewer 檢查 task.js 修正與其餘三處改動。\n結果：HEAD 有 8 個失敗，都不是本次造成：一個是三個 todo 頁的既有問題，兩個單獨跑會過。reviewer 只擊倒一處 busy 訊息措辭過度宣稱。\n要你決定：要你決定：現在進 Land，還是先回 build 修 busy 訊息的措辭。\n還沒驗過或有風險：沒有在真實 git 上重跑起點 commit，所以起點的 36 這個數字沒重現；「先紅後綠」是讀碼確認，沒有對舊碼實跑；沒有做變異測試。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進入 land。busy 訊息措辭過度宣稱只影響一行提示字，不改變行為，land 時會記成待辦。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 修 lib/handoff.js:1126 的措辭（或排除 stage agent 自己的檔），並補一個自己寫檔仍是 timeout 的測試；要多跑一輪 build 與 verify。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 失敗名稱已比對，是否進入 Land？\n\n做了什麼：我重跑了全套 fast 測試，並與起點 commit 比對失敗名稱；又派了一個 reviewer 檢查 task.js 修正與其餘三處改動。\n結果：HEAD 有 8 個失敗，都不是本次造成：一個是三個 todo 頁的既有問題，兩個單獨跑會過。reviewer 只擊倒一處 busy 訊息措辭過度宣稱。\n要你決定：要你決定：現在進 Land，還是先回 build 修 busy 訊息的措辭。\n還沒驗過或有風險：沒有在真實 git 上重跑起點 commit，所以起點的 36 這個數字沒重現；「先紅後綠」是讀碼確認，沒有對舊碼實跑；沒有做變異測試。": "Go to Land (Recommended)"
  }
}