{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 修正已提交，進 verify 重驗嗎？\n\n做了什麼：做了什麼：這輪修了 ledger lint 把提醒算成 finding 的問題、兩個壞掉的測試與一個文件行號，重跑 fast suite 並派一位 reviewer。\n結果：結果：這次改動的測試全綠；fast suite 還有 9 條紅，我沒碰那些檔案，從 14 條降到 9 條。\n要你決定：要你決定：現在進 verify，還是先停下。\n還沒驗過或有風險：還沒驗過或有風險：9 條紅沒在舊基底逐條重跑；reviewer 指的卡片迴圈零次與暫寫 overlay.md 兩點我沒修，因為屬已延後的範圍。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗；這次改的測試都綠，剩下 9 條紅的檔案這次沒改。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先把卡片迴圈零次與暫寫 overlay.md 兩點也補上，需要讓 design-traits 能指到別的資料夾。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡；修正已提交，不再改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 修正已提交，進 verify 重驗嗎？\n\n做了什麼：做了什麼：這輪修了 ledger lint 把提醒算成 finding 的問題、兩個壞掉的測試與一個文件行號，重跑 fast suite 並派一位 reviewer。\n結果：結果：這次改動的測試全綠；fast suite 還有 9 條紅，我沒碰那些檔案，從 14 條降到 9 條。\n要你決定：要你決定：現在進 verify，還是先停下。\n還沒驗過或有風險：還沒驗過或有風險：9 條紅沒在舊基底逐條重跑；reviewer 指的卡片迴圈零次與暫寫 overlay.md 兩點我沒修，因為屬已延後的範圍。": "Go to Verify (Recommended)"
  }
}