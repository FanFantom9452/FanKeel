{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : TODO 全表盤點，verify 的證據有缺口，進 audit 嗎？\n\n做了什麼：我跑了 fast suite、含 @slow 的完整 suite 與 docs-check，並把四條失敗單獨重跑確認。\n結果：沒有發現本 build 新造成的紅燈，完整 suite 7508 條中 6 條失敗，皆像是鄰居或舊檔造成，但其中兩條 @slow 我沒查原因。\n要你決定：要不要在進 audit 前補做對抗審查與 Mobile 第二輪 render 重判，還是接受現況進 audit。\n還沒驗過或有風險：沒派對抗 reviewer，Mobile render 的 ship 裁定是 build agent 自己改的、沒有獨立重判；整支 review 的七項 TODO 尚未開。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "接受現況：suite 沒有新紅燈，六條紅燈是鄰居或舊檔；對抗審查與 Mobile 重判留給 audit 與 TODO，風險是 Mobile 的 ship 裁定沒被獨立檢驗。"
        },
        {
          "label": "Stay in Verify",
          "description": "再留在 verify 補派對抗 reviewer 與 render reviewer 重判 Mobile，多一輪成本，但證據完整。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 把 Mobile 第二輪的 fix/polish 項目做掉再驗，適合你不接受那個 ship 裁定的時候。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，報告已寫好，稍後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : TODO 全表盤點，verify 的證據有缺口，進 audit 嗎？\n\n做了什麼：我跑了 fast suite、含 @slow 的完整 suite 與 docs-check，並把四條失敗單獨重跑確認。\n結果：沒有發現本 build 新造成的紅燈，完整 suite 7508 條中 6 條失敗，皆像是鄰居或舊檔造成，但其中兩條 @slow 我沒查原因。\n要你決定：要不要在進 audit 前補做對抗審查與 Mobile 第二輪 render 重判，還是接受現況進 audit。\n還沒驗過或有風險：沒派對抗 reviewer，Mobile render 的 ship 裁定是 build agent 自己改的、沒有獨立重判；整支 review 的七項 TODO 尚未開。": "Go to Audit (Recommended)"
  }
}