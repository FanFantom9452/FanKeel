{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : land 只測自己的 commit，照 bounded 進 design 嗎？\n\n做了什麼：我讀了 land 跑 suite 的程式和五筆卡住的紀錄，並查了紅燈是誰、什麼時候提交的。\n結果：乾淨的臨時 checkout 能擋掉鄰座未提交的檔，但至少兩筆卡住的紅燈是鄰座已提交的，所以只用 HEAD 只解一半。\n要你決定：你要確認這是 bounded 任務，並讓 design 決定用 HEAD 還是只挑本任務 commit，以及 Trovara 這類要 .env 的專案怎麼辦。\n還沒驗過或有風險：另外兩筆等待與那份 station 調查報告是否已提交，我沒有查，Trovara 的 suite 我也沒有實跑。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 分類進 design，由 design 決定臨時 checkout 的內容，以及 Trovara 這類靠 .env 的專案怎麼跑。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，改分類或改這一步的範圍，例如只處理鄰座未提交的檔、已提交的紅燈另開任務。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 design 接著做；調查結果已寫在這份報告裡。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : land 只測自己的 commit，照 bounded 進 design 嗎？\n\n做了什麼：我讀了 land 跑 suite 的程式和五筆卡住的紀錄，並查了紅燈是誰、什麼時候提交的。\n結果：乾淨的臨時 checkout 能擋掉鄰座未提交的檔，但至少兩筆卡住的紅燈是鄰座已提交的，所以只用 HEAD 只解一半。\n要你決定：你要確認這是 bounded 任務，並讓 design 決定用 HEAD 還是只挑本任務 commit，以及 Trovara 這類要 .env 的專案怎麼辦。\n還沒驗過或有風險：另外兩筆等待與那份 station 調查報告是否已提交，我沒有查，Trovara 的 suite 我也沒有實跑。": "Go to Design (Recommended)"
  }
}