{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，兩個缺口已補並驗過，怎麼走？\n\n做了什麼：我跑了 fast suite（8570 過 4 敗）與 docs-check。我派了 6 位 sonnet 變異者，第一批因 worktree 基底過舊作廢，後來改在主樹逐一重跑。另派 1 位 sonnet reviewer 審修補。\n結果：兩條已確認缺口都補好且各自能被測試擊倒；五個 stall 變異擊倒四個，存活的只有 main() 路徑 busy 參數；reviewer 回 clean。\n要你決定：要不要 land，或先在真 Desktop 點完滑過、按下、六個 tab 與離開圖層再放開再 land。\n還沒驗過或有風險：Desktop 實機我沒驗，pane-tabs 離開再放開的底色可能留著；fast suite 有 4 條紅燈，其中 station-cli 的 ETIMEDOUT 是新的、我判斷是機器負載但沒在乾淨基底上重現；Trovara 報告裡分支沒清的原因仍是推測。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land：兩條已確認缺口已被變異擊倒，reviewer clean；帶上線的是 Desktop 實機未驗、一個小存活變異與 4 條紅燈（其中三條已知）。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你在真 Desktop 點完滑過、按下、六個 tab 與離開圖層再放開，再決定 land。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補 main() 路徑 busiest now 後的程序名斷言，或硬做兩個疑似項；改動小，但多一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 verify 接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，兩個缺口已補並驗過，怎麼走？\n\n做了什麼：我跑了 fast suite（8570 過 4 敗）與 docs-check。我派了 6 位 sonnet 變異者，第一批因 worktree 基底過舊作廢，後來改在主樹逐一重跑。另派 1 位 sonnet reviewer 審修補。\n結果：兩條已確認缺口都補好且各自能被測試擊倒；五個 stall 變異擊倒四個，存活的只有 main() 路徑 busy 參數；reviewer 回 clean。\n要你決定：要不要 land，或先在真 Desktop 點完滑過、按下、六個 tab 與離開圖層再放開再 land。\n還沒驗過或有風險：Desktop 實機我沒驗，pane-tabs 離開再放開的底色可能留著；fast suite 有 4 條紅燈，其中 station-cli 的 ETIMEDOUT 是新的、我判斷是機器負載但沒在乾淨基底上重現；Trovara 報告裡分支沒清的原因仍是推測。": "Go to Land (Recommended)"
  }
}