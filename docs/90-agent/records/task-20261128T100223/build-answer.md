{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 收集內部系統版型截圖，進 verify 檢查並看圖庫頁嗎？\n\n做了什麼：我拍了 46 張公開 demo 截圖，分成 11 類，寫了索引、資料、圖庫頁產生器與測試，並把 21 張開源縮圖放進 git。\n結果：design-sources 三支測試 25 過 0 敗，審查的 5 點意見都修了；審查後修正的 commit 還在等控制端提交。\n要你決定：你要決定是否進 verify，並到 station 上看過圖庫頁說可以。\n還沒驗過或有風險：第 3 類只拍到 2 張所以併入第 2 類，第 1 類兩張沒有左側欄，多個候選站在交棒後被擋沒拍，圖庫頁我沒開過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "核對 11 類索引與 46 列資料，並在 station 上開 skeletons.html 給你看；交棒後各站走建議選項。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補拍第 1 類或第 8、11 類較弱的例子；但瀏覽器啟動在交棒後被擋，可能拍不了。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡；next 記成 build 完成待你決定是否進 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 收集內部系統版型截圖，進 verify 檢查並看圖庫頁嗎？\n\n做了什麼：我拍了 46 張公開 demo 截圖，分成 11 類，寫了索引、資料、圖庫頁產生器與測試，並把 21 張開源縮圖放進 git。\n結果：design-sources 三支測試 25 過 0 敗，審查的 5 點意見都修了；審查後修正的 commit 還在等控制端提交。\n要你決定：你要決定是否進 verify，並到 station 上看過圖庫頁說可以。\n還沒驗過或有風險：第 3 類只拍到 2 張所以併入第 2 類，第 1 類兩張沒有左側欄，多個候選站在交棒後被擋沒拍，圖庫頁我沒開過。": "Go to Verify (Recommended)"
  }
}