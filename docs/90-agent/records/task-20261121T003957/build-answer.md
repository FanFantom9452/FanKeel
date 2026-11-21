{
  "questions": [
    {
      "header": "Build→Verify",
      "options": [
        {
          "description": "提交後再用 todo.js done 關掉那條 TODO；進 Verify 核對新測試真的會變紅，版本升級留到 land。",
          "label": "Go to Verify (Recommended)"
        },
        {
          "description": "留在 Build 先派 reviewer 並跑 suite.js --fast，補上這次沒做的檢查。",
          "label": "Stay in Build"
        },
        {
          "description": "先停在這裡，不進 Verify，之後再接續。",
          "label": "暫停"
        }
      ],
      "question": "Build -> Verify | fankeel : render 判定修正已就緒，要進 Verify 嗎？\n\n做了什麼：render 判定改成只在任務自己的 checkout 讀 git，共用主樹只看 claims；tune 的兩個邊角之前已提交。\n結果：新測試先紅後綠，render 相關 44 項測試全過；鄰座提交 station-ui 檔不再擋住只動非 UI 檔的任務。\n要你決定：是否進入 Verify；commit 後要用 todo.js done 關掉「render 判定｜算到別人 commit」那條 TODO。\n還沒驗過或有風險：沒派 reviewer、沒跑變異與 suite --fast；共用主樹超過 60 個 claims 時最舊的會被擠掉而漏判頁面。"
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : render 判定修正已就緒，要進 Verify 嗎？\n\n做了什麼：render 判定改成只在任務自己的 checkout 讀 git，共用主樹只看 claims；tune 的兩個邊角之前已提交。\n結果：新測試先紅後綠，render 相關 44 項測試全過；鄰座提交 station-ui 檔不再擋住只動非 UI 檔的任務。\n要你決定：是否進入 Verify；commit 後要用 todo.js done 關掉「render 判定｜算到別人 commit」那條 TODO。\n還沒驗過或有風險：沒派 reviewer、沒跑變異與 suite --fast；共用主樹超過 60 個 claims 時最舊的會被擠掉而漏判頁面。": "Go to Verify (Recommended)"
  }
}