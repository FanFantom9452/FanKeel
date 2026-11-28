{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 骨架截圖審查抽樣成立，要進收尾嗎？\n\n做了什麼：我開圖抽看 24 張保留與 9 張排除，查了 41 張進 git 縮圖的授權，拍了圖庫頁，並跑了 suite。\n結果：抽樣的判斷都成立，授權全是開源，只有 pretalx 那列的授權欄寫成 Apache-2.0（實為 AGPL-3.0）。\n要你決定：要直接收尾，還是先把那一格授權改正再收？\n還沒驗過或有風險：只抽看一部分圖，98 列無圖的排除理由沒法用圖驗證；suite 還有 2 個紅燈來自鄰居的檔案，不是本任務。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進收尾，verify-commit.md 會把漏掉的 index.html 與 rows.jsonl 一起提交；pretalx 授權欄寫錯一格，不影響圖能不能留。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在驗證，先把 10-ccc-fahrplan-38c3 的授權改成 AGPL-3.0 並重生索引，再收尾。"
        },
        {
          "label": "暫停",
          "description": "先停下；兩個生成檔的 commit 檔已寫好，suite 紅燈由鄰居 session 處理。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 骨架截圖審查抽樣成立，要進收尾嗎？\n\n做了什麼：我開圖抽看 24 張保留與 9 張排除，查了 41 張進 git 縮圖的授權，拍了圖庫頁，並跑了 suite。\n結果：抽樣的判斷都成立，授權全是開源，只有 pretalx 那列的授權欄寫成 Apache-2.0（實為 AGPL-3.0）。\n要你決定：要直接收尾，還是先把那一格授權改正再收？\n還沒驗過或有風險：只抽看一部分圖，98 列無圖的排除理由沒法用圖驗證；suite 還有 2 個紅燈來自鄰居的檔案，不是本任務。": "Go to Land (Recommended)"
  }
}