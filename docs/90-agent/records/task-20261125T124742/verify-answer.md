{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，21 of 22 範圍驗過，進 land？\n\n做了什麼：我派了 10 個 sonnet verifier、1 個 render reviewer、1 個 adversary，跑了 fast suite、docs-check 和 22 個 ledger 範圍的逐列驗證。\n結果：21 個範圍的程式與測試都對得上；壓縮摘要保留糾正的量測紀錄檔不存在；fast suite 7871 過、217 紅，我確認一部分是這輪之前就有的。\n要你決定：要決定是否照現況進 land，讓 land 的整套 suite 與使用者動手項目接手，或退回 build 補 壓縮量測紀錄。\n還沒驗過或有風險：7 個頁面 task 沒有 render ship 證明；沒有任何 mutation 驗證測試能失敗；217 紅裡約 178 個沒有逐個查原因。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land：land 會跑整套 suite，紅了就停；render 證明、壓縮量測紀錄、三個要你動手的 task 與付費 eval 都列在收工清單。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build：補壓縮量測紀錄檔，並重驗 217 紅裡沒名字的約 178 個；render 證明仍要等 fixture 起來。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：等 28889-28897 的 fixture 起來後補 render reviewer 的 ship 證明，再進 land。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在 verify，回來看 verify.md 的清單，決定進 land 還是退回 build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，21 of 22 範圍驗過，進 land？\n\n做了什麼：我派了 10 個 sonnet verifier、1 個 render reviewer、1 個 adversary，跑了 fast suite、docs-check 和 22 個 ledger 範圍的逐列驗證。\n結果：21 個範圍的程式與測試都對得上；壓縮摘要保留糾正的量測紀錄檔不存在；fast suite 7871 過、217 紅，我確認一部分是這輪之前就有的。\n要你決定：要決定是否照現況進 land，讓 land 的整套 suite 與使用者動手項目接手，或退回 build 補 壓縮量測紀錄。\n還沒驗過或有風險：7 個頁面 task 沒有 render ship 證明；沒有任何 mutation 驗證測試能失敗；217 紅裡約 178 個沒有逐個查原因。": "Go to Land (Recommended)"
  }
}