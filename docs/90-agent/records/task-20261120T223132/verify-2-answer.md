{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著已知缺口進 Land 嗎？\n\n做了什麼：我跑了 fast suite 與 docs-check，派了 24 個 verifier 與 1 個 adversary，再由 opus 確認推翻的列。\n結果：suite 是 7439 pass、2 fail，兩項都只因未追蹤的 tiktok-sources.md；沒有發現會壞的程式。\n要你決定：要帶著已知缺口進 Land，還是先回 Build 補 TODO 關閉與 chart-2 殘留。\n還沒驗過或有風險：因為 station-ui 沒裝 vitest 與 tsc，所有畫面測試都沒跑；舊頁沒刪、5 條 TODO 沒關也沒補。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；2 項紅燈、舊頁刪除、I 組、5 條沒關的 TODO、Files.css 的 chart-2 殘留與 render 審查都寫進收工清單。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你裝好 station-ui 依賴或解除刪檔與啟動 station 的限制後，補跑畫面測試再驗。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 關 5 條 TODO、改 chart-2 殘留、重跑 bundle 測試與突變；但舊頁刪除仍會被擋。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，等你決定怎麼處理缺口。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，帶著已知缺口進 Land 嗎？\n\n做了什麼：我跑了 fast suite 與 docs-check，派了 24 個 verifier 與 1 個 adversary，再由 opus 確認推翻的列。\n結果：suite 是 7439 pass、2 fail，兩項都只因未追蹤的 tiktok-sources.md；沒有發現會壞的程式。\n要你決定：要帶著已知缺口進 Land，還是先回 Build 補 TODO 關閉與 chart-2 殘留。\n還沒驗過或有風險：因為 station-ui 沒裝 vitest 與 tsc，所有畫面測試都沒跑；舊頁沒刪、5 條 TODO 沒關也沒補。": "Go to Land (Recommended)"
  }
}