{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 流程表 scenes 欄驗過了，進 Land 嗎？\n\n做了什麼：我重跑了 fast suite，也在這個分支的基底提交 (commit bf7ab47fc) 另外跑了一次，逐條比對紅項，並派一位 adversary 重查。\n結果：分支剩 7 條紅，全部在基底也是紅，分支獨有的紅是 0 條；上輪的 lint 問題與兩條壞測試已修好。\n要你決定：要你決定：現在進 Land，還是先停下。\n還沒驗過或有風險：基底是 git archive 解出的，沒有 .git，所以只證明分支的紅都在基底出現；沒派 mutator；design-scenes 測試暫寫 overlay.md 有極小的競態風險。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；fast suite 剩的 7 條紅在基底同樣是紅，不是這個分支造成。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，例如再派 mutator 驗測試能否失敗，或在完整 checkout 上重跑那 7 條。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build 讓測試不再暫寫真實的 scenes/ 目錄，需要 design-traits 能指到別的資料夾。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，不做任何改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 流程表 scenes 欄驗過了，進 Land 嗎？\n\n做了什麼：我重跑了 fast suite，也在這個分支的基底提交 (commit bf7ab47fc) 另外跑了一次，逐條比對紅項，並派一位 adversary 重查。\n結果：分支剩 7 條紅，全部在基底也是紅，分支獨有的紅是 0 條；上輪的 lint 問題與兩條壞測試已修好。\n要你決定：要你決定：現在進 Land，還是先停下。\n還沒驗過或有風險：基底是 git archive 解出的，沒有 .git，所以只證明分支的紅都在基底出現；沒派 mutator；design-scenes 測試暫寫 overlay.md 有極小的競態風險。": "Go to Land (Recommended)"
  }
}