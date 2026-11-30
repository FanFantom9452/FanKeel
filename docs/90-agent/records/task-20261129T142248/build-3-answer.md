{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第三輪修完，進 verify 嗎？\n\n做了什麼：我派 sonnet implementer 重新打包 station-v2、修左欄 title、改還欠的 gate 連結並給 fixture 補一個開著的關卡，再派 render 審查員重拍 work-card，第二次回 ship。\n結果：work-card 在 1600x1000 回 ship，F1、F2 都走通，focus 外框已進打包檔；card-facts、card-history、d-changes 照交棒代答的決定畫進 mockup。\n要你決定：要不要進 verify；進的話要用 --render 帶 render-ship-3.md，因為這輪改了頁面。\n還沒驗過或有風險：review 範本的三項新檢查因 SKILL.md 位元組上限沒加進去，只記了 TODO build-24；card-wait 還沒畫進 mockup；新畫的 mockup 經 render 審查回 fix/polish 三項沒修；還原 SKILL.md 後沒重跑整個 fast suite。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，用 render-ship-3.md 當 --render；打包檔、title、還欠連結、F2 都已修並拍到 ship。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：先決定 SKILL.md 位元組上限，把三項檢查加進 review，或把 card-wait 畫進 mockup。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡：修改都還沒提交，commit 檔已寫好；等你回來再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第三輪修完，進 verify 嗎？\n\n做了什麼：我派 sonnet implementer 重新打包 station-v2、修左欄 title、改還欠的 gate 連結並給 fixture 補一個開著的關卡，再派 render 審查員重拍 work-card，第二次回 ship。\n結果：work-card 在 1600x1000 回 ship，F1、F2 都走通，focus 外框已進打包檔；card-facts、card-history、d-changes 照交棒代答的決定畫進 mockup。\n要你決定：要不要進 verify；進的話要用 --render 帶 render-ship-3.md，因為這輪改了頁面。\n還沒驗過或有風險：review 範本的三項新檢查因 SKILL.md 位元組上限沒加進去，只記了 TODO build-24；card-wait 還沒畫進 mockup；新畫的 mockup 經 render 審查回 fix/polish 三項沒修；還原 SKILL.md 後沒重跑整個 fast suite。": "Go to Verify (Recommended)"
  }
}