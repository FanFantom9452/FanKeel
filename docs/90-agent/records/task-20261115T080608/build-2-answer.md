{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : away 卡住修正，兩列已修，回 verify 重驗？\n\n做了什麼：依 verify 退回的兩列修好：requireConflicts 把刪檔算寫入，手機回覆也寫 spokeAt，各有一個先紅後綠的測試，已提交。\n結果：兩個修正都過各自的測試；fast suite 8695 過、10 敗。\n要你決定：要回 verify 重驗，還是先處理那 10 個與本次無關的紅測。\n還沒驗過或有風險：那 10 個敗測我沒在 base 上對照，只憑名稱判斷與本次無關；沒有另派 reviewer 審這兩個小修，也沒跑 @slow 測試。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "兩列修正已提交並各有紅綠測試；回 verify 讓 adversary 重驗，那 10 個敗測由 verify 對照 base。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build，自己在 base 上對照那 10 個敗測再決定。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進下一站。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : away 卡住修正，兩列已修，回 verify 重驗？\n\n做了什麼：依 verify 退回的兩列修好：requireConflicts 把刪檔算寫入，手機回覆也寫 spokeAt，各有一個先紅後綠的測試，已提交。\n結果：兩個修正都過各自的測試；fast suite 8695 過、10 敗。\n要你決定：要回 verify 重驗，還是先處理那 10 個與本次無關的紅測。\n還沒驗過或有風險：那 10 個敗測我沒在 base 上對照，只憑名稱判斷與本次無關；沒有另派 reviewer 審這兩個小修，也沒跑 @slow 測試。": "Go to Verify (Recommended)"
  }
}