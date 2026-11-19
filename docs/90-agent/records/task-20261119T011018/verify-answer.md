{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，是否帶著 B、C、F 畫面未驗證的狀態進 Land？\n\n做了什麼：我跑了快速測試與 docs-check，派了一位對抗者 reviewer 檢查證據。\n結果：快速測試 7218 項通過、3 項紅，三項都因未追蹤檔案；沒有發現需要退回 Build 的程式問題。\n要你決定：是否進 Land；B、C、F 的畫面重拍與刪雜檔已在收工清單。\n還沒驗過或有風險：B、C、F 畫面沒有在新 bundle 上驗證，A 任務 3 桌面實機未測，三支紅燈在移除雜檔前仍紅，一份 todo 紀錄有新的 bare-code。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；重啟 station 後重拍 B、C、F、刪雜檔讓三支測試轉綠，都在收工清單。依交棒選此項。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify；現在無法重啟 station，所以停留也補不了畫面驗證。"
        },
        {
          "label": "暫停",
          "description": "先停住；你重啟 station 或 plugin update 後再回來，才能重拍並完成 B、C、F。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，是否帶著 B、C、F 畫面未驗證的狀態進 Land？\n\n做了什麼：我跑了快速測試與 docs-check，派了一位對抗者 reviewer 檢查證據。\n結果：快速測試 7218 項通過、3 項紅，三項都因未追蹤檔案；沒有發現需要退回 Build 的程式問題。\n要你決定：是否進 Land；B、C、F 的畫面重拍與刪雜檔已在收工清單。\n還沒驗過或有風險：B、C、F 畫面沒有在新 bundle 上驗證，A 任務 3 桌面實機未測，三支紅燈在移除雜檔前仍紅，一份 todo 紀錄有新的 bare-code。": "Go to Land (Recommended)"
  }
}