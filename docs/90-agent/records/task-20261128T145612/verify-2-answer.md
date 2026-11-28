{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : TODO 三段驗收，七個變異都殺掉了，--transcript 關了，進 Audit 嗎？\n\n做了什麼：我在被驗證的提交上重做了七個變異，並跑了快測試與一位審查者；七個變異都讓測試變紅，--transcript 繞過也確認關了。\n結果：七個變異全部被殺掉，快測試 8430 過、4 失敗，失敗與本變更無關（我只確認了其中一個是基底就有的 sources-doc）。\n要你決定：是否進 Audit，或先補偽造 session 的缺口，或先暫停。\n還沒驗過或有風險：agent 若自己寫 projects 底下的 jsonl 並用假 session id，done 仍會收；快測試 4 個失敗我沒逐個單獨重跑；變異沒涵蓋第一輪列的約 40 處與 pane、station、skills。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "七個測試缺口都有變紅的證據，快測試的失敗與本變更無關；偽造 session 的缺口記為風險，留給 Audit 看。"
        },
        {
          "label": "Back to Build",
          "description": "先補偽造 session 的缺口，例如要求 session 的 jsonl 檔名與 id 對上並加測試；會多一輪 build 與 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "再逐個單獨重跑快測試的 4 個失敗，確認都不是這次造成。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，不動任何檔案。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : TODO 三段驗收，七個變異都殺掉了，--transcript 關了，進 Audit 嗎？\n\n做了什麼：我在被驗證的提交上重做了七個變異，並跑了快測試與一位審查者；七個變異都讓測試變紅，--transcript 繞過也確認關了。\n結果：七個變異全部被殺掉，快測試 8430 過、4 失敗，失敗與本變更無關（我只確認了其中一個是基底就有的 sources-doc）。\n要你決定：是否進 Audit，或先補偽造 session 的缺口，或先暫停。\n還沒驗過或有風險：agent 若自己寫 projects 底下的 jsonl 並用假 session id，done 仍會收；快測試 4 個失敗我沒逐個單獨重跑；變異沒涵蓋第一輪列的約 40 處與 pane、station、skills。": "Go to Audit (Recommended)"
  }
}