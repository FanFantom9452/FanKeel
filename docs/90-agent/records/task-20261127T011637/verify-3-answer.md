{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : Station v3，渲染沒重拍，要進 audit 嗎？\n\n做了什麼：我跑了快速測試、blocks.js、docs-check，並派 1 個對抗審查；沒有重拍渲染，因為 :28888 的 station 是舊的，我不能重啟。\n結果：程式與測試面的五項修正有證據，blocks.js 已無 gone；渲染結論是空的，快速測試仍有 1 個鄰座造成的紅。\n要你決定：要不要在渲染沒重拍的情況下進 audit；進去後 station 要有人重啟才能補拍。\n還沒驗過或有風險：gate、花費、回顧頁與列表間距的修正只靠測試與閱讀驗證，沒有新截圖；Pane 頁、states、mockup 對照也都沒拍。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；測試與 blocks.js 證據齊，但渲染結論是空的，需要之後重啟 station 補拍。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等有人重啟 :28888 的 station 後我再派渲染審查；這會多等一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，什麼都不做；報告與證據都留著，之後可接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : Station v3，渲染沒重拍，要進 audit 嗎？\n\n做了什麼：我跑了快速測試、blocks.js、docs-check，並派 1 個對抗審查；沒有重拍渲染，因為 :28888 的 station 是舊的，我不能重啟。\n結果：程式與測試面的五項修正有證據，blocks.js 已無 gone；渲染結論是空的，快速測試仍有 1 個鄰座造成的紅。\n要你決定：要不要在渲染沒重拍的情況下進 audit；進去後 station 要有人重啟才能補拍。\n還沒驗過或有風險：gate、花費、回顧頁與列表間距的修正只靠測試與閱讀驗證，沒有新截圖；Pane 頁、states、mockup 對照也都沒拍。": "Go to Audit (Recommended)"
  }
}