{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 流程表入口綁 render.json 頁名＋Pane 顯示 survey，接受 bounded 並進 design 嗎？\n\n做了什麼：我讀了 map、跑了掃描和相鄰檔清單，確認判決點名的位置都還在原處。\n結果：兩刀都是在既有流程上加東西，所以我把它分成 bounded，路線維持 survey 到 land 不變。\n要你決定：你要決定是否接受 bounded，讓 design 接著定兩刀的細節。\n還沒驗過或有風險：我沒有跑測試；新 lint 可能擋下入口格還是舊寫法的設計，pane-svg.ts 也沒人讀過，所以這兩點留給 design 處理。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded，design 接著定兩刀的細節。也確認使用者地圖：guest：哪個 session 需要我 / 等在 gate 的 session、任務與站、倒數浮窗 / 回答 gate。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey：分類改成 architectural，或使用者地圖的 guest 那一列要改。請說要改哪裡。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，下次從 design 的決定繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 流程表入口綁 render.json 頁名＋Pane 顯示 survey，接受 bounded 並進 design 嗎？\n\n做了什麼：我讀了 map、跑了掃描和相鄰檔清單，確認判決點名的位置都還在原處。\n結果：兩刀都是在既有流程上加東西，所以我把它分成 bounded，路線維持 survey 到 land 不變。\n要你決定：你要決定是否接受 bounded，讓 design 接著定兩刀的細節。\n還沒驗過或有風險：我沒有跑測試；新 lint 可能擋下入口格還是舊寫法的設計，pane-svg.ts 也沒人讀過，所以這兩點留給 design 處理。": "Go to Design (Recommended)"
  }
}