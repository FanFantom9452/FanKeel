{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : Pane TODO 列表 hover 漂移，validate --strict 失敗，怎麼走？\n\n做了什麼：做了什麼：我跑了 pane 測試、plugin validate --strict 和改動前後各一次 strict tsc。\n結果：結果：pane 測試 525 過 0 敗，但 plugin validate --strict 失敗，三個警告都在新檔 hooks/pane-steps.ts。\n要你決定：要你決定：先回 build 補 pane-steps.ts 的三處索引檢查，還是不管它直接進 land。\n還沒驗過或有風險：還沒驗：桌面版量格高（你的）、update_plan 讀不讀得到、整個 tests/、沒派獨立 adversary。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補 pane-steps.ts 第 40、44、45 行的索引檢查，再跑 validate --strict 到乾淨；其餘測試都過。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補跑整個 tests/ 或派 adversary 再查，不改程式。"
        },
        {
          "label": "Go to Land — 不補直接進",
          "description": "validate --strict 會是紅的，三條新警告來自這次改動；development.md 列的檢查之後會失敗。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在 verify 等你決定；桌面量測 pane-40 仍是你的。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : Pane TODO 列表 hover 漂移，validate --strict 失敗，怎麼走？\n\n做了什麼：做了什麼：我跑了 pane 測試、plugin validate --strict 和改動前後各一次 strict tsc。\n結果：結果：pane 測試 525 過 0 敗，但 plugin validate --strict 失敗，三個警告都在新檔 hooks/pane-steps.ts。\n要你決定：要你決定：先回 build 補 pane-steps.ts 的三處索引檢查，還是不管它直接進 land。\n還沒驗過或有風險：還沒驗：桌面版量格高（你的）、update_plan 讀不讀得到、整個 tests/、沒派獨立 adversary。": "Back to Build (Recommended)"
  }
}