{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 對手找到兩處與 spec 不符，回 build 修嗎？\n\n做了什麼：我跑了快速 suite、docs-check，派一位對手 reviewer 對照 spec 九節與完成條件；三位 mutator 因 worktree 版本太舊都沒跑成。\n結果：八組都實作了，完成條件的測試在 base 上都會失敗；但對手找到兩處與 spec 不符：requireConflicts 漏算 Delete，手機回話不寫 spokeAt。\n要你決定：要你決定：回 build 修這兩處，還是照現狀進 audit，把這兩點留作已知缺口。\n還沒驗過或有風險：沒做成突變測試；手機卡片與流程圖沒拍畫面；StopFailure 真實欄位沒對過；suite 實際 10 敗（非 build 報的 6），都來自旁邊 session。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補 requireConflicts 的 t.delete 並加測試，決定手機回話要不要寫 spokeAt（改程式與測試，或把偏離寫進 spec），多花一輪。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，由你先看對手兩列再決定是否要我補查；不改任何東西。"
        },
        {
          "label": "Go to Audit",
          "description": "兩處不修，直接進 audit 並把它們當已知缺口；漏算 Delete 會讓兩個有 require 關係的 task 被平行排程。"
        },
        {
          "label": "暫停",
          "description": "先暫停，之後再決定；任務保持在 verify，結果都已寫在 verify.md。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 對手找到兩處與 spec 不符，回 build 修嗎？\n\n做了什麼：我跑了快速 suite、docs-check，派一位對手 reviewer 對照 spec 九節與完成條件；三位 mutator 因 worktree 版本太舊都沒跑成。\n結果：八組都實作了，完成條件的測試在 base 上都會失敗；但對手找到兩處與 spec 不符：requireConflicts 漏算 Delete，手機回話不寫 spokeAt。\n要你決定：要你決定：回 build 修這兩處，還是照現狀進 audit，把這兩點留作已知缺口。\n還沒驗過或有風險：沒做成突變測試；手機卡片與流程圖沒拍畫面；StopFailure 真實欄位沒對過；suite 實際 10 敗（非 build 報的 6），都來自旁邊 session。": "Back to Build (Recommended)"
  }
}