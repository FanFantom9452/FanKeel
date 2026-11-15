{
  "questions": [
    {
      "question": "Audit -> Land | fankeel : 這批沒有文件失真，進 land 嗎？\n\n做了什麼：我跑了 docs-check、residue、docs-audit 與 survey --miss，查了 verify 留下的倖存突變，並派 1 位 reviewer 反駁我的結論。\n結果：這批沒有文件失真；stop-failure.js:26 的倖存突變是多餘守衛，不必補測試；只剩一處計畫行號筆誤與一個過期的流程圖區塊。\n要你決定：要你決定：現在進 land，還是先修那處筆誤與流程圖區塊。\n還沒驗過或有風險：knip 與 deptry 沒安裝所以沒跑；141 組 pairs 與 code 半邊三位 reviewer 沒派；12 個敗測是前人與鄰居造成，land 前仍紅。",
      "header": "Audit→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；away-stuck-a-delete.md:257 的行號筆誤與 pipeline.md:366 的流程圖區塊留給 land 後或下一批，都不影響執行。"
        },
        {
          "label": "Stay in Audit",
          "description": "留在 audit，派 fixer 改 440-824，並用 flows.js gen 重生 pipeline.md 的 hooks 區塊，再重跑 docs-check；共改兩檔。"
        },
        {
          "label": "暫停",
          "description": "先暫停；結果都在 audit.md，任務停在 audit。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Audit -> Land | fankeel : 這批沒有文件失真，進 land 嗎？\n\n做了什麼：我跑了 docs-check、residue、docs-audit 與 survey --miss，查了 verify 留下的倖存突變，並派 1 位 reviewer 反駁我的結論。\n結果：這批沒有文件失真；stop-failure.js:26 的倖存突變是多餘守衛，不必補測試；只剩一處計畫行號筆誤與一個過期的流程圖區塊。\n要你決定：要你決定：現在進 land，還是先修那處筆誤與流程圖區塊。\n還沒驗過或有風險：knip 與 deptry 沒安裝所以沒跑；141 組 pairs 與 code 半邊三位 reviewer 沒派；12 個敗測是前人與鄰居造成，land 前仍紅。": "Go to Land (Recommended)"
  }
}