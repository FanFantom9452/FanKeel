{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 換手｜四項退回都改完、冷讀重跑抓到 33 筆 MISSING，進 verify 重驗嗎？\n\n做了什麼：我讓 design 離開時讀冷讀回覆並重算、讓只有使用者原話的 TODO 也被擋、補了 layout.md，並改寫冷讀 brief 後重跑一次；派了 4 位 sonnet（3 位實作者、1 位 reader）。\n結果：快速 suite 7519 過、0 敗；冷讀重跑抓到 33 筆 MISSING，包含上次漏掉的「一題多選」理由。\n要你決定：是否回 verify 重驗這四項。\n還沒驗過或有風險：冷讀回覆沒存檔跑 tally，33 筆是手數、引用沒驗；部分新測試沒實際做 mutation 驗證變紅。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：重驗 design 檢查會擋空回覆、words-only 一致、layout 補齊，並用 mutation 補驗新測試。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：我先把冷讀回覆存檔跑 tally，並為剩下的測試做 mutation，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從這份 build 報告接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 換手｜四項退回都改完、冷讀重跑抓到 33 筆 MISSING，進 verify 重驗嗎？\n\n做了什麼：我讓 design 離開時讀冷讀回覆並重算、讓只有使用者原話的 TODO 也被擋、補了 layout.md，並改寫冷讀 brief 後重跑一次；派了 4 位 sonnet（3 位實作者、1 位 reader）。\n結果：快速 suite 7519 過、0 敗；冷讀重跑抓到 33 筆 MISSING，包含上次漏掉的「一題多選」理由。\n要你決定：是否回 verify 重驗這四項。\n還沒驗過或有風險：冷讀回覆沒存檔跑 tally，33 筆是手數、引用沒驗；部分新測試沒實際做 mutation 驗證變紅。": "Go to Verify (Recommended)"
  }
}