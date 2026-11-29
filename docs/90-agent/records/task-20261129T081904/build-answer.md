{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 注入縮減已改完，先跑 after eval 再進 verify 嗎？\n\n做了什麼：我刪了五句模糊的注入規則，把 design 那句換成輸出格式裡的 costliest: 一行，survey 讀文件那句留著，並同步改了測試、文件副本和行號。\n結果：相關測試 112 項全綠；快速套件只剩一項紅，是 main 上已有、本分支基底還沒有的 survey 紀錄，合併後會綠。\n要你決定：你要決定是否進 verify，並由 controller 先跑 after eval 與 before 對比。\n還沒驗過或有風險：after eval 還沒跑，也沒有題目測這七句；審查者的突變只靠讀碼對應，沒有實際執行；docs-check 還留 9 條 lib/stages.js 行號偏移。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify；請 controller 先跑 eval.js 產生 eval-after-cut-2.json 並與 before compare，verify 再檢查全套測試與突變。"
        },
        {
          "label": "Stay in Build",
          "description": "待決：九條 docs-check 行號偏移要不要這次就修；目前留著，因為多數在本次之前就偏了。"
        },
        {
          "label": "暫停 Build",
          "description": "先停；程式已 commit，after eval 尚未跑。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 注入縮減已改完，先跑 after eval 再進 verify 嗎？\n\n做了什麼：我刪了五句模糊的注入規則，把 design 那句換成輸出格式裡的 costliest: 一行，survey 讀文件那句留著，並同步改了測試、文件副本和行號。\n結果：相關測試 112 項全綠；快速套件只剩一項紅，是 main 上已有、本分支基底還沒有的 survey 紀錄，合併後會綠。\n要你決定：你要決定是否進 verify，並由 controller 先跑 after eval 與 before 對比。\n還沒驗過或有風險：after eval 還沒跑，也沒有題目測這七句；審查者的突變只靠讀碼對應，沒有實際執行；docs-check 還留 9 條 lib/stages.js 行號偏移。": "Go to Verify (Recommended)"
  }
}