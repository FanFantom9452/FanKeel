{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : gate 圖真實測試四問題，render 判 ship，兩條低嚴重度發現要不要先修？\n\n做了什麼：我跑了快速測試（8020 過、4 失敗）、vitest、docs-check，並用 1 個 workflow 派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。\n結果：render reviewer 判 ship，412 寬標題 12px 可讀、提示一行；4 個紅測試與 vitest 的 Shell 失敗都不是這條分支造成；對手只擊破兩條低嚴重度的發現。\n要你決定：你要決定現在進 audit，還是退回 build 修那兩條低嚴重度的發現（一行 console.error 太吵、一則註解說過頭）。\n還沒驗過或有風險：shell 標頭的 tap 間距沒有 base 可比；拖曳選字只靠截圖；兩條低嚴重度發現不修就會帶進 audit。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；412 寬 86% 加滑動提示你已接受，兩條低嚴重度發現（console.error 太吵、註解說過頭）留給 audit 一併看。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補看 Shell.test.tsx 在主線何時開始紅，或再拍一次 base 比對 tap 間距。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build 修兩條低嚴重度發現，修完要再 verify 一輪；細節在報告的 adversary 一行。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，之後回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : gate 圖真實測試四問題，render 判 ship，兩條低嚴重度發現要不要先修？\n\n做了什麼：我跑了快速測試（8020 過、4 失敗）、vitest、docs-check，並用 1 個 workflow 派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。\n結果：render reviewer 判 ship，412 寬標題 12px 可讀、提示一行；4 個紅測試與 vitest 的 Shell 失敗都不是這條分支造成；對手只擊破兩條低嚴重度的發現。\n要你決定：你要決定現在進 audit，還是退回 build 修那兩條低嚴重度的發現（一行 console.error 太吵、一則註解說過頭）。\n還沒驗過或有風險：shell 標頭的 tap 間距沒有 base 可比；拖曳選字只靠截圖；兩條低嚴重度發現不修就會帶進 audit。": "Go to Audit (Recommended)"
  }
}