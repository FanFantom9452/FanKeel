{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : dispatch.workflow，skill-size 上限還沒調，進 land 嗎？\n\n做了什麼：我跑了 fast suite、對過 8 項紅的歸屬，並請一位 reviewer 覆核證據與安全面。\n結果：功能與新測試成立；8 項紅中只有 skill-size 一項是本次造成，另外 7 項來自鄰居的檔案。\n要你決定：要不要在 skill-size 上限尚未調整的情況下進 land。\n還沒驗過或有風險：host 是否真的開 Workflow 尚未實跑；skill-size 上限因鄰居 claim 還沒改，land 要求全綠前必須先改。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；land 前先把 skill-size 上限調到 39500（要等鄰居 claim 釋放），其餘 7 項紅屬鄰居檔案。"
        },
        {
          "label": "Back to Build",
          "description": "回 build，等 claim 釋放後調上限、修 lib/stages.js:882 的舊註解，再重跑 fast suite。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : dispatch.workflow，skill-size 上限還沒調，進 land 嗎？\n\n做了什麼：我跑了 fast suite、對過 8 項紅的歸屬，並請一位 reviewer 覆核證據與安全面。\n結果：功能與新測試成立；8 項紅中只有 skill-size 一項是本次造成，另外 7 項來自鄰居的檔案。\n要你決定：要不要在 skill-size 上限尚未調整的情況下進 land。\n還沒驗過或有風險：host 是否真的開 Workflow 尚未實跑；skill-size 上限因鄰居 claim 還沒改，land 要求全綠前必須先改。": "Go to Land (Recommended)"
  }
}