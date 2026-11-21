{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，帶著缺 render 判定的任務進 Verify 嗎？\n\n做了什麼：四組 build 回報收齊並跑了 fast suite 與 docs-check；M 組完成，N、F 組部分完成，D 組程式已在 main 但 ledger 未記完成。\n結果：suite 7448 過、2 紅；紅是未追蹤的 tiktok-sources.md 造成的頁數與 TikTok 測試，以及 contract.test.js 重跑仍紅。\n要你決定：要不要帶著缺 render 判定與九檔刪除未做的狀態進 Verify。\n還沒驗過或有風險：沒有整枝 review；D 與 N 的頁面任務缺 render 判定；contract.test.js 紅的原因未查；刪檔、重拍、remote chip 都留在收工清單。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 檢查已完成的 M、N、F 部分；D、I、G 與重拍已列入收工清單，suite 兩個紅也交給 Verify 判斷。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 先補 stale fixture 並重拍、查 contract.test.js 的紅；較慢，且刪檔仍被 hook 擋下。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，帶著缺 render 判定的任務進 Verify 嗎？\n\n做了什麼：四組 build 回報收齊並跑了 fast suite 與 docs-check；M 組完成，N、F 組部分完成，D 組程式已在 main 但 ledger 未記完成。\n結果：suite 7448 過、2 紅；紅是未追蹤的 tiktok-sources.md 造成的頁數與 TikTok 測試，以及 contract.test.js 重跑仍紅。\n要你決定：要不要帶著缺 render 判定與九檔刪除未做的狀態進 Verify。\n還沒驗過或有風險：沒有整枝 review；D 與 N 的頁面任務缺 render 判定；contract.test.js 紅的原因未查；刪檔、重拍、remote chip 都留在收工清單。": "Go to Verify (Recommended)"
  }
}