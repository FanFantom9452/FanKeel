{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 從 PM 視角重設 station，照 architectural 進 design 嗎？\n\n做了什麼：我派 5 個 reader 讀了架構圖、計畫對照表、帳本、證據、station 畫面和鄰居任務，並逐行核對。\n結果：五段零件都在，但需求、任務、commit、證據之間沒有共用編號，所以 PM 現在無法沿一條線看下去。\n要你決定：你要決定是否照 architectural 進 design，以及 PM 是不是 users.md 裡的新角色。\n還沒驗過或有風險：鄰居任務的渲染器若只回傳一整塊 HTML，我們的分欄版面就要等它改；手機 gate 頁我沒有讀。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先寫使用者、user story、驗收條件和規模，再查同類工具、畫方向圖。同意也就確認 guest：哪個 session 在等我 / 等待中的 session / 回答 gate。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 補讀：例如手機 gate 頁、鄰居渲染器的輸出形狀，或改分類。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告保留，之後從 survey 的 gate 接著走。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "PM 要在 users.md 裡當成新角色，還是 guest 的另一種用法？",
      "header": "PM 角色",
      "options": [
        {
          "label": "新增 PM 角色 (Recommended)",
          "description": "users.md 和 render.json 各加一個 PM 角色；design 就能分開寫 PM 要看的三件事和驗收條件。"
        },
        {
          "label": "併入 guest",
          "description": "不加角色，把需求線當成 guest 的另一個任務；角色表維持一列。"
        },
        {
          "label": "交給 design 決定",
          "description": "design 先訪談你的使用方式，再決定是否拆角色。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 從 PM 視角重設 station，照 architectural 進 design 嗎？\n\n做了什麼：我派 5 個 reader 讀了架構圖、計畫對照表、帳本、證據、station 畫面和鄰居任務，並逐行核對。\n結果：五段零件都在，但需求、任務、commit、證據之間沒有共用編號，所以 PM 現在無法沿一條線看下去。\n要你決定：你要決定是否照 architectural 進 design，以及 PM 是不是 users.md 裡的新角色。\n還沒驗過或有風險：鄰居任務的渲染器若只回傳一整塊 HTML，我們的分欄版面就要等它改；手機 gate 頁我沒有讀。": "Go to Design (Recommended)",
    "PM 要在 users.md 裡當成新角色，還是 guest 的另一種用法？": "我的意思是 我這個 STATION 基本上就是讓每個專案 的任務 做個集中管理器 然後要看花費 回顧 成本 任務卡完成度 等等 這種改念 不是真的腳色 這個單純是個人用的"
  }
}