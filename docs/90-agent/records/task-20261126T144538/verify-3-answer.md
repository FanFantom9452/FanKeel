{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，完整套件只剩兩個起點就紅的測試，進 land 嗎？\n\n做了什麼：跑了完整套件並在起點提交重跑對照。\n結果：8342 項通過、2 項失敗，兩項都在起點就紅。\n要你決定：是否在 --check 仍印 red 的情況下進 land。\n還沒驗過或有風險：suite --check 仍回報 red，land 可能拒絕；上游逐句對照與 adversary 這輪沒做。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "兩個失敗在起點就紅，與本任務無關；但 suite --check 仍印 red，land 若拒絕要另外處理。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等鄰座提交穩定後重跑套件，再看 --check 是否改讀。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，完整套件只剩兩個起點就紅的測試，進 land 嗎？\n\n做了什麼：跑了完整套件並在起點提交重跑對照。\n結果：8342 項通過、2 項失敗，兩項都在起點就紅。\n要你決定：是否在 --check 仍印 red 的情況下進 land。\n還沒驗過或有風險：suite --check 仍回報 red，land 可能拒絕；上游逐句對照與 adversary 這輪沒做。": "Go to Land (Recommended)"
  }
}