{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : worktree gc，5 個被確認的問題要怎麼處理？\n\n做了什麼：跑了 fast suite、docs-check、orient 計時，並請一位對抗審查者和一位確認者檢查證據。\n結果：suite 除了缺瀏覽器設定的 3 個無關測試外全綠，orient 約 2.0 秒可接受；但審查確認 5 個問題，其中暫存樹可能在使用中被刪，是會傷到別人的。\n要你決定：要先回 build 修這 5 點，還是接受風險直接進 audit。\n還沒驗過或有風險：另一個 session 的 sweep 可能刪掉執行中的暫存樹；被 amend 過的未合併修補可能隨分支一起遺失；兩個 registry 並存與 macOS 路徑沒有檢查。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；暫存樹在使用中被刪與 amend 後遺失修補的風險會留到上線，只建議在你明確接受風險時選。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 修暫存樹、已落地判斷、registered() 與其測試、orient 的 catch；orient 約 2.0 秒不用動。"
        },
        {
          "label": "暫停",
          "description": "停在 verify；報告與證據都在 verify.md，沒有任何程式被改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : worktree gc，5 個被確認的問題要怎麼處理？\n\n做了什麼：跑了 fast suite、docs-check、orient 計時，並請一位對抗審查者和一位確認者檢查證據。\n結果：suite 除了缺瀏覽器設定的 3 個無關測試外全綠，orient 約 2.0 秒可接受；但審查確認 5 個問題，其中暫存樹可能在使用中被刪，是會傷到別人的。\n要你決定：要先回 build 修這 5 點，還是接受風險直接進 audit。\n還沒驗過或有風險：另一個 session 的 sweep 可能刪掉執行中的暫存樹；被 amend 過的未合併修補可能隨分支一起遺失；兩個 registry 並存與 macOS 路徑沒有檢查。": "Back to Build (Recommended)"
  }
}