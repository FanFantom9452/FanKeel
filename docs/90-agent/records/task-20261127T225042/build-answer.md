{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 從 PM 視角重設 station，建完了，進 Verify 嗎？\n\n做了什麼：17 個任務全部建完並審過，整枝修正輪與 suite 修正也已提交，最後一次 fast suite 已在最新提交上跑完。\n結果：8373 過、2 失敗；那 2 個測試單獨跑都過，畫面審查員對 F1 到 F5 與六個 PM 頁給 ship。\n要你決定：使用者已說建完直接往下走，所以這關選 Go to Verify，不需要你再決定什麼。\n還沒驗過或有風險：整套 suite 裡兩個測試在負載下會紅，docs-check 還有起點就存在的舊紅（users.md 與 documents.md 的行號引用）；需求線 R 到證據在畫面上的實拍只靠審查員走過的 fixture。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "任務全完成、審查乾淨，接著驗收；兩個負載下才紅的測試與起點就有的舊 docs-check 紅會在 verify 照實列出。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置階段再改，例如先處理那兩個負載下才紅的測試；目前沒有未完成的任務。"
        },
        {
          "label": "暫停",
          "description": "先停住，不進 Verify，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 從 PM 視角重設 station，建完了，進 Verify 嗎？\n\n做了什麼：17 個任務全部建完並審過，整枝修正輪與 suite 修正也已提交，最後一次 fast suite 已在最新提交上跑完。\n結果：8373 過、2 失敗；那 2 個測試單獨跑都過，畫面審查員對 F1 到 F5 與六個 PM 頁給 ship。\n要你決定：使用者已說建完直接往下走，所以這關選 Go to Verify，不需要你再決定什麼。\n還沒驗過或有風險：整套 suite 裡兩個測試在負載下會紅，docs-check 還有起點就存在的舊紅（users.md 與 documents.md 的行號引用）；需求線 R 到證據在畫面上的實拍只靠審查員走過的 fixture。": "Go to Verify (Recommended)"
  }
}