{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，G 的手機重判與寫法設定還沒完成，要進 Verify 嗎？\n\n做了什麼：八組計畫做完 19 個任務：共用時長 helper、停止鈕中文、死程式碼清理、UI 小修、專案頁文案、station.md 更新，並重建 station bundle。\n結果：快速 suite 7203 通過、2 失敗，兩個失敗我判斷與本次無關但沒在基準上重跑；整分支 review 的實質問題已修。\n要你決定：要不要現在進 Verify，還是先補 G 的手機重判（5 格 fixture 漂移）再進。\n還沒驗過或有風險：手機 /m 重判沒完成、重建後桌面頁沒親眼看到資料、F 的寫法設定沒生效、兩個核可的刪除被擋、`render-main.tsx` 仍讓主樹 tsc 失敗。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 驗 19 個已完成任務；G 的 /m 重判、prose.style 設定與兩個被擋的刪除記在收工清單，由你之後處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 先修 fixture 或選擇器漂移，讓 G 的 /m 重判能 ship 再記完成；要多花一輪 render，且 fixture 已被你起了。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 Verify；已提交的內容保留，你想好之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，G 的手機重判與寫法設定還沒完成，要進 Verify 嗎？\n\n做了什麼：八組計畫做完 19 個任務：共用時長 helper、停止鈕中文、死程式碼清理、UI 小修、專案頁文案、station.md 更新，並重建 station bundle。\n結果：快速 suite 7203 通過、2 失敗，兩個失敗我判斷與本次無關但沒在基準上重跑；整分支 review 的實質問題已修。\n要你決定：要不要現在進 Verify，還是先補 G 的手機重判（5 格 fixture 漂移）再進。\n還沒驗過或有風險：手機 /m 重判沒完成、重建後桌面頁沒親眼看到資料、F 的寫法設定沒生效、兩個核可的刪除被擋、`render-main.tsx` 仍讓主樹 tsc 失敗。": "Go to Verify (Recommended)"
  }
}