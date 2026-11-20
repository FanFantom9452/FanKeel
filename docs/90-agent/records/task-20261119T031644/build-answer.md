{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點 + station 版面重新設計，要進 verify 嗎？\n\n做了什麼：手機 /m 的現在頁與 session 頁、新 bundle 與 render.json 都做完，16 份計畫 14 份全完成，收尾審查找到的 CRLF、暫存檔、跨站寫檔三個問題也修了。\n結果：快速 suite 7374 過、5 紅（其中 4 支是這次以前就紅的，另一支 station-doc 已修待 commit），render 審查 ship，docs-check 乾淨。\n要你決定：要不要進 verify；被拒絕頁的字「連 <機器> 被拒絕」是 implementer 選的，需要你點頭；k-ready 與 l-bundle 各剩一個在 Pane 手動點的任務。\n還沒驗過或有風險：render 用替身 server 與 fixture，沒有用真的 28888；閘門釘住、改過的檔清單、有資料的額度只靠單元測試；Pane 的點與 hover 沒人試過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 對照計畫與程式；Pane 手動任務（k-ready 與 l-bundle 各一）與「被拒絕」用字留到收工清單，不擋 verify。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：你要現在確認「連 <機器> 被拒絕」的用字，或先把 Pane 的六個 tab 與 hover 點過再往下。"
        },
        {
          "label": "暫停",
          "description": "停在這裡不進 verify；所有 TODO 已記好，之後從 verify 接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點 + station 版面重新設計，要進 verify 嗎？\n\n做了什麼：手機 /m 的現在頁與 session 頁、新 bundle 與 render.json 都做完，16 份計畫 14 份全完成，收尾審查找到的 CRLF、暫存檔、跨站寫檔三個問題也修了。\n結果：快速 suite 7374 過、5 紅（其中 4 支是這次以前就紅的，另一支 station-doc 已修待 commit），render 審查 ship，docs-check 乾淨。\n要你決定：要不要進 verify；被拒絕頁的字「連 <機器> 被拒絕」是 implementer 選的，需要你點頭；k-ready 與 l-bundle 各剩一個在 Pane 手動點的任務。\n還沒驗過或有風險：render 用替身 server 與 fixture，沒有用真的 28888；閘門釘住、改過的檔清單、有資料的額度只靠單元測試；Pane 的點與 hover 沒人試過。": "Go to Verify (Recommended)"
  }
}