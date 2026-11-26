{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 流程表 scenes 欄已做完，進 verify 嗎？\n\n做了什麼：做了什麼：一個 sonnet implementer 改完 8 個檔，已提交；一位 reviewer 整枝審查回 clean。\n結果：結果：scenes 欄、詞表、--scene 與流程表檢查都已實作，相關 23 條測試通過，SKILL.md 沒超過上限。\n要你決定：要你決定：照這樣進 verify，讓 verify 補跑完整測試。\n還沒驗過或有風險：還沒驗過或有風險：sources-doc 測試因別的任務的紀錄而紅；完整 fast suite 沒在此跑完；--scene 沒手動執行。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 跑完整測試並驗證各條檢查；sources-doc 的紅屬別的任務，會在那裡再確認。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理 sources-doc 的紅或手動跑 --scene；會多花一輪。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡；程式已提交，不再改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 流程表 scenes 欄已做完，進 verify 嗎？\n\n做了什麼：做了什麼：一個 sonnet implementer 改完 8 個檔，已提交；一位 reviewer 整枝審查回 clean。\n結果：結果：scenes 欄、詞表、--scene 與流程表檢查都已實作，相關 23 條測試通過，SKILL.md 沒超過上限。\n要你決定：要你決定：照這樣進 verify，讓 verify 補跑完整測試。\n還沒驗過或有風險：還沒驗過或有風險：sources-doc 測試因別的任務的紀錄而紅；完整 fast suite 沒在此跑完；--scene 沒手動執行。": "Go to Verify (Recommended)"
  }
}