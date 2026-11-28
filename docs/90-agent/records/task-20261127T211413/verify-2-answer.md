{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : gate 報告渲染器與 Pane 進度條，安全洞與字數缺口要先修嗎？\n\n做了什麼：做了什麼：跑了快測，重現並確認對抗審查指出的連結安全洞，核對 12 個任務與渲染紀錄。\n結果：結果：快測 8331 過；但報告連結開頭帶控制字元就能繞過 javascript: 檢查，build 區塊在 station 運作時也超過 2400 字。\n要你決定：要你決定：先回 build 修這兩項，還是接受風險直接進 Audit？\n還沒驗過或有風險：沒驗到的：全套測試、docs-check 的 200 條提醒、打包檔、ledger 仍是 0 of 12；安全洞舊碼就有，但報告頁現在會顯示不可信文字。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build",
          "description": "回 build 修連結檢查（拒絕開頭控制字元，並加測試），再處理 build 區塊帶 serve 時超過 2400 字；修完再驗。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補跑全套測試或逐條查 docs-check 提醒後再決定。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；報告連結的 javascript: 繞過仍在，station 沒有 CSP，點開惡意報告連結會在 station 網域執行腳本。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在這裡：交棒後不能自動回 build，兩個缺口（連結控制字元繞過、帶 serve 時超過 2400 字）留給你回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : gate 報告渲染器與 Pane 進度條，安全洞與字數缺口要先修嗎？\n\n做了什麼：做了什麼：跑了快測，重現並確認對抗審查指出的連結安全洞，核對 12 個任務與渲染紀錄。\n結果：結果：快測 8331 過；但報告連結開頭帶控制字元就能繞過 javascript: 檢查，build 區塊在 station 運作時也超過 2400 字。\n要你決定：要你決定：先回 build 修這兩項，還是接受風險直接進 Audit？\n還沒驗過或有風險：沒驗到的：全套測試、docs-check 的 200 條提醒、打包檔、ledger 仍是 0 of 12；安全洞舊碼就有，但報告頁現在會顯示不可信文字。": "暫停 (Recommended)"
  }
}