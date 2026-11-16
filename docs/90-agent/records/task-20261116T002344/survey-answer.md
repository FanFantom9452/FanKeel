{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 鄰座等待通知，照 bounded 進 design？\n\n做了什麼：我讀了 wait.js、registry 的 waitersOn、task.js 的 land 與 down，以及各 gate 的暫停規則。\n結果：等待機制已經存在，但只有 land 紅燈會跑 wait.js，而且 land 和 down 只印人數，不給要送給等待者的通知行。\n要你決定：你要決定是否照 bounded 進 design，並決定 「自己提交也醒」與「總覽等鄰座沒顯示」兩個待辦要不要同任務做。\n還沒驗過或有風險：我沒有驗證 SendMessage 能送到別的 session，所以 design 要先確認這條路。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：補暫停規則與 land/down 通知行，並併做「自己提交也醒」待辦，「總覽等鄰座沒顯示」另開任務。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先確認 SendMessage 能否送到另一個 session 的 host，再進 design。"
        },
        {
          "label": "Go to Design — 三個一起做",
          "description": "一樣進 design，但把「總覽等鄰座沒顯示」待辦也併入，任務變大，要改站頁並跑 render 檢查。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，next 設為「survey 已完成，待決定是否併兩個待辦後進 design」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 鄰座等待通知，照 bounded 進 design？\n\n做了什麼：我讀了 wait.js、registry 的 waitersOn、task.js 的 land 與 down，以及各 gate 的暫停規則。\n結果：等待機制已經存在，但只有 land 紅燈會跑 wait.js，而且 land 和 down 只印人數，不給要送給等待者的通知行。\n要你決定：你要決定是否照 bounded 進 design，並決定 「自己提交也醒」與「總覽等鄰座沒顯示」兩個待辦要不要同任務做。\n還沒驗過或有風險：我沒有驗證 SendMessage 能送到別的 session，所以 design 要先確認這條路。": "Go to Design — 三個一起做"
  }
}