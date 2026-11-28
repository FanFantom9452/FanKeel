{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 索引與圖庫頁核對完，進 land 嗎？\n\n做了什麼：我核對了 11 類索引、46 列資料與授權，並在 station 網址上拍了圖庫頁，確認縮圖都載入。\n結果：design-sources 測試 7 過 0 敗；整套快速測試 8309 過 1 敗，紅的 tests/source.test.js 在 main 上也紅，與本任務無關。\n要你決定：你要決定是否進 land；完成標準是你親自看過圖庫頁並說可以，這由控制端另外問你。\n還沒驗過或有風險：測試只數 jsonl 列數、不驗 md 例子與標籤；md 有 4 個 seen 數字在 jsonl 找不到出處；第 11、12 類沒在截圖內看到；沒做突變測試。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land 合併；紅的 source.test.js 與 sources-doc.test.js 在 main 上同樣紅，不是本任務造成。圖庫頁要你看過說可以，由控制端另問。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，不改結論；可再核對那 4 個 seen 數字的出處或打開圖庫頁後再決定。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡；next 記成 verify 完成待你看圖庫頁。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 索引與圖庫頁核對完，進 land 嗎？\n\n做了什麼：我核對了 11 類索引、46 列資料與授權，並在 station 網址上拍了圖庫頁，確認縮圖都載入。\n結果：design-sources 測試 7 過 0 敗；整套快速測試 8309 過 1 敗，紅的 tests/source.test.js 在 main 上也紅，與本任務無關。\n要你決定：你要決定是否進 land；完成標準是你親自看過圖庫頁並說可以，這由控制端另外問你。\n還沒驗過或有風險：測試只數 jsonl 列數、不驗 md 例子與標籤；md 有 4 個 seen 數字在 jsonl 找不到出處；第 11、12 類沒在截圖內看到；沒做突變測試。": "Go to Land (Recommended)"
  }
}