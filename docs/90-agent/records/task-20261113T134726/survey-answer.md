{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : neighbour waiter，TTL 做成獨立的 presumedGone、guard 與 carry 不動，進 design？\n\n做了什麼：我照你的選擇把任務升成 architectural，並派兩個 opus reader 查 isLive 的七個呼叫者和它的歷史。\n結果：TTL 要做，但我建議做成 live.js 裡獨立的 presumedGone 判斷，因為直接改 isLive 會讓 guard 不再保護閒置的鄰座、讓 carry 把活著的 session 交給別人接手。\n要你決定：你要決定是否接受 presumedGone 只給 wait.js 和顯示用的呼叫者，guard 與 carry 保持原樣。\n還沒驗過或有風險：我沒查今天的殭屍是否也來自 pid 重用，也沒量過 Desktop 刪 session 後行程是否還活著，所以 presumedGone 可能漏掉這兩種。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural：presumedGone 只給 wait.js 與顯示用的呼叫者，guard 擋檔和 carry 接手的行為不變。"
        },
        {
          "label": "Stay in Survey",
          "description": "先查 pid 重用與 readLive 自檢失敗多常發生，再決定 TTL 的條件；會多花一輪 reader。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告與新 route 都已寫好，下次從這份報告接著進 design。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : neighbour waiter，TTL 做成獨立的 presumedGone、guard 與 carry 不動，進 design？\n\n做了什麼：我照你的選擇把任務升成 architectural，並派兩個 opus reader 查 isLive 的七個呼叫者和它的歷史。\n結果：TTL 要做，但我建議做成 live.js 裡獨立的 presumedGone 判斷，因為直接改 isLive 會讓 guard 不再保護閒置的鄰座、讓 carry 把活著的 session 交給別人接手。\n要你決定：你要決定是否接受 presumedGone 只給 wait.js 和顯示用的呼叫者，guard 與 carry 保持原樣。\n還沒驗過或有風險：我沒查今天的殭屍是否也來自 pid 重用，也沒量過 Desktop 刪 session 後行程是否還活著，所以 presumedGone 可能漏掉這兩種。": "Go to Design (Recommended)"
  }
}