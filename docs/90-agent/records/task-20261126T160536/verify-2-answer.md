{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : gate 圖真實測試四問題，412 寬板子被裁要修，退回 build 嗎？\n\n做了什麼：我跑了快速測試（8020 過、4 失敗）、docs-check，並派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。\n結果：上一輪的兩件事修好了，剩下 4 個紅測試與分支無關；但 412 寬時板子右側被裁、首屏只見約一半的組，render reviewer 判為出貨前要修。\n要你決定：你要決定退回 build 修 412 寬的板子開啟方式，還是接受現況進 audit。\n還沒驗過或有風險：render reviewer 沒讀設計檔，沒做 mockup 比對也沒拍 base；pele 載入失敗仍然沒有痕跡；板子是 fixture 檔，不是產生路徑畫出來的。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build",
          "description": "板子在 412 寬時改成開啟就符合畫面，並把提示文字改成觸控說法；順手可讓 pele 載入失敗留下痕跡，修完回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再補讀 design.md 做 mockup 比對並拍 base，確認 412 寬的問題是不是新造成的。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；手機首屏只看得到約一半的組，要使用者自己按「符合畫面」。"
        },
        {
          "label": "暫停 Verify (Recommended)",
          "description": "先停在這裡，等你決定：這輪 build 已退回過一次，再退回 build 要由你親自選。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : gate 圖真實測試四問題，412 寬板子被裁要修，退回 build 嗎？\n\n做了什麼：我跑了快速測試（8020 過、4 失敗）、docs-check，並派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。\n結果：上一輪的兩件事修好了，剩下 4 個紅測試與分支無關；但 412 寬時板子右側被裁、首屏只見約一半的組，render reviewer 判為出貨前要修。\n要你決定：你要決定退回 build 修 412 寬的板子開啟方式，還是接受現況進 audit。\n還沒驗過或有風險：render reviewer 沒讀設計檔，沒做 mockup 比對也沒拍 base；pele 載入失敗仍然沒有痕跡；板子是 fixture 檔，不是產生路徑畫出來的。": "暫停 Verify (Recommended)"
  }
}