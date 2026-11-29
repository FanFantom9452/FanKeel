{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，渲染瑕疵還在，怎麼處理？\n\n做了什麼：我們補拍了 412 寬度的 Escape 疊層，結果更多選單被明細蓋住，沒能在真頁面打開。\n結果：渲染審查仍是 fix：PM 五個分頁的頁首計數是空的、只有 3 列卻出現「再載 100 列」；Escape 疊層只有單元測試證據。\n要你決定：要回 Build 修計數與再載條件、接受瑕疵進 Land，還是先停下。\n還沒驗過或有風險：Escape 疊層在真頁面沒驗到，圖片 alt 沒驗到，套件結果沿用上一輪；進 Land 會帶著畫面瑕疵。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "接受 PM 分頁計數為空與多餘的「再載」按鈕，直接進 Land；這兩項會帶進主線。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build 修 PM 五個分頁的頁首計數與只有 3 列卻顯示「再載 100 列」，再重拍渲染。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停下，由你決定要修還是接受；目前沒有改動程式檔，只留下 scratch 裡的步驟檔與截圖。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，渲染瑕疵還在，怎麼處理？\n\n做了什麼：我們補拍了 412 寬度的 Escape 疊層，結果更多選單被明細蓋住，沒能在真頁面打開。\n結果：渲染審查仍是 fix：PM 五個分頁的頁首計數是空的、只有 3 列卻出現「再載 100 列」；Escape 疊層只有單元測試證據。\n要你決定：要回 Build 修計數與再載條件、接受瑕疵進 Land，還是先停下。\n還沒驗過或有風險：Escape 疊層在真頁面沒驗到，圖片 alt 沒驗到，套件結果沿用上一輪；進 Land 會帶著畫面瑕疵。": "暫停 (Recommended)"
  }
}