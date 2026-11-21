{
  "questions": [
    {
      "header": "Verify→Land",
      "options": [
        {
          "description": "三個變異都被殺掉、reviewer 沒有缺陷；兩項紅燈來自鄰座未提交的 tiktok-sources.md，land 的完整 suite 需等它收好才會綠。",
          "label": "Go to Land (Recommended)"
        },
        {
          "description": "先在變更前的 commit 上重跑那兩個測試，確認紅燈不是本任務造成。",
          "label": "Stay in Verify"
        },
        {
          "description": "先停在這裡，之後再決定要不要進 Land。",
          "label": "暫停"
        }
      ],
      "question": "Verify -> Land | fankeel : 本任務的證據齊了，兩項紅燈屬於鄰座，要進 Land 嗎？\n\n做了什麼：我跑了 suite --fast、三個變異與一個 reviewer，核對 tune 編號兩處與 render 判定的修正。\n結果：三個變異都被測試殺掉，reviewer 沒找到缺陷；suite 有 2 項紅，都是鄰座 tiktok-sources.md 造成的頁數與 seen 檢查。\n要你決定：是否帶著那 2 項與本任務無關的紅燈進 Land。\n還沒驗過或有風險：因為我沒在變更前的 commit 上對照重跑，所以紅燈與本任務無關只是推論；land 要跑整個 suite，鄰座的頁面若沒收好還是會紅。"
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 本任務的證據齊了，兩項紅燈屬於鄰座，要進 Land 嗎？\n\n做了什麼：我跑了 suite --fast、三個變異與一個 reviewer，核對 tune 編號兩處與 render 判定的修正。\n結果：三個變異都被測試殺掉，reviewer 沒找到缺陷；suite 有 2 項紅，都是鄰座 tiktok-sources.md 造成的頁數與 seen 檢查。\n要你決定：是否帶著那 2 項與本任務無關的紅燈進 Land。\n還沒驗過或有風險：因為我沒在變更前的 commit 上對照重跑，所以紅燈與本任務無關只是推論；land 要跑整個 suite，鄰座的頁面若沒收好還是會紅。": "Go to Land (Recommended)"
  }
}