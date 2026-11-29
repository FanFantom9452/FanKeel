{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 兩個畫面問題處理完，進 Verify 重拍嗎？\n\n做了什麼：我們修了 CrossTab 在短頁帶 next 時的「還有更多」與「再載 100 列」，重建了 v3 bundle，並替五個分頁的計數加了守門測試。\n結果：短頁問題有會變紅的測試；計數為空重現不出來所以沒改程式；快速套件 8597 通過、2 紅，兩個紅是上一輪就有的鄰近工作。\n要你決定：要進 Verify 重拍三個跨任務分頁與五個分頁的計數，還是先停下。\n還沒驗過或有風險：重建後沒有重拍真頁面；計數為空的真因是推測（第一次輪詢太慢），沒證實。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 重拍需求、Commit、證據與五個分頁的頁首計數，確認「還有更多」消失、計數在等輪詢回來後出現。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，例如先把計數為空的真因查清楚；目前沒有未完成的程式工作。"
        },
        {
          "label": "暫停",
          "description": "先停下，不進 Verify；目前程式與 bundle 都已提交，沒有未存的改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 兩個畫面問題處理完，進 Verify 重拍嗎？\n\n做了什麼：我們修了 CrossTab 在短頁帶 next 時的「還有更多」與「再載 100 列」，重建了 v3 bundle，並替五個分頁的計數加了守門測試。\n結果：短頁問題有會變紅的測試；計數為空重現不出來所以沒改程式；快速套件 8597 通過、2 紅，兩個紅是上一輪就有的鄰近工作。\n要你決定：要進 Verify 重拍三個跨任務分頁與五個分頁的計數，還是先停下。\n還沒驗過或有風險：重建後沒有重拍真頁面；計數為空的真因是推測（第一次輪詢太慢），沒證實。": "Go to Verify (Recommended)"
  }
}