{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 手機版 /m 重新設計 15 個任務做完，進驗證嗎？\n\n做了什麼：我做完手機版 /m 重新設計的六組 15 個任務，並在三個 fixture 站審過整個頁面。\n結果：fast suite 7474 過 0 紅，station-ui 全套 1158 過，render 判定 ship，docs-check clean。\n要你決定：要不要進 Verify 驗證整個分支。\n還沒驗過或有風險：沒有真機驗證；閘門 sheet 的選項在第一屏下面；多個第二輪修正沒有再審一次。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "15 個任務都登記完成，suite 全綠、render 判定 ship；驗證會再審整個分支與 push 前的檢查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置：例如先處理 gate sheet 選項在第一屏下面的 polish。"
        },
        {
          "label": "暫停 — 先看過頁面再說",
          "description": "先停在這裡，你自己開 /m 看過再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 手機版 /m 重新設計 15 個任務做完，進驗證嗎？\n\n做了什麼：我做完手機版 /m 重新設計的六組 15 個任務，並在三個 fixture 站審過整個頁面。\n結果：fast suite 7474 過 0 紅，station-ui 全套 1158 過，render 判定 ship，docs-check clean。\n要你決定：要不要進 Verify 驗證整個分支。\n還沒驗過或有風險：沒有真機驗證；閘門 sheet 的選項在第一屏下面；多個第二輪修正沒有再審一次。": "Go to Verify (Recommended)"
  }
}