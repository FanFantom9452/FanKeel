{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點 11-26，webpush 私鑰檔有個窄缺口，進 land 還是退回 build？\n\n做了什麼：我跑了 fast suite 與 docs-check，派一個 adversary 查失敗名單、reviewer 紀錄與推播的安全面。\n結果：fast suite 7954 過、216 掛，216 條都不是本輪造成的；adversary 只推翻一條：webpush 私鑰檔先寫後改權限。\n要你決定：你要決定是先退回 build 修這個權限問題，還是接受它直接進 land。\n還沒驗過或有風險：我沒有逐 task 派 verifier、沒跑全套 suite、八份上游判斷沒逐條對照；真機鎖屏收推播也還沒人試。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "接受這個窄的權限缺口（只影響 POSIX 多使用者機器）直接進 land；README 頁數那條紅測試和兩個你的手留到收工清單。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "把 lib/webpush.js 的暫存檔改成建立時就帶 mode 0o600，修完再回 verify；這是唯一被推翻的一列，改動小。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify，補派逐 task 的 verifier 或重跑全套 suite 後再決定。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在這裡；next 設成：verify 結果在 verify.md，回來決定退回 build 修 webpush 權限或進 land。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點 11-26，webpush 私鑰檔有個窄缺口，進 land 還是退回 build？\n\n做了什麼：我跑了 fast suite 與 docs-check，派一個 adversary 查失敗名單、reviewer 紀錄與推播的安全面。\n結果：fast suite 7954 過、216 掛，216 條都不是本輪造成的；adversary 只推翻一條：webpush 私鑰檔先寫後改權限。\n要你決定：你要決定是先退回 build 修這個權限問題，還是接受它直接進 land。\n還沒驗過或有風險：我沒有逐 task 派 verifier、沒跑全套 suite、八份上游判斷沒逐條對照；真機鎖屏收推播也還沒人試。": "Back to Build (Recommended)"
  }
}