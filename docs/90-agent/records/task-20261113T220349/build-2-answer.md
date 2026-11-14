{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，兩項修正已完成，帶著 2 個非本輪造成的失敗進 verify 嗎？\n\n做了什麼：改好 audit skill 的段落順序，並補上讓 landlog 變異變紅的測試。\n結果：兩項修正的測試都通過，快速套件剩 2 個失敗，皆非本輪改動造成。\n要你決定：是否帶著這 2 個失敗與 1 個失效的 todo 引用進 verify。\n還沒驗過或有風險：commit 後沒重跑套件；port 測試受使用者 station 影響，sources-doc 失敗來自鄰近任務。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "兩項退回問題已修好；剩下的 port 測試與 sources-doc 失敗不是這輪改動造成，verify 會再跑一次確認。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理那筆 brain 用 sonnet 或 opus 的 TODO 條目失效的行號引用與 sources-doc 失敗。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，兩項修正已完成，帶著 2 個非本輪造成的失敗進 verify 嗎？\n\n做了什麼：改好 audit skill 的段落順序，並補上讓 landlog 變異變紅的測試。\n結果：兩項修正的測試都通過，快速套件剩 2 個失敗，皆非本輪改動造成。\n要你決定：是否帶著這 2 個失敗與 1 個失效的 todo 引用進 verify。\n還沒驗過或有風險：commit 後沒重跑套件；port 測試受使用者 station 影響，sources-doc 失敗來自鄰近任務。": "Go to Verify (Recommended)"
  }
}