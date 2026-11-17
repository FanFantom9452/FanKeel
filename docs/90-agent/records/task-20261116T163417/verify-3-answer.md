{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，剩 21 個失敗都有歸屬，可以進 land 嗎？\n\n做了什麼：我重跑了一次全套（6904 通過、21 失敗），並單獨重跑上一輪 build 改過的 36 個測試，全部通過。\n結果：21 個失敗裡 13 個屬於五個要 git rm 的舊測試檔，8 個是舊紅燈或鄰居未提交的頁面，沒有一個來自這次修改。\n要你決定：要不要進 land，land 時一次 git rm 五個舊測試檔。\n還沒驗過或有風險：那 8 個舊紅燈我沒有追原因；沒有派 adversary；四個產品缺口（交給終端按鈕、手機 plain 欄等）還沒補。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；land 時 git rm 五個舊測試檔，13 個失敗隨之消失，其餘 8 個是舊紅燈與鄰居頁面，四個產品缺口另記 TODO。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：追那 8 個舊紅燈的原因，或補派 adversary 再看一次證據。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 land；報告與全套結果都留在這份 verify 報告裡。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，剩 21 個失敗都有歸屬，可以進 land 嗎？\n\n做了什麼：我重跑了一次全套（6904 通過、21 失敗），並單獨重跑上一輪 build 改過的 36 個測試，全部通過。\n結果：21 個失敗裡 13 個屬於五個要 git rm 的舊測試檔，8 個是舊紅燈或鄰居未提交的頁面，沒有一個來自這次修改。\n要你決定：要不要進 land，land 時一次 git rm 五個舊測試檔。\n還沒驗過或有風險：那 8 個舊紅燈我沒有追原因；沒有派 adversary；四個產品缺口（交給終端按鈕、手機 plain 欄等）還沒補。": "Go to Land (Recommended)"
  }
}