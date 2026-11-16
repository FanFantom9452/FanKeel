{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 鄰座等待與通知，要進 verify 嗎？\n\n做了什麼：reg、commit、rules 三組共 7 個任務已完成並提交，station 組 3 個任務已提交審查，版本 0.231.0。\n結果：整包 --fast suite 8834 過、7 紅，紅的測試都在本次沒碰的檔案。\n要你決定：station 的頁面改動還沒有 render 通過的紀錄，要不要先補拍再進 verify。\n還沒驗過或有風險：station 三個任務的帳本未記完成，因為沒有 render ship 檔；7 個紅只確認了 2 個的原因，另外 3 個沒對照 base。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，由 verify 的 render 審查補 station 頁面的驗證；suite 紅項不在本次改動內，verify 會再跑一次。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 做 fixture station 並請 render reviewer 拍 station 三個任務，拿到 ship 檔後才記完成；要多花一輪。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要不要補拍 station 畫面。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 鄰座等待與通知，要進 verify 嗎？\n\n做了什麼：reg、commit、rules 三組共 7 個任務已完成並提交，station 組 3 個任務已提交審查，版本 0.231.0。\n結果：整包 --fast suite 8834 過、7 紅，紅的測試都在本次沒碰的檔案。\n要你決定：station 的頁面改動還沒有 render 通過的紀錄，要不要先補拍再進 verify。\n還沒驗過或有風險：station 三個任務的帳本未記完成，因為沒有 render ship 檔；7 個紅只確認了 2 個的原因，另外 3 個沒對照 base。": "Go to Verify (Recommended)"
  }
}