{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 背景瀏覽器紀錄器，修正輪缺 render 判決與 12 條位移引用，下一步？\n\n做了什麼：三個任務都完成，全分支審查提出六點，我核對後由一位實作者修了五點，並重跑 fast suite。\n結果：fast suite 8259 過 2 敗。兩敗來自別人的 todo 檔，另有 design 前言的引用。windows-hide 已轉綠。\n要你決定：要不要進 Verify。要先補修正輪的 render 判決與 12 條位移引用嗎？\n還沒驗過或有風險：修正輪沒有再經審查員，也沒有 render 判決，所以 ledger 沒記這一輪。docs 有 12 條引用行號已位移。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進驗證：修正輪只是 stderr 與註解，驗證會重審；12 條 docs 行號位移與 ledger 的 fix 紀錄留給驗證處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置：先補一輪 render 判決（需縮小 render 範圍）並跑 docs-moved.js 修引用，再進驗證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 背景瀏覽器紀錄器，修正輪缺 render 判決與 12 條位移引用，下一步？\n\n做了什麼：三個任務都完成，全分支審查提出六點，我核對後由一位實作者修了五點，並重跑 fast suite。\n結果：fast suite 8259 過 2 敗。兩敗來自別人的 todo 檔，另有 design 前言的引用。windows-hide 已轉綠。\n要你決定：要不要進 Verify。要先補修正輪的 render 判決與 12 條位移引用嗎？\n還沒驗過或有風險：修正輪沒有再經審查員，也沒有 render 判決，所以 ledger 沒記這一輪。docs 有 12 條引用行號已位移。": "Go to Verify (Recommended)"
  }
}