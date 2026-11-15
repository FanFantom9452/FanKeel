{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，四組都建好了，進 verify 嗎？\n\n做了什麼：四組共十個 task 都已建好並提交，我另外補修了兩個由本次改動造成的紅燈（rejected.js 的匯出與 sources.md 少一列）。\n結果：fast suite 8567 過 5 敗；修掉兩條後相關測試全過，剩下三條紅燈是鄰居的未提交檔或 base 就有，不是這次造成的。\n要你決定：要不要現在進 verify，由 verify 實機驗 Desktop 的滑過與按下，並抽驗 Trovara 報告的數字。\n還沒驗過或有風險：Desktop 引擎是否真的把滑過送到透明 hit 層沒有驗過；Trovara 報告的分支數與計畫不同且 D 組沒有 reviewer；三條不屬於本次的紅燈仍在。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：驗 Pane 實機滑過與按下、抽驗 Trovara 報告數字、對 rejected.js 與 suite stall 做變異驗證。三條不屬於本次的紅燈會在 verify 一併列出。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：先處理那三條紅燈（要動鄰居的 judgement 檔與另一條舊的引用問題），但那不是這次改動造成的，可能碰到別的 session 的檔。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，所有 commit 已落地，下次從 verify 接手，不丟任何進度。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，四組都建好了，進 verify 嗎？\n\n做了什麼：四組共十個 task 都已建好並提交，我另外補修了兩個由本次改動造成的紅燈（rejected.js 的匯出與 sources.md 少一列）。\n結果：fast suite 8567 過 5 敗；修掉兩條後相關測試全過，剩下三條紅燈是鄰居的未提交檔或 base 就有，不是這次造成的。\n要你決定：要不要現在進 verify，由 verify 實機驗 Desktop 的滑過與按下，並抽驗 Trovara 報告的數字。\n還沒驗過或有風險：Desktop 引擎是否真的把滑過送到透明 hit 層沒有驗過；Trovara 報告的分支數與計畫不同且 D 組沒有 reviewer；三條不屬於本次的紅燈仍在。": "Go to Verify (Recommended)"
  }
}