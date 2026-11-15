{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 卡頓取證，第二輪 build 修好了，進 verify？\n\n做了什麼：我修好了沒有基線快照時，卡頓報告的「程序」段仍印基線數字的問題，並補了一個在舊碼上會紅的測試。\n結果：快速套件 8535 通過、1 失敗；失敗的 land 測試單獨重跑 17 通過，是套件自己的程序造成的。\n要你決定：要不要進 verify，讓它重跑那四個突變檢查並確認 stall.md 的說法。\n還沒驗過或有風險：四個突變檢查尚未跑；沒有基線時「建議」保底句仍提到基線，reviewer 認為可以不改。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：修正已提交，reviewer clean，套件只剩一個與本次無關的環境性失敗；verify 會補跑那四個突變檢查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：例如要把沒有基線時的「建議」保底句也改掉，會多一輪小修，stall.md 目前沒有要求。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，修正已提交在這個任務的分支上，之後再接 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 卡頓取證，第二輪 build 修好了，進 verify？\n\n做了什麼：我修好了沒有基線快照時，卡頓報告的「程序」段仍印基線數字的問題，並補了一個在舊碼上會紅的測試。\n結果：快速套件 8535 通過、1 失敗；失敗的 land 測試單獨重跑 17 通過，是套件自己的程序造成的。\n要你決定：要不要進 verify，讓它重跑那四個突變檢查並確認 stall.md 的說法。\n還沒驗過或有風險：四個突變檢查尚未跑；沒有基線時「建議」保底句仍提到基線，reviewer 認為可以不改。": "Go to Verify (Recommended)"
  }
}