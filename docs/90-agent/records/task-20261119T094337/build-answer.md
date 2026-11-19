{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : design 畫面入口關卡，帶著 pipeline.md 未驗證的一項進 verify 嗎？\n\n做了什麼：design 入口關卡的六組改動都做完了，12 項裡完成 11 項，fast suite 7296 過 0 敗。\n結果：design 現在畫之前固定問關卡 A 三題，選發散就畫四張草圖再問關卡 B，guard 擋掉沒問過的派工，手機一律問而不是看 render.json。\n要你決定：是否帶著 pipeline.md 那一項沒有畫面驗證，就進入 verify。\n還沒驗過或有風險：pipeline.md 的 mermaid 圖沒有人看過畫出來的樣子；新的 design 流程也沒有實機走過一次。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：十一項已 complete，suite 全綠。pipeline.md 的圖要在 verify 實際看過，沒有的話它會擋住。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：你先給一個能畫出 pipeline.md mermaid 圖的頁面路徑，我再請 render reviewer 驗證並 complete 最後一項。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，之後再回來；ledger 與提交都已保存，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : design 畫面入口關卡，帶著 pipeline.md 未驗證的一項進 verify 嗎？\n\n做了什麼：design 入口關卡的六組改動都做完了，12 項裡完成 11 項，fast suite 7296 過 0 敗。\n結果：design 現在畫之前固定問關卡 A 三題，選發散就畫四張草圖再問關卡 B，guard 擋掉沒問過的派工，手機一律問而不是看 render.json。\n要你決定：是否帶著 pipeline.md 那一項沒有畫面驗證，就進入 verify。\n還沒驗過或有風險：pipeline.md 的 mermaid 圖沒有人看過畫出來的樣子；新的 design 流程也沒有實機走過一次。": "Go to Verify (Recommended)"
  }
}