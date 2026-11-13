{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 背景瀏覽器紀錄器，三項回修已完成，進 Verify 嗎？\n\n做了什麼：我修了 owners 在上層程序都已結束時誤報失敗的問題並補測試，把判決檔提交進版本庫，把設計檔的 source 路徑加上反引號，更新了 11 條移動的行號引用。\n結果：fast suite 8260 過、2 敗，兩個敗都不是這次造成：todo-check 的一條舊引用早於本任務，source 測試剩下的是其他任務的 todo 檔；本任務在 source 測試的那一行已消失。\n要你決定：是否進 Verify 重新驗證，或留在 Build 先處理其他任務遺留的紅。\n還沒驗過或有風險：ps 分支（非 Windows）只讀過沒跑過；suite 跑完後才改 source 那行，只用 source 測試單獨確認；另有一條與本任務無關的 TODO 頁引用已失效。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "owners 修正與測試、判決檔提交、行號引用都已落地；剩下的兩個紅測試屬於其他任務，Verify 會重跑確認。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，由使用者指定要先處理 其他任務遺留的紅測試；這些與本任務無關。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定是否進 Verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 背景瀏覽器紀錄器，三項回修已完成，進 Verify 嗎？\n\n做了什麼：我修了 owners 在上層程序都已結束時誤報失敗的問題並補測試，把判決檔提交進版本庫，把設計檔的 source 路徑加上反引號，更新了 11 條移動的行號引用。\n結果：fast suite 8260 過、2 敗，兩個敗都不是這次造成：todo-check 的一條舊引用早於本任務，source 測試剩下的是其他任務的 todo 檔；本任務在 source 測試的那一行已消失。\n要你決定：是否進 Verify 重新驗證，或留在 Build 先處理其他任務遺留的紅。\n還沒驗過或有風險：ps 分支（非 Windows）只讀過沒跑過；suite 跑完後才改 source 那行，只用 source 測試單獨確認；另有一條與本任務無關的 TODO 頁引用已失效。": "Go to Verify (Recommended)"
  }
}