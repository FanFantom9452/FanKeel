{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，兩項修正已提交，要回 Verify 嗎？\n\n做了什麼：我把 why.js 兩個沒人用的匯出拿掉，並把 fankeel-ask 的 SKILL.md 從 15482 縮到 14393 bytes。\n結果：原本由本次造成的兩個失敗（匯出檢查、skill 大小上限）相關測試現在都過；修正已由 controller 提交。\n要你決定：要不要回 Verify 重跑 --fast 並收尾。\n還沒驗過或有風險：完整 --fast 套件這輪沒重跑，其餘約 218 個舊失敗與鄰居造成的失敗都沒動，I 組的三次完整套件仍沒做。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 Verify 重跑 --fast，確認本次造成的失敗歸零；其餘舊失敗照 verify.md 的分類處理。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build，例如要我先自己跑完整 --fast 再回去（要等很久）。"
        },
        {
          "label": "暫停",
          "description": "到此停下，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，兩項修正已提交，要回 Verify 嗎？\n\n做了什麼：我把 why.js 兩個沒人用的匯出拿掉，並把 fankeel-ask 的 SKILL.md 從 15482 縮到 14393 bytes。\n結果：原本由本次造成的兩個失敗（匯出檢查、skill 大小上限）相關測試現在都過；修正已由 controller 提交。\n要你決定：要不要回 Verify 重跑 --fast 並收尾。\n還沒驗過或有風險：完整 --fast 套件這輪沒重跑，其餘約 218 個舊失敗與鄰居造成的失敗都沒動，I 組的三次完整套件仍沒做。": "Go to Verify (Recommended)"
  }
}