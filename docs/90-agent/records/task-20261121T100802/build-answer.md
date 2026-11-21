{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，O、I 已完成、F 截圖未拍，進 Verify 嗎？\n\n做了什麼：O、I 兩組共五個 task 都做完、審過、進了 main，bundle 也重建了，三條 TODO 已關。\n結果：app.js 從 814,765 變成 743,381 bytes；station-ui 的 1103 個測試與 tsc 都過；快速測試 2 紅，來自鄰居的 tiktok-sources.md。\n要你決定：截圖那個 task 要先起四個測試 station，起程式被擋，要不要現在放行，或直接進 Verify 處理。\n還沒驗過或有風險：TodoPanel.css 在實機面板上沒拍過；三條截圖相關 TODO 還開著；快速測試 2 紅未處理。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "O、I 五個 task 與重建已進 main；截圖三條已記進收工清單，Verify 照目前狀態驗。"
        },
        {
          "label": "Stay in Build",
          "description": "先放行起 28888–28891，在 Build 補拍截圖並關那三條 TODO。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要補拍還是進 Verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，O、I 已完成、F 截圖未拍，進 Verify 嗎？\n\n做了什麼：O、I 兩組共五個 task 都做完、審過、進了 main，bundle 也重建了，三條 TODO 已關。\n結果：app.js 從 814,765 變成 743,381 bytes；station-ui 的 1103 個測試與 tsc 都過；快速測試 2 紅，來自鄰居的 tiktok-sources.md。\n要你決定：截圖那個 task 要先起四個測試 station，起程式被擋，要不要現在放行，或直接進 Verify 處理。\n還沒驗過或有風險：TodoPanel.css 在實機面板上沒拍過；三條截圖相關 TODO 還開著；快速測試 2 紅未處理。": "Go to Verify (Recommended)"
  }
}