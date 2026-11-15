{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Desktop Pane key 修正已 commit，進 verify 嗎？\n\n做了什麼：做了什麼：實作者改了 Client 的 key 並加測試，我跑了 fast suite 與 docs-check。\n結果：結果：commit 32d80f901，suite 8449 通過 0 失敗；docs-check 剩 5 筆舊 todo 連結，與這次無關。\n要你決定：要你決定：是否進 verify。\n還沒驗過或有風險：還沒驗過或有風險：沒有在真實 Desktop 跑引擎探針，也沒另派 reviewer。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "核准：進 verify 檢查 key 改動、新測試，並可用引擎探針在 Desktop 上實測。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如想先補派 reviewer 或讓有任務視圖也產生卡片 Client 的測試。"
        },
        {
          "label": "暫停",
          "description": "先不動；next 設成「進 verify：Pane Client key 修正 commit 32d80f901」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Desktop Pane key 修正已 commit，進 verify 嗎？\n\n做了什麼：做了什麼：實作者改了 Client 的 key 並加測試，我跑了 fast suite 與 docs-check。\n結果：結果：commit 32d80f901，suite 8449 通過 0 失敗；docs-check 剩 5 筆舊 todo 連結，與這次無關。\n要你決定：要你決定：是否進 verify。\n還沒驗過或有風險：還沒驗過或有風險：沒有在真實 Desktop 跑引擎探針，也沒另派 reviewer。": "Go to Verify (Recommended)"
  }
}