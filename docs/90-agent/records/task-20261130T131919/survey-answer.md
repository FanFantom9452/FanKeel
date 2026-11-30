## 2026-11-30T13:25:09.296Z →Design
question: Survey -> Design | fankeel : 開任務時自動檢查專案升級，分類為 bounded，可以進入設計嗎？
options: Go to Design (Recommended)｜Stay in Survey｜暫停
picked: Go to Design (Recommended)
by: user

~~~json answer
{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 開任務時自動檢查專案升級，分類為 bounded，可以進入設計嗎？\n\n做了什麼：我讀了 task.js start 的 onboard 行、upgrade.js 的偵測和 todo.js 的改寫指令。\n結果：start 可以照 onboard 行的寫法加一行 upgrade:，但舊條目的標題和描述目前沒有指令能改。\n要你決定：你要決定這個分類（bounded）對不對，以及要不要進入設計。\n還沒驗過或有風險：我沒量 411 條的偵測耗時，也沒查另一台機器的外掛版本，所以開任務會不會變慢、外掛舊不舊都還不知道。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：設計在對話裡決定 start 的 upgrade: 行要寫什麼、upgrade.js 要多偵測哪幾種舊格式，以及舊條目的標題和描述要不要開一個新的改寫指令。"
        },
        {
          "label": "Stay in Survey",
          "description": "改成 architectural，多走 plan 階段：理由是 fankeel-upgrade 目前禁止被自動導向，改這條規則等於改一個介面。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從設計接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 開任務時自動檢查專案升級，分類為 bounded，可以進入設計嗎？\n\n做了什麼：我讀了 task.js start 的 onboard 行、upgrade.js 的偵測和 todo.js 的改寫指令。\n結果：start 可以照 onboard 行的寫法加一行 upgrade:，但舊條目的標題和描述目前沒有指令能改。\n要你決定：你要決定這個分類（bounded）對不對，以及要不要進入設計。\n還沒驗過或有風險：我沒量 411 條的偵測耗時，也沒查另一台機器的外掛版本，所以開任務會不會變慢、外掛舊不舊都還不知道。": "Go to Design (Recommended)"
  }
}
~~~
