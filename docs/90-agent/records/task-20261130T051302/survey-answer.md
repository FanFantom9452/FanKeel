{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : Pane 無站台按鈕可啟動 station，接受 bounded 分類進 design？\n\n做了什麼：我讀了 Pane 底列、監控站按鈕和 station 啟動指令的程式碼，也跑了掃描。\n結果：現有程式已經有啟動指令和「忙碌中」的寫法可以重用，所以這件事歸為 bounded，下一步是 design。\n要你決定：你要決定是否接受 bounded 分類並進 design。\n還沒驗過或有風險：我沒有確認 Desktop 上能不能在背景跑 node，因為程式註解說這個呼叫只有 CLI 能用；design 要先驗證。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：design 畫出按鈕的四種狀態，並先確認 Desktop 能否在背景啟動 station。使用者地圖照舊。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，改分類或修正使用者地圖；不會多讀程式。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 survey 的結論接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : Pane 無站台按鈕可啟動 station，接受 bounded 分類進 design？\n\n做了什麼：我讀了 Pane 底列、監控站按鈕和 station 啟動指令的程式碼，也跑了掃描。\n結果：現有程式已經有啟動指令和「忙碌中」的寫法可以重用，所以這件事歸為 bounded，下一步是 design。\n要你決定：你要決定是否接受 bounded 分類並進 design。\n還沒驗過或有風險：我沒有確認 Desktop 上能不能在背景跑 node，因為程式註解說這個呼叫只有 CLI 能用；design 要先驗證。": "Go to Design (Recommended)"
  }
}