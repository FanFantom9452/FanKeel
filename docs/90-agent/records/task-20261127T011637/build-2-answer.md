{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Station 前端重新設計，要進 Verify 嗎？\n\n做了什麼：Station v3 的十八個計畫任務都已建並審過，兩輪渲染修正與收尾文件修正也已提交。\n結果：快速測試 8194 過；剩 seen.md 過期一項已重新產生，另有兩個埠與 claim 測試單獨重跑通過。\n要你決定：要不要進 Verify，並由您處理基線檔與渲染判決這兩項我無法在無人下完成的事。\n還沒驗過或有風險：最後兩輪修正沒有重新渲染重拍，七個頁面任務的 complete 仍缺渲染判決；F1 因真實 session 沒有可答的問題而沒走完；review 概覽在真實資料上很慢。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，由 verify 重跑渲染與測試；渲染判決、基線檔與 review 概覽太慢列在清單裡，由使用者在 verify 或收工時處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 再重拍一輪渲染並重新審；成本是多一輪 render reviewer，且 F1 仍需要一個有問題的等待中 session 才能走完。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，由您刪 task-check.json 重跑基線，並備好一個可答的關卡後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Station 前端重新設計，要進 Verify 嗎？\n\n做了什麼：Station v3 的十八個計畫任務都已建並審過，兩輪渲染修正與收尾文件修正也已提交。\n結果：快速測試 8194 過；剩 seen.md 過期一項已重新產生，另有兩個埠與 claim 測試單獨重跑通過。\n要你決定：要不要進 Verify，並由您處理基線檔與渲染判決這兩項我無法在無人下完成的事。\n還沒驗過或有風險：最後兩輪修正沒有重新渲染重拍，七個頁面任務的 complete 仍缺渲染判決；F1 因真實 session 沒有可答的問題而沒走完；review 概覽在真實資料上很慢。": "Go to Verify (Recommended)"
  }
}