{
  "questions": [
    {
      "question": "Audit -> Land | fankeel : 交棒任務自己走完 land，這次造成的 7 條 moved 與一個前向連結要先修嗎？\n\n做了什麼：我跑了 docs-check、residue、docs-audit，並用 BASE 的檔案逐行比對 moved 發現，找出哪些是這次改動造成的。\n結果：這次造成 7 條 moved 引用行號跑掉（collisions、subagents、registry 三頁），另有一個決定頁缺前向連結；其餘發現在 BASE 就已存在。\n要你決定：是直接進 land，還是先修這 7 條引用與補一個前向連結。\n還沒驗過或有風險：bare-code 與 BASE 的對照只用檔案清單判斷，沒有在 BASE 重跑 docs-check；concepts.md 與 profile.md 落後的內容沒有逐句比對。",
      "header": "Audit→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "不修直接進 land。7 條 moved 只是行號漂移，不影響執行；前向連結與引用修正留給下一次 audit，風險是決定頁 21 行在這之前仍會讓人以為 merge 一律排隊。"
        },
        {
          "label": "Stay in Audit",
          "description": "先修再進 land：補 preanswered-gate.md:21 的前向連結，更新 7 條引用行號，重跑 docs-check。"
        },
        {
          "label": "暫停",
          "description": "停在 audit，不進 land 也不修；使用者回來後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Audit -> Land | fankeel : 交棒任務自己走完 land，這次造成的 7 條 moved 與一個前向連結要先修嗎？\n\n做了什麼：我跑了 docs-check、residue、docs-audit，並用 BASE 的檔案逐行比對 moved 發現，找出哪些是這次改動造成的。\n結果：這次造成 7 條 moved 引用行號跑掉（collisions、subagents、registry 三頁），另有一個決定頁缺前向連結；其餘發現在 BASE 就已存在。\n要你決定：是直接進 land，還是先修這 7 條引用與補一個前向連結。\n還沒驗過或有風險：bare-code 與 BASE 的對照只用檔案清單判斷，沒有在 BASE 重跑 docs-check；concepts.md 與 profile.md 落後的內容沒有逐句比對。": "Go to Land (Recommended)"
  }
}