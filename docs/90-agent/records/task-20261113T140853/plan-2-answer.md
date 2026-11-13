{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : 背景瀏覽器紀錄器拆成三個任務、全部派 sonnet，照此進 build？\n\n做了什麼：我把背景瀏覽器紀錄器拆成三個任務，每個任務都附上完整的程式碼和測試，lint 也已通過。\n結果：任務 1 和任務 2 會同時派給 sonnet，任務 3 等它們完成後再派，所以 build 共派三次，全部用 sonnet。\n要你決定：你要決定是否照這份計畫進入 build。\n還沒驗過或有風險：我還沒跑任何測試，兩個工具的 profile 目錄名也還沒親眼核對過，所以這兩點都要到 build 才會確認。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫並開始 build：先同時派任務 1 和任務 2，再派任務 3。之後各站自動選 Recommended，只在必須由你決定時才停下來。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，之後每一站的 gate 仍然逐一問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "計畫要先改，例如紀錄器輸出的欄位、40 個的門檻，或 show 預設看 24 小時的長度。"
        },
        {
          "label": "暫停 Plan",
          "description": "先不動，計畫已存檔，下次從 build 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 背景瀏覽器紀錄器拆成三個任務、全部派 sonnet，照此進 build？\n\n做了什麼：我把背景瀏覽器紀錄器拆成三個任務，每個任務都附上完整的程式碼和測試，lint 也已通過。\n結果：任務 1 和任務 2 會同時派給 sonnet，任務 3 等它們完成後再派，所以 build 共派三次，全部用 sonnet。\n要你決定：你要決定是否照這份計畫進入 build。\n還沒驗過或有風險：我還沒跑任何測試，兩個工具的 profile 目錄名也還沒親眼核對過，所以這兩點都要到 build 才會確認。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}