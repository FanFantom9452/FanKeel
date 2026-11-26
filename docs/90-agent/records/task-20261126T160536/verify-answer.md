{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : gate 圖真實測試四問題，有一個真失敗與渲染缺口，要退回 build 嗎？\n\n做了什麼：我跑了快速測試（8019 過、5 失敗）、GatePage 的 60 個測試（全過）、docs-check，並派了 1 個對手與 1 個 render reviewer。\n結果：有 1 個失敗是這條分支造成的：design.md 檔頭 upstream 欄位寫了路徑，讓 source 測試變紅；另外 4 個紅測試與分支無關。\n要你決定：你要決定退回 build 修 design.md 並補 gate 板子的渲染 fixture，還是照現況進 audit。\n還沒驗過或有風險：頁面上沒有人看過新的 gate 板子（fixture 沒有，render 回 fix），717px 與菱形 20 字只靠單元測試；short 欄位被 AskUserQuestion 接受與否沒查證。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "改掉 design.md 第 5 行的 upstream 欄位讓 source 測試轉綠，並補一個帶 gate.board 的 fixture 重拍；之後再回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再補查 base 上新測試是否變紅，不改程式。"
        },
        {
          "label": "Go to Audit",
          "description": "不修，直接進 audit；source 測試帶著 1 個新失敗、gate 板子沒在頁面上看過。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，之後回來決定是否退回 build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : gate 圖真實測試四問題，有一個真失敗與渲染缺口，要退回 build 嗎？\n\n做了什麼：我跑了快速測試（8019 過、5 失敗）、GatePage 的 60 個測試（全過）、docs-check，並派了 1 個對手與 1 個 render reviewer。\n結果：有 1 個失敗是這條分支造成的：design.md 檔頭 upstream 欄位寫了路徑，讓 source 測試變紅；另外 4 個紅測試與分支無關。\n要你決定：你要決定退回 build 修 design.md 並補 gate 板子的渲染 fixture，還是照現況進 audit。\n還沒驗過或有風險：頁面上沒有人看過新的 gate 板子（fixture 沒有，render 回 fix），717px 與菱形 20 字只靠單元測試；short 欄位被 AskUserQuestion 接受與否沒查證。": "Back to Build (Recommended)"
  }
}