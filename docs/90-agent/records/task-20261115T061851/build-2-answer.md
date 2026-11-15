{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，兩個已確認缺口補完，怎麼走？\n\n做了什麼：我派了 1 位 sonnet 實作者補好 todo 按鈕的「開啟中…」與 stall 標記的兩條測試，已提交為 commit 71dde9ce6，並重跑 fast suite 與 docs-check。\n結果：fast suite 8571 過 3 敗，三條紅燈與 verify 時相同；docs-check 乾淨。\n要你決定：要不要回 verify 重驗這兩個修補。\n還沒驗過或有風險：pane-tabs 按下後移出再放開、rejected.js 讀不到 stdin 兩項沒有被測試證實所以未改；我沒派 reviewer 審修補；Desktop 實機滑過與按下仍要使用者親手點。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 verify 重驗：todo 按鈕與 stall 測試已提交（commit 71dde9ce6），fast suite 只剩原本三條紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：再派 reviewer 審這個修補，或硬做兩個疑似項。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 build 接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，兩個已確認缺口補完，怎麼走？\n\n做了什麼：我派了 1 位 sonnet 實作者補好 todo 按鈕的「開啟中…」與 stall 標記的兩條測試，已提交為 commit 71dde9ce6，並重跑 fast suite 與 docs-check。\n結果：fast suite 8571 過 3 敗，三條紅燈與 verify 時相同；docs-check 乾淨。\n要你決定：要不要回 verify 重驗這兩個修補。\n還沒驗過或有風險：pane-tabs 按下後移出再放開、rejected.js 讀不到 stdin 兩項沒有被測試證實所以未改；我沒派 reviewer 審修補；Desktop 實機滑過與按下仍要使用者親手點。": "Go to Verify (Recommended)"
  }
}