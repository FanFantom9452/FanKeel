{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 換手｜細節一層層流失，冷讀重跑沒抓到 MISSING，回 build 修嗎？\n\n做了什麼：我跑了快速 suite（7511 過、0 敗）、腳本比對（23 筆 MISSING）、兩次 reader 冷讀重跑，也派了一位 adversary。\n結果：冷讀重跑兩次都是 0 MISSING，沒達到規格要求；design 的檢查只看回覆檔存不存在。\n要你決定：是否回 build 補冷讀檢查的力道、統一 words-only 規則、補 layout.md，再重跑冷讀。\n還沒驗過或有風險：沒做 mutation；reader 為何回 0 沒查明；todo.js new --from 可能誤擋，未實跑。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build：讓 design 檢查讀回覆內容並重跑 tally、統一 words-only 規則、補 layout.md，並調整冷讀 brief 後重跑；完成條件目前沒達成。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再重跑冷讀幾次、查 reader 為何回 0，再決定要不要回 build。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；冷讀重跑未過、design 檢查可被空回覆繞過會帶進去。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 verify 報告接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 換手｜細節一層層流失，冷讀重跑沒抓到 MISSING，回 build 修嗎？\n\n做了什麼：我跑了快速 suite（7511 過、0 敗）、腳本比對（23 筆 MISSING）、兩次 reader 冷讀重跑，也派了一位 adversary。\n結果：冷讀重跑兩次都是 0 MISSING，沒達到規格要求；design 的檢查只看回覆檔存不存在。\n要你決定：是否回 build 補冷讀檢查的力道、統一 words-only 規則、補 layout.md，再重跑冷讀。\n還沒驗過或有風險：沒做 mutation；reader 為何回 0 沒查明；todo.js new --from 可能誤擋，未實跑。": "Back to Build (Recommended)"
  }
}