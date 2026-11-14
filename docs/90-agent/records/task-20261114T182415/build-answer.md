{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Pane 的所有按鈕與排版調整，build 完成，進 verify？\n\n做了什麼：做了什麼：我把六列檔案表都做完，每列有 reviewer，審查發現修了幾輪，整條分支也審過一次，快速 suite 綠。\n結果：結果：Pane 有自己的語言設定，標頭、計數卡、花費卡、route 雙環都用 Svg，頁尾只剩一顆 station 鈕和一顆語言鈕，說明頁也改成新樣子。\n要你決定：要你決定：要不要進 verify，還是先留在 build 補實機看過的結果。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 縮放下的點擊層對不對、掃描線動畫播不播、workflow 花費的真實檔案格式，都沒有人實機看過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗證，Desktop 實機點擊與掃描線動畫留在 verify 一併看；現在 suite 綠、docs-check 乾淨。"
        },
        {
          "label": "Stay in Build",
          "description": "沒有還開著的決定；選這個代表你想先在 build 裡改某一塊，請在對話裡說。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 設成「build 完成待核准，等 verify」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Pane 的所有按鈕與排版調整，build 完成，進 verify？\n\n做了什麼：做了什麼：我把六列檔案表都做完，每列有 reviewer，審查發現修了幾輪，整條分支也審過一次，快速 suite 綠。\n結果：結果：Pane 有自己的語言設定，標頭、計數卡、花費卡、route 雙環都用 Svg，頁尾只剩一顆 station 鈕和一顆語言鈕，說明頁也改成新樣子。\n要你決定：要你決定：要不要進 verify，還是先留在 build 補實機看過的結果。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 縮放下的點擊層對不對、掃描線動畫播不播、workflow 花費的真實檔案格式，都沒有人實機看過。": "Go to Verify (Recommended)"
  }
}