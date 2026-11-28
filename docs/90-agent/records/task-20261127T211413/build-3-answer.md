{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : gate 報告渲染器與 Pane 進度條，兩個缺口已修，進 verify 重驗？\n\n做了什麼：做了什麼：派兩位 opus 實作者修連結控制字元繞過與帶 serve 的字數上限，兩位審查者各查一輪。\n結果：結果：控制字元連結被擋，審查者試了 22 種開頭字元沒有一個會執行；每個受控階段在真實主機名下低於 2400，最高 2380。\n要你決定：要你決定：進 verify 重驗，還是先補三個低嚴重度備註？\n還沒驗過或有風險：沒驗到的：全套測試、真實瀏覽器、ledger 仍是 0 of 12；60 字元主機名加 station.link 為空時 build 區塊是 2403，我們裁定不測它；受控區塊不再明講「不要放進選項」。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗：連結控制字元已被擋，帶 serve 的區塊最高 2380 字。備註三項低嚴重度，留給 verify 判斷。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補備註：補 mid-href 控制字元測試，或把「不要放進選項」補回規則（要再省 20 字才放得下）。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，兩項修補已提交，回來再決定要不要進 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : gate 報告渲染器與 Pane 進度條，兩個缺口已修，進 verify 重驗？\n\n做了什麼：做了什麼：派兩位 opus 實作者修連結控制字元繞過與帶 serve 的字數上限，兩位審查者各查一輪。\n結果：結果：控制字元連結被擋，審查者試了 22 種開頭字元沒有一個會執行；每個受控階段在真實主機名下低於 2400，最高 2380。\n要你決定：要你決定：進 verify 重驗，還是先補三個低嚴重度備註？\n還沒驗過或有風險：沒驗到的：全套測試、真實瀏覽器、ledger 仍是 0 of 12；60 字元主機名加 station.link 為空時 build 區塊是 2403，我們裁定不測它；受控區塊不再明講「不要放進選項」。": "Go to Verify (Recommended)"
  }
}