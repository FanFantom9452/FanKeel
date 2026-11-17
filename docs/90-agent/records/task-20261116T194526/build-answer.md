{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : dispatch.workflow 補進 design 站，是否進 verify？\n\n做了什麼：design 站的 mockup 扇出已補上。設了 dispatch.workflow 時，主對話寫腳本、開 Workflow。說明與測試同步。\n結果：整分支審查 clean，三個相關測試檔全過。fast suite 8905 過、5 紅，都在無關的測試上。\n要你決定：是否進入 verify。\n還沒驗過或有風險：5 個紅沒在乾淨基準逐一對照。fanout.js 沒端到端實跑。新測試沒逐句變異驗證。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "審查 clean、相關測試全過；5 個無關的紅在主目錄也紅，由 verify 再對照基準與端到端跑 fanout.js。"
        },
        {
          "label": "Stay in Build",
          "description": "先在乾淨基準 worktree 逐一對照那 5 個紅，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : dispatch.workflow 補進 design 站，是否進 verify？\n\n做了什麼：design 站的 mockup 扇出已補上。設了 dispatch.workflow 時，主對話寫腳本、開 Workflow。說明與測試同步。\n結果：整分支審查 clean，三個相關測試檔全過。fast suite 8905 過、5 紅，都在無關的測試上。\n要你決定：是否進入 verify。\n還沒驗過或有風險：5 個紅沒在乾淨基準逐一對照。fanout.js 沒端到端實跑。新測試沒逐句變異驗證。": "Go to Verify (Recommended)"
  }
}