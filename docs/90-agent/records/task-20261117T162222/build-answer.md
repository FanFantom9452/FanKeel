{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，收尾修正後進 verify？\n\n做了什麼：十二組都已完成，收尾時修了 9 條本次造成的紅燈與 3 處過時的 Pane 文字，並修了 docs 行號。\n結果：個別重跑那些測試都綠；收尾 commit 後整套重跑為 8 條紅（原 16），全是鄰居的未追蹤檔、先前就紅或環境負載。\n要你決定：是否接受剩下的紅燈進 verify（verify 會重跑整套），並把 ask entry 被自動壓縮的疑慮記成 TODO。\n還沒驗過或有風險：ask entry 被當成任務的疑慮未驗證；tiktok-sources.md 是鄰居檔，它讓 contract 與 seen 兩條仍紅。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "收尾修正先 commit，verify 重跑整套 suite；剩下的紅燈多半來自鄰居檔或先前就紅，verify 會逐條分辨。"
        },
        {
          "label": "Stay in Build",
          "description": "先處理 ask entry 在 inject.js 與 compact.ts 被當成任務的疑慮，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，commit 收尾修正後等你回來再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，收尾修正後進 verify？\n\n做了什麼：十二組都已完成，收尾時修了 9 條本次造成的紅燈與 3 處過時的 Pane 文字，並修了 docs 行號。\n結果：個別重跑那些測試都綠；收尾 commit 後整套重跑為 8 條紅（原 16），全是鄰居的未追蹤檔、先前就紅或環境負載。\n要你決定：是否接受剩下的紅燈進 verify（verify 會重跑整套），並把 ask entry 被自動壓縮的疑慮記成 TODO。\n還沒驗過或有風險：ask entry 被當成任務的疑慮未驗證；tiktok-sources.md 是鄰居檔，它讓 contract 與 seen 兩條仍紅。": "Go to Verify (Recommended)"
  }
}