{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Station v3，渲染還沒重拍，要進驗證嗎？\n\n做了什麼：我提交了驗證退回的五項修正與重建的 bundle，派 1 個審查者審過，並改正 station.md 一句過時的說明。\n結果：審查找到 2 項，一項已修，另一項（render.json 缺 loading/error 狀態）我判為不處理。node 測試全過。\n要你決定：要不要在渲染審查沒重拍的情況下進 verify；進去後 verify 必須先重啟 station 再拍。\n還沒驗過或有風險：渲染沒有重拍，因為 :28888 的 station 是舊的而我不能重啟它；所以 gate、花費、回顧頁的修正只靠測試與閱讀驗證。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進驗證，由驗證階段重啟 station 後重拍 v3 頁與 pane-overview；五項修正已審過且 node 測試全過，但渲染結論仍是空的。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，等有人重啟 :28888 的 station 後，我再派渲染審查；這會多等一輪。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不做，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Station v3，渲染還沒重拍，要進驗證嗎？\n\n做了什麼：我提交了驗證退回的五項修正與重建的 bundle，派 1 個審查者審過，並改正 station.md 一句過時的說明。\n結果：審查找到 2 項，一項已修，另一項（render.json 缺 loading/error 狀態）我判為不處理。node 測試全過。\n要你決定：要不要在渲染審查沒重拍的情況下進 verify；進去後 verify 必須先重啟 station 再拍。\n還沒驗過或有風險：渲染沒有重拍，因為 :28888 的 station 是舊的而我不能重啟它；所以 gate、花費、回顧頁的修正只靠測試與閱讀驗證。": "Go to Verify (Recommended)"
  }
}