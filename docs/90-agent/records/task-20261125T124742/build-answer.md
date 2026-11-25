{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，22 of 32 完成，進 verify？\n\n做了什麼：做了什麼：我派了約 60 個 implementer 與 reviewer，把 12 組 32 個 task 寫完並 commit，ledger 記完成 22 個。\n結果：結果：3 個要你動手，7 個已審過但缺 render 判 ship；fast suite 的 227 紅裡約 190 個是舊 station 測試殘留，這輪造成的已修。\n要你決定：要你決定：照現況進 verify，由 verify 補 render 證明並問你 eval 付費跑一次，或先留在 build。\n還沒驗過或有風險：還沒驗過或有風險：station 的 fixture 沒起所以 7 個頁面 task 沒有 render ship；Pane 頁 render 判 fix；完整 suite 沒在最後一版上重跑。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：它會重跑 suite、補 render 證明，並問你 eval 付費跑一次；B、C、J 三個要你動手的 task 一起列給你。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：等 28889-28897 的 fixture 起來，我補 7 個頁面 task 的 render reviewer，再進 verify。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build，next 寫回來看 build.md 的收工清單，決定進 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，22 of 32 完成，進 verify？\n\n做了什麼：做了什麼：我派了約 60 個 implementer 與 reviewer，把 12 組 32 個 task 寫完並 commit，ledger 記完成 22 個。\n結果：結果：3 個要你動手，7 個已審過但缺 render 判 ship；fast suite 的 227 紅裡約 190 個是舊 station 測試殘留，這輪造成的已修。\n要你決定：要你決定：照現況進 verify，由 verify 補 render 證明並問你 eval 付費跑一次，或先留在 build。\n還沒驗過或有風險：還沒驗過或有風險：station 的 fixture 沒起所以 7 個頁面 task 沒有 render ship；Pane 頁 render 判 fix；完整 suite 沒在最後一版上重跑。": "Go to Verify (Recommended)"
  }
}