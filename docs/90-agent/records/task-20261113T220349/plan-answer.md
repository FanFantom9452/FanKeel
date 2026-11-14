{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開始 build？\n\n做了什麼：我派五個 planner 各寫一組 plan，再派五個 reviewer 審，修掉其中五處缺口，計畫已 commit。\n結果：這輪共 10 個 task 分五組，A、B、C、D 可同時做，E 組要等 A 組的 land.js resume 做完。\n要你決定：你要決定照這份 plan 開始 build，以及 build 之後的關卡要不要全部照 Recommended 走。\n還沒驗過或有風險：鑽入格的原因只靠讀程式推出，沒在瀏覽器確認，所以要等 verify 重拍；land SKILL 只剩 14 位元組餘裕，因此文字要逐字照抄。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 開始 build，五組 10 個 task 都派 sonnet；之後每個關卡自動選 Recommended，硬停留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准 plan 開始 build，但 build、verify、land 的關卡都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改某一組，例如把 E 組併進 A 組，或把鑽入格那條改成先在瀏覽器查清再修。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，plan 已 commit，之後從 Plan 的關卡接著回答。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開始 build？\n\n做了什麼：我派五個 planner 各寫一組 plan，再派五個 reviewer 審，修掉其中五處缺口，計畫已 commit。\n結果：這輪共 10 個 task 分五組，A、B、C、D 可同時做，E 組要等 A 組的 land.js resume 做完。\n要你決定：你要決定照這份 plan 開始 build，以及 build 之後的關卡要不要全部照 Recommended 走。\n還沒驗過或有風險：鑽入格的原因只靠讀程式推出，沒在瀏覽器確認，所以要等 verify 重拍；land SKILL 只剩 14 位元組餘裕，因此文字要逐字照抄。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}