{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，快測 6 個紅、四組任務未完成、render 判 fix，要怎麼處理？\n\n做了什麼：我讀完 15 組 verifier 的結果與 render 審查，跑了快測與 docs-check，並停掉 7 個 fixture 伺服器。\n結果：快測有 6 個測試紅，H、H2、J、L 還有任務未完成，render 判 fix，所以這輪不能收。\n要你決定：要不要回 Build 修紅測試與未完成任務，還是留在 Verify 先查紅測試是不是先前就有。\n還沒驗過或有風險：沒有派 adversary；我沒確認 6 個紅測試是這輪造成；slow 計時測試可能只是機器卡。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 修 6 個紅測試、補完 H、H2、J、L 的未完成任務、處理 TODO 列的焦點與列距，之後重新進 Verify"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 Verify 查紅測試是這輪造成還是先前就紅，並補派 adversary，不改程式"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你看過 verify/render.txt 與 suite.tap 再決定"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : TODO 全表盤點，快測 6 個紅、四組任務未完成、render 判 fix，要怎麼處理？\n\n做了什麼：我讀完 15 組 verifier 的結果與 render 審查，跑了快測與 docs-check，並停掉 7 個 fixture 伺服器。\n結果：快測有 6 個測試紅，H、H2、J、L 還有任務未完成，render 判 fix，所以這輪不能收。\n要你決定：要不要回 Build 修紅測試與未完成任務，還是留在 Verify 先查紅測試是不是先前就有。\n還沒驗過或有風險：沒有派 adversary；我沒確認 6 個紅測試是這輪造成；slow 計時測試可能只是機器卡。": "Back to Build (Recommended)"
  }
}