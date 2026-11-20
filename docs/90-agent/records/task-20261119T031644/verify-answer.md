{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : TODO 全表盤點 + station 版面重新設計，進 audit 嗎？\n\n做了什麼：我跑了快速 suite、docs-check、bundle 大小檢查，並派一位審查員讀證據。\n結果：suite 7375 過、4 紅且都不在 station 檔；app.js 814765 在上限 841854 內；docs-check 沒有這次造成的新問題。\n要你決定：要不要在 audit 之前先重拍 render：最後修正 commit e1085f19c 之後沒拍過。\n還沒驗過或有風險：commit e1085f19c 的 CRLF 與跨站檢查只有單元測試；真的 28888、iOS、Pane 手動點與「被拒絕」用字都沒查。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；最後修正只動跨站檢查與 CRLF，有單元測試，未重拍 render 記在收工清單。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 在 commit e1085f19c 之後重拍 render 再回來，多花一輪。"
        },
        {
          "label": "暫停",
          "description": "停在 verify，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : TODO 全表盤點 + station 版面重新設計，進 audit 嗎？\n\n做了什麼：我跑了快速 suite、docs-check、bundle 大小檢查，並派一位審查員讀證據。\n結果：suite 7375 過、4 紅且都不在 station 檔；app.js 814765 在上限 841854 內；docs-check 沒有這次造成的新問題。\n要你決定：要不要在 audit 之前先重拍 render：最後修正 commit e1085f19c 之後沒拍過。\n還沒驗過或有風險：commit e1085f19c 的 CRLF 與跨站檢查只有單元測試；真的 28888、iOS、Pane 手動點與「被拒絕」用字都沒查。": "Go to Audit (Recommended)"
  }
}