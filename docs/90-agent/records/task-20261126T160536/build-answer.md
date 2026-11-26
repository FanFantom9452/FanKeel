{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 圖真實測試四問題，9 個 task 做完，要進 verify 嗎？\n\n做了什麼：我把 9 個 task 都做完並標 complete，整條分支審查又找到一個真缺陷（build order 丟組）並修好；快速測試跑過一次。\n結果：gate 頁現在會從報告自動畫出關卡圖，11 組總覽寬 717px；plan index 的撞名與依賴也擋得住。\n要你決定：你要決定是先把還沒 commit 的 skill-size 上限提交後進 verify，還是留在 build。\n還沒驗過或有風險：快速測試還有 5 個失敗，都不在這條分支改的檔案；GatePage 的新測試沒跑過（沒有 vitest）；tests/skill-size.test.js 的修改還沒 commit。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "先 commit skill-size 上限那一筆，再進 verify；5 個失敗的舊測試與沒跑過的 GatePage 測試由 verify 再查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理那 5 個不是這條分支的失敗測試再往下。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 設成「build 完成，回來決定是否進 verify」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 圖真實測試四問題，9 個 task 做完，要進 verify 嗎？\n\n做了什麼：我把 9 個 task 都做完並標 complete，整條分支審查又找到一個真缺陷（build order 丟組）並修好；快速測試跑過一次。\n結果：gate 頁現在會從報告自動畫出關卡圖，11 組總覽寬 717px；plan index 的撞名與依賴也擋得住。\n要你決定：你要決定是先把還沒 commit 的 skill-size 上限提交後進 verify，還是留在 build。\n還沒驗過或有風險：快速測試還有 5 個失敗，都不在這條分支改的檔案；GatePage 的新測試沒跑過（沒有 vitest）；tests/skill-size.test.js 的修改還沒 commit。": "Go to Verify (Recommended)"
  }
}