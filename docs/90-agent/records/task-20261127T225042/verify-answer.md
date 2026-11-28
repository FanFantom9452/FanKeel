{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : PM 視角 station，是否把 R17 等缺口退回 build 補測試？\n\n做了什麼：六個 verifier、一個 adversary 和一個 render reviewer 檢查了 22 條需求，快速測試跑了 8374 條。\n結果：21 條成立，R17（305 寬的底部分頁列與全頁面板）沒有會失敗的測試，另有一個突變存活在 lib/thread.js:111。\n要你決定：退回 build 補這幾個測試，還是承認這些缺口直接進 audit。\n還沒驗過或有風險：畫面在 305 寬實際看起來是對的，缺的是會失敗的檢查；去批准按下後的狀態與全文展開沒有被真的點過，另有兩處 catch 靜默回空陣列。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit",
          "description": "直接進 audit：R17 與 lib/thread.js:111 的缺口帶著走，audit 時不會再補測試，畫面本身已在 305 寬看過是對的。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "退回 build 補測試與 305 寬的 render 步驟，因為 R17 沒成立；補完再回 verify，不動其他程式。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify 重跑：只在你認為某條證據需要再驗一次時選，不會改任何程式。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : PM 視角 station，是否把 R17 等缺口退回 build 補測試？\n\n做了什麼：六個 verifier、一個 adversary 和一個 render reviewer 檢查了 22 條需求，快速測試跑了 8374 條。\n結果：21 條成立，R17（305 寬的底部分頁列與全頁面板）沒有會失敗的測試，另有一個突變存活在 lib/thread.js:111。\n要你決定：退回 build 補這幾個測試，還是承認這些缺口直接進 audit。\n還沒驗過或有風險：畫面在 305 寬實際看起來是對的，缺的是會失敗的檢查；去批准按下後的狀態與全文展開沒有被真的點過，另有兩處 catch 靜默回空陣列。": "Back to Build (Recommended)"
  }
}