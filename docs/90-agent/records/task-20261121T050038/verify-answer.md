{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著未追蹤的 tiktok-sources.md 造成的兩個紅進 Land 嗎？\n\n做了什麼：跑了 fast suite、單跑 contract.test.js、docs-check，並查了兩個紅的來源。\n結果：suite 7449 過、2 紅；兩個紅都因未追蹤的 tiktok-sources.md 讓 docs/ 多算一頁，不是本任務造成。\n要你決定：要不要在沒有逐任務 verifier 與 adversary 覆核的情況下進 Land。\n還沒驗過或有風險：沒派 verifier 與 adversary；N 組收尾頁、F 組重拍與 D 組的 render 判定未做，tiktok-sources.md 要在 land 前處置。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "兩個紅與本任務無關；收工清單處理刪 tiktok-sources.md、九檔刪除與重拍。"
        },
        {
          "label": "Stay in Verify",
          "description": "留下來補派 verifier 與 adversary 逐任務覆核，較慢。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補 stale fixture 與重拍；刪檔仍被 hook 擋下。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，帶著未追蹤的 tiktok-sources.md 造成的兩個紅進 Land 嗎？\n\n做了什麼：跑了 fast suite、單跑 contract.test.js、docs-check，並查了兩個紅的來源。\n結果：suite 7449 過、2 紅；兩個紅都因未追蹤的 tiktok-sources.md 讓 docs/ 多算一頁，不是本任務造成。\n要你決定：要不要在沒有逐任務 verifier 與 adversary 覆核的情況下進 Land。\n還沒驗過或有風險：沒派 verifier 與 adversary；N 組收尾頁、F 組重拍與 D 組的 render 判定未做，tiktok-sources.md 要在 land 前處置。": "Go to Land (Recommended)"
  }
}