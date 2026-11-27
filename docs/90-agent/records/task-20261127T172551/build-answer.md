{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，34 個任務已提交，進 Verify 驗證嗎？\n\n做了什麼：34 個任務全部提交，第二批審查、A 組 render 重審、E、K、G 重建都做完，快速 suite 的紅修到只剩兩條。\n結果：快速 suite 8302 過、2 紅，兩條紅都在鄰居檔；帳本因任務前就紅的 11 行 renameSync 沒有任何完成線。\n要你決定：要不要進 Verify 驗已提交的任務；這個 build 的 renameSync 基線紅與兩條鄰居紅留給你處理。\n還沒驗過或有風險：G3、J2、F1 步驟 7/8、F3、J3 尚未做；pane-todo 的開啟與 Escape 操作沒被 reviewer 看過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "驗已提交的 34 個任務；帳本沒有完成線是因為「ban-check｜基線全紅」這條 TODO 的基線紅，不是任務沒做。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先處理「ban-check｜基線全紅」的 11 行 renameSync，才能讓帳本登記完成；那會改動鄰居檔。"
        },
        {
          "label": "暫停",
          "description": "停在這裡；已提交的任務不受影響，收工清單還有 G3、J2、F1 步驟 7/8、F3、J3。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，34 個任務已提交，進 Verify 驗證嗎？\n\n做了什麼：34 個任務全部提交，第二批審查、A 組 render 重審、E、K、G 重建都做完，快速 suite 的紅修到只剩兩條。\n結果：快速 suite 8302 過、2 紅，兩條紅都在鄰居檔；帳本因任務前就紅的 11 行 renameSync 沒有任何完成線。\n要你決定：要不要進 Verify 驗已提交的任務；這個 build 的 renameSync 基線紅與兩條鄰居紅留給你處理。\n還沒驗過或有風險：G3、J2、F1 步驟 7/8、F3、J3 尚未做；pane-todo 的開啟與 Escape 操作沒被 reviewer 看過。": "Go to Verify (Recommended)"
  }
}