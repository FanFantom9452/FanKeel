{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : 記錄帳號，照這三個任務進 build？\n\n做了什麼：做了什麼：我把 design 拆成三個任務寫進 plan，lint 乾淨，一位審查員找到兩處漏改的測試，我已補上。\n結果：結果：環境變數與 login 一個任務，registry 的 accounts 一個任務，花費頁的 uuid 與雙鍵暱稱一個任務；因為三者不共用檔案，所以可以同時派三個 sonnet 實作者。\n要你決定：要你決定：照這份 plan 進 build，以及之後各站要不要自動走 Recommended。\n還沒驗過或有風險：還沒驗過或有風險：鄰座任務也改 registry.js，所以 build 前要先等它 land 再併 main；我沒驗 CLI 換帳號後 hook 會不會馬上讀到新帳號。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 並開始 build：先等鄰座 land 再併 main，然後同時派三個 sonnet 實作者；之後各站自動走 Recommended；不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同一份 plan 開始 build，但 build、verify、land 每站停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有未決的取捨；留下只為改任務切法或某一步的程式碼。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，next 設為「plan 待核准後進 build」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 記錄帳號，照這三個任務進 build？\n\n做了什麼：做了什麼：我把 design 拆成三個任務寫進 plan，lint 乾淨，一位審查員找到兩處漏改的測試，我已補上。\n結果：結果：環境變數與 login 一個任務，registry 的 accounts 一個任務，花費頁的 uuid 與雙鍵暱稱一個任務；因為三者不共用檔案，所以可以同時派三個 sonnet 實作者。\n要你決定：要你決定：照這份 plan 進 build，以及之後各站要不要自動走 Recommended。\n還沒驗過或有風險：還沒驗過或有風險：鄰座任務也改 registry.js，所以 build 前要先等它 land 再併 main；我沒驗 CLI 換帳號後 hook 會不會馬上讀到新帳號。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}