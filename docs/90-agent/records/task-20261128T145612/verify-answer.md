{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : TODO 三段驗收，驗證有六個存活變異和一個 --transcript 繞過，要往哪走？\n\n做了什麼：我對 lib/todolint.js 與 lib/todo.js 的檢查做了 77 次單行變異，跑了快測試、對抗者和確認者。\n結果：71 次變異被測試殺掉、6 次活下來；快測試 8426 過 3 失敗，三個都不是這次造成。\n要你決定：是回 build 補六個沒有測試的邊界和 --transcript 繞過，還是接受缺口直接進 audit。\n還沒驗過或有風險：Pane 詳情有沒有顯示驗收沒驗到（沒有 mockup）；E、F、G 組的 complete 沒記；變異只涵蓋 lint 與 close，沒涵蓋 pane、station、skills。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit",
          "description": "照現況進 audit：六個沒有測試的邊界與 --transcript 繞過帶著走，audit 會看到它們，但之後不容易再回頭補。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "退回 build 補六個邊界測試並收緊 --transcript，因為 done 的擋人規則靠這些測試才算真的擋住。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，你看完報告再決定；不會動任何檔案。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : TODO 三段驗收，驗證有六個存活變異和一個 --transcript 繞過，要往哪走？\n\n做了什麼：我對 lib/todolint.js 與 lib/todo.js 的檢查做了 77 次單行變異，跑了快測試、對抗者和確認者。\n結果：71 次變異被測試殺掉、6 次活下來；快測試 8426 過 3 失敗，三個都不是這次造成。\n要你決定：是回 build 補六個沒有測試的邊界和 --transcript 繞過，還是接受缺口直接進 audit。\n還沒驗過或有風險：Pane 詳情有沒有顯示驗收沒驗到（沒有 mockup）；E、F、G 組的 complete 沒記；變異只涵蓋 lint 與 close，沒涵蓋 pane、station、skills。": "Back to Build (Recommended)"
  }
}