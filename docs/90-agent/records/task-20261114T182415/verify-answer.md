{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : Pane 的所有按鈕與排版調整，驗證完成，進 land？\n\n做了什麼：做了什麼：我跑了快速 suite、docs-check，並派一位 reviewer 當 adversary 逐條對過完成條件與測試。\n結果：結果：8447 個通過、1 個失敗（單獨重跑通過）；docs-check 沒有新增失效；adversary 沒有打掉任何一列。\n要你決定：要你決定：現在進 land，還是先在 Desktop 實機看過 Pane 再進。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 點擊層縮放對位、掃描線動畫、workflow 與前景 subagent 花費都沒有真實樣本，所以只能你實機看。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land 合併；自動驗證都過，Desktop 實機點擊與掃描線動畫留給你合併後自己看，看到歪再開新任務修。"
        },
        {
          "label": "Stay in Verify",
          "description": "沒有還開著的決定；選這個代表你想先在 Desktop 實機看過 Pane 再回覆結果。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，next 設成「verify 完成待核准，等 land；Desktop 實機未看」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : Pane 的所有按鈕與排版調整，驗證完成，進 land？\n\n做了什麼：做了什麼：我跑了快速 suite、docs-check，並派一位 reviewer 當 adversary 逐條對過完成條件與測試。\n結果：結果：8447 個通過、1 個失敗（單獨重跑通過）；docs-check 沒有新增失效；adversary 沒有打掉任何一列。\n要你決定：要你決定：現在進 land，還是先在 Desktop 實機看過 Pane 再進。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 點擊層縮放對位、掃描線動畫、workflow 與前景 subagent 花費都沒有真實樣本，所以只能你實機看。": "Go to Land (Recommended)"
  }
}