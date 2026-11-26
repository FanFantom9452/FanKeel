{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : design reviewer for fankeel-design step 8，進 verify 嗎？\n\n做了什麼：我派實作者做完檔案表，派一位審查者看過，並照它的兩項意見修了舊的「自審」字樣。\n結果：design 報告少了 `- design-review:` 行，gate-check.js 與 hooks/gate.js 都會拒絕；指定的 369 項閘門測試全過。\n要你決定：你要決定是否進 verify。\n還沒驗過或有風險：全套測試輸出是空的，所以沒驗證；變異沒實跑；另有一個實作者暫存的 stash 項目還在共用清單。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，由它重跑全套測試並做變異檢查；不刪任何檔。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先把 SKILL.md 第 8 步的缺號重新編號。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，之後從 verify 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : design reviewer for fankeel-design step 8，進 verify 嗎？\n\n做了什麼：我派實作者做完檔案表，派一位審查者看過，並照它的兩項意見修了舊的「自審」字樣。\n結果：design 報告少了 `- design-review:` 行，gate-check.js 與 hooks/gate.js 都會拒絕；指定的 369 項閘門測試全過。\n要你決定：你要決定是否進 verify。\n還沒驗過或有風險：全套測試輸出是空的，所以沒驗證；變異沒實跑；另有一個實作者暫存的 stash 項目還在共用清單。": "Go to Verify (Recommended)"
  }
}