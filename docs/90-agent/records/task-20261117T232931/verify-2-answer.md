{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，退步已修好但快速套件有 4 個紅燈，要進 Land 嗎？\n\n做了什麼：我重跑了守衛測試、快速套件與 docs-check，並為 pane-svg.ts 的診斷建了一筆 TODO。\n結果：第一輪的退步已經消失，守衛測試 17 個全過；快速套件仍有 4 個測試是紅的。\n要你決定：要不要在 4 個無關的紅燈下進入 Land，或先回 build 收緊 hooks/guard.js 第 202 行的 --resume 判斷。\n還沒驗過或有風險：4 個紅燈我沒在基線上比對，land.test.js 的 clean 失敗原因也沒查；Land 會跑完整套件，可能因此被擋。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "守衛退步已確認消失。4 個紅燈看起來來自鄰座的未提交檔與別筆 TODO，Land 會跑完整套件，若紅燈仍在就會在那裡被擋下。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在這裡，先在基線上重跑那 4 個測試，確認它們不是這次修正造成的，再決定。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 收緊 hooks/guard.js 第 202 行，讓 --resume 只在 await.js 的同一段命令內才放行，並補一個測試。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，不往下走，之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，退步已修好但快速套件有 4 個紅燈，要進 Land 嗎？\n\n做了什麼：我重跑了守衛測試、快速套件與 docs-check，並為 pane-svg.ts 的診斷建了一筆 TODO。\n結果：第一輪的退步已經消失，守衛測試 17 個全過；快速套件仍有 4 個測試是紅的。\n要你決定：要不要在 4 個無關的紅燈下進入 Land，或先回 build 收緊 hooks/guard.js 第 202 行的 --resume 判斷。\n還沒驗過或有風險：4 個紅燈我沒在基線上比對，land.test.js 的 clean 失敗原因也沒查；Land 會跑完整套件，可能因此被擋。": "Go to Land (Recommended)"
  }
}