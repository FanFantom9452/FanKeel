{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 每任務檢查驗過了，兩個新防護缺口記 TODO 後進 land 嗎？\n\n做了什麼：在暫存 repo 真跑了設計的成功條件 1 到 5，跑了 fast 套件與 docs-check，派對手審查並由確認者複核，修掉一頁文件。\n結果：成功條件 1 到 6 成立，條件 7（Trovara）留給使用者；套件 8785 過、7 敗，其中一敗是這次造成的並已修，其餘六敗在鄰座的 TikTok、todo 頁與機器時序上。\n要你決定：要不要帶著兩個新防護缺口進 land（記成 TODO），或退回 build 一輪補上。\n還沒驗過或有風險：新缺口：任務提交若刪掉 task 層，complete 不會拒絕；檢查在工作樹跑，沒核對 HEAD 等於 sha。兩者都不在現行流程會踩到的路徑上，但沒有測試。EADDRINUSE 與 clean 兩個失敗沒在改前重跑；Trovara 沒驗。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "成功條件 1 到 6 都實跑成立，兩個新缺口併進「任務交件聯鎖｜三處防護缺口」那筆 TODO，Trovara 驗收留在收工清單。一頁 TODO 文件的修正已 commit。"
        },
        {
          "label": "Back to Build",
          "description": "多一輪 implementer 與 reviewer，補兩個新缺口與 TODO 的三條，之後仍要回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify：重跑 EADDRINUSE 與 clean 兩個失敗，確認它們在改前也是紅的，再決定。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定。程式碼已 commit，那頁 TODO 文件的修正也已 commit，什麼都不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 每任務檢查驗過了，兩個新防護缺口記 TODO 後進 land 嗎？\n\n做了什麼：在暫存 repo 真跑了設計的成功條件 1 到 5，跑了 fast 套件與 docs-check，派對手審查並由確認者複核，修掉一頁文件。\n結果：成功條件 1 到 6 成立，條件 7（Trovara）留給使用者；套件 8785 過、7 敗，其中一敗是這次造成的並已修，其餘六敗在鄰座的 TikTok、todo 頁與機器時序上。\n要你決定：要不要帶著兩個新防護缺口進 land（記成 TODO），或退回 build 一輪補上。\n還沒驗過或有風險：新缺口：任務提交若刪掉 task 層，complete 不會拒絕；檢查在工作樹跑，沒核對 HEAD 等於 sha。兩者都不在現行流程會踩到的路徑上，但沒有測試。EADDRINUSE 與 clean 兩個失敗沒在改前重跑；Trovara 沒驗。": "Go to Land (Recommended)"
  }
}