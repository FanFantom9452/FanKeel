{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點：Ready 五項，要照這份清單進 design 嗎？\n\n做了什麼：我逐條查了 TODO 的 46 條，又查了你上次問的按鈕狀態、Open station 為什麼慢、React 版做到哪。\n結果：十一條排進這輪，Pane 四項先在 design 關定出每個按鈕的四種狀態；station 慢是因為 9.6 MB 資料每次重算，與 React 無關。\n要你決定：你要決定是否進 design，以及 station 載入慢這輪修還是另開任務。\n還沒驗過或有風險：瀏覽器解析 9.6 MB 的時間沒量；整套量測要機器閒；Desktop 的 tab 與 hover 要你親手試，游標也不會變成手指。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 關先畫 Pane 每個按鈕的四種狀態與 design 模型三張比較給你挑，再進 plan 排報告列的十一條。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改清單，例如拿掉某條，或改 Pane 按鈕要定義的目標。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，清單與量到的數字都留在這份報告，下次從 design 接著做。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "Open station 慢在 9.6 MB 的資料每次請求都重算（1 到 1.8 秒），要怎麼處理？",
      "header": "station 變慢",
      "options": [
        {
          "label": "另開任務 (Recommended)",
          "description": "開一條 TODO 改資料路徑（快取更久、session 頁只載自己的資料），這輪不動；它影響每一頁，值得自己的 design 與 verify。"
        },
        {
          "label": "這輪一起修",
          "description": "加進這輪的 plan，與 Pane 項目分開一組；本輪會變長，verify 要多量載入時間。"
        },
        {
          "label": "等 v2 session 頁",
          "description": "先不修，等 React 版做 session 頁時一起改資料載法。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點：Ready 五項，要照這份清單進 design 嗎？\n\n做了什麼：我逐條查了 TODO 的 46 條，又查了你上次問的按鈕狀態、Open station 為什麼慢、React 版做到哪。\n結果：十一條排進這輪，Pane 四項先在 design 關定出每個按鈕的四種狀態；station 慢是因為 9.6 MB 資料每次重算，與 React 無關。\n要你決定：你要決定是否進 design，以及 station 載入慢這輪修還是另開任務。\n還沒驗過或有風險：瀏覽器解析 9.6 MB 的時間沒量；整套量測要機器閒；Desktop 的 tab 與 hover 要你親手試，游標也不會變成手指。": "Go to Design (Recommended)",
    "Open station 慢在 9.6 MB 的資料每次請求都重算（1 到 1.8 秒），要怎麼處理？": "開一個 TODO 我要全部移植 所有 STATION 功能 不可以做簡單遷移 我要全套"
  }
}