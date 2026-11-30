{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 交棒判斷與 suite 找 session 已做完，整套 suite 因鎖未跑出，進 verify 嗎？\n\n做了什麼：我派了兩位實作者和一位 TODO 撰寫者做完設計的全部檔案，兩個程式範圍各由一位審查者看過，都回 clean。\n結果：Stop hook 現在跟 gate 用同一個交棒判斷，說過話不會解除；suite.js 與 rejected.js 在子目錄也找得到 session。相關測試全過。\n要你決定：你要決定是否在整套 fast suite 還沒跑出結果的情況下進 verify，讓 verify 再跑一次。\n還沒驗過或有風險：因為別的 session 一直占著 suite 的鎖，所以整套 fast suite 和全表 docs-check 都沒有結果；審查者也沒親眼看到變異讓測試變紅。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：它會再跑整套 suite 與 docs-check，並實際做變異。相關測試已全過，兩位審查者都回 clean。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再等別的 session 放掉 suite 的鎖，先拿到整套 fast suite 結果再進 verify。"
        },
        {
          "label": "暫停 Build",
          "description": "任務停在 build，已提交的三段變更留在這個 worktree 的分支，下次從 verify 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 交棒判斷與 suite 找 session 已做完，整套 suite 因鎖未跑出，進 verify 嗎？\n\n做了什麼：我派了兩位實作者和一位 TODO 撰寫者做完設計的全部檔案，兩個程式範圍各由一位審查者看過，都回 clean。\n結果：Stop hook 現在跟 gate 用同一個交棒判斷，說過話不會解除；suite.js 與 rejected.js 在子目錄也找得到 session。相關測試全過。\n要你決定：你要決定是否在整套 fast suite 還沒跑出結果的情況下進 verify，讓 verify 再跑一次。\n還沒驗過或有風險：因為別的 session 一直占著 suite 的鎖，所以整套 fast suite 和全表 docs-check 都沒有結果；審查者也沒親眼看到變異讓測試變紅。": "Go to Verify (Recommended)"
  }
}