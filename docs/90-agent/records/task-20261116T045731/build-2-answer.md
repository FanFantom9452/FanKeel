{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : dispatch.workflow，skill-size 上限被 claim 擋住，怎麼處理？\n\n做了什麼：三個 task 都完成並審過，整支 branch 也審過，修了 judge brief 的矛盾句與 subagents.md。\n結果：dispatch.workflow 開關、fanout 腳本與 await 交棒都在，相關測試全過；fast suite 仍紅 8 項。\n要你決定：要不要先進 verify？skill-size 測試的檔案被鄰居 claim，所以上限晚點才能調到 39500。\n還沒驗過或有風險：skill-size 測試因本次新增段落而紅；lib/stages.js 的過時註解沒改；dist 版尚未含新 key，要等 release。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify；skill-size 上限調整記到收工清單，等 claim 釋放後由 land 前補上。fast suite 會帶著一項本次造成的紅進 verify。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，等 tests/skill-size.test.js 的 claim 釋放後把上限調成 39500，再重跑 fast suite。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : dispatch.workflow，skill-size 上限被 claim 擋住，怎麼處理？\n\n做了什麼：三個 task 都完成並審過，整支 branch 也審過，修了 judge brief 的矛盾句與 subagents.md。\n結果：dispatch.workflow 開關、fanout 腳本與 await 交棒都在，相關測試全過；fast suite 仍紅 8 項。\n要你決定：要不要先進 verify？skill-size 測試的檔案被鄰居 claim，所以上限晚點才能調到 39500。\n還沒驗過或有風險：skill-size 測試因本次新增段落而紅；lib/stages.js 的過時註解沒改；dist 版尚未含新 key，要等 release。": "Go to Verify (Recommended)"
  }
}