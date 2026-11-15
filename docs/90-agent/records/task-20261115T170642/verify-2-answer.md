{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 分支管理驗證完，邊界測試與引用行號要退回 build 修嗎？\n\n做了什麼：我重跑了 fast suite（8746 過、6 敗）和 docs-check，派 4 個 verifier 逐組核對，再派 1 個對手審證據。\n結果：五組行為都有測試證據，6 個紅燈都是鄰座未提交檔案或別的 session 行程造成；但距離上限的兩個 `>=` 邊界變異存活，且分支讓十幾處文件引用行號失準。\n要你決定：要退回 build 補邊界測試並修引用行號，還是照原樣進 Land。\n還沒驗過或有風險：沒在真正乾淨的樹上重跑；task.js、profile.js、stages.js 的安全 lens 沒讀；land 階段字數剛好貼著上限。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "退回 build：補 branchgap.js 第 90、91 行的邊界測試，並修分支造成的引用行號失準。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：先在乾淨樹上重跑完整套件，並讀 task.js、profile.js、stages.js 的安全 lens。"
        },
        {
          "label": "Go to Land",
          "description": "不修直接進 land：行為都過，但 docs-check 留 51 行 moved，距離上限的邊界也沒測。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；成果與證據檔都在 .fankeel/build/task-20261115T170642/，沒有東西遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 分支管理驗證完，邊界測試與引用行號要退回 build 修嗎？\n\n做了什麼：我重跑了 fast suite（8746 過、6 敗）和 docs-check，派 4 個 verifier 逐組核對，再派 1 個對手審證據。\n結果：五組行為都有測試證據，6 個紅燈都是鄰座未提交檔案或別的 session 行程造成；但距離上限的兩個 `>=` 邊界變異存活，且分支讓十幾處文件引用行號失準。\n要你決定：要退回 build 補邊界測試並修引用行號，還是照原樣進 Land。\n還沒驗過或有風險：沒在真正乾淨的樹上重跑；task.js、profile.js、stages.js 的安全 lens 沒讀；land 階段字數剛好貼著上限。": "Back to Build (Recommended)"
  }
}