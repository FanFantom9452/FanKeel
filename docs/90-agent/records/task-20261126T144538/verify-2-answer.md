{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，本次造成的失敗已修好，整份套件沒跑成，要收工嗎？\n\n做了什麼：我確認 why.js 的多餘匯出已移除、fankeel-ask 已縮到 14393 bytes，並跑了 docs-check；整份 --fast 因鄰居佔著套件鎖沒跑成\n結果：本次造成的兩個失敗用單項測試確認已修好；剩下的失敗是舊 station 頁面被刪或鄰居造成，上輪已分類\n要你決定：要不要在整份 --fast 與 I 的三次完整套件都沒跑的情況下收工\n還沒驗過或有風險：整份套件總失敗數沒重測；沒派 adversary；三次完整套件與 E 組 render 判決沒做；docs-check 有 180 個舊的失效參照",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "收工；本次造成的兩項已用單項測試確認，「整套太慢，等閒時重量」那筆 TODO 留著，收工清單記「整份 --fast 與三次完整套件未跑」"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，等鄰居的套件鎖釋放、node.exe 降到 10 個以下後再重跑 --fast 與 I 的三次完整套件"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已提交的內容不受影響"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，本次造成的失敗已修好，整份套件沒跑成，要收工嗎？\n\n做了什麼：我確認 why.js 的多餘匯出已移除、fankeel-ask 已縮到 14393 bytes，並跑了 docs-check；整份 --fast 因鄰居佔著套件鎖沒跑成\n結果：本次造成的兩個失敗用單項測試確認已修好；剩下的失敗是舊 station 頁面被刪或鄰居造成，上輪已分類\n要你決定：要不要在整份 --fast 與 I 的三次完整套件都沒跑的情況下收工\n還沒驗過或有風險：整份套件總失敗數沒重測；沒派 adversary；三次完整套件與 E 組 render 判決沒做；docs-check 有 180 個舊的失效參照": "Go to Land (Recommended)"
  }
}