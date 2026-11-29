{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，修正輪做完了，要進 Verify 嗎？\n\n做了什麼：我們修了標頭上限、空轉的 Escape 測試、舊數字和 sources-doc 紅燈，三組修正都已提交，並在 HEAD 重跑了快速套件。\n結果：快速套件 8598 通過、2 紅，這兩紅來自鄰近工作留下的檔案，不是這一版造成。\n要你決定：要進 Verify 重做 v3 渲染審查，還是先停下。\n還沒驗過或有風險：渲染審查還沒做；標頭上限在有鄰居行或 bounded 類別時可能仍超過 360；剩下兩項紅燈要等鄰近工作的擁有者處理。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，用有 ready 選擇器的逐頁拍法重做 v3 渲染審查；套件只剩兩項鄰近工作造成的紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先處理那兩項紅燈或標頭有鄰居行時的超量，但那兩項屬鄰近工作，改了可能碰到別人的檔案。"
        },
        {
          "label": "暫停",
          "description": "先停下，三組修正都已提交，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，修正輪做完了，要進 Verify 嗎？\n\n做了什麼：我們修了標頭上限、空轉的 Escape 測試、舊數字和 sources-doc 紅燈，三組修正都已提交，並在 HEAD 重跑了快速套件。\n結果：快速套件 8598 通過、2 紅，這兩紅來自鄰近工作留下的檔案，不是這一版造成。\n要你決定：要進 Verify 重做 v3 渲染審查，還是先停下。\n還沒驗過或有風險：渲染審查還沒做；標頭上限在有鄰居行或 bounded 類別時可能仍超過 360；剩下兩項紅燈要等鄰近工作的擁有者處理。": "Go to Verify (Recommended)"
  }
}