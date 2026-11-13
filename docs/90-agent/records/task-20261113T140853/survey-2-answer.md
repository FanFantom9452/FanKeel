{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 背景瀏覽器紀錄器，自己寫、不靠外部服務，照此進設計？\n\n做了什麼：我讀了地圖、掃了程式碼，確認紀錄器還沒有人做，並照你的說明改正了讀法。\n結果：紀錄器會是 fankeel 自己寫的功能，因為 lib/reap.js 已能在本機列瀏覽器程序，所以不需要任何別人的服務。\n要你決定：你說交給我判斷，所以我建議進設計；你只需確認或暫停。\n還沒驗過或有風險：Edge 會自我重啟，所以只靠父程序會認錯工具；紀錄檔若寫進專案資料夾，NAS 同步又會被觸發。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "設計沿用 fankeel 自己的 lib/reap.js，在本機分出每個背景瀏覽器是哪個工具開的，紀錄寫到專案外以避開 NAS 同步。"
        },
        {
          "label": "Stay in Survey",
          "description": "分類有誤時留下改，例如你認為這只是小改動、不需要 plan 關。"
        },
        {
          "label": "暫停",
          "description": "先不動，下次從設計關接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 背景瀏覽器紀錄器，自己寫、不靠外部服務，照此進設計？\n\n做了什麼：我讀了地圖、掃了程式碼，確認紀錄器還沒有人做，並照你的說明改正了讀法。\n結果：紀錄器會是 fankeel 自己寫的功能，因為 lib/reap.js 已能在本機列瀏覽器程序，所以不需要任何別人的服務。\n要你決定：你說交給我判斷，所以我建議進設計；你只需確認或暫停。\n還沒驗過或有風險：Edge 會自我重啟，所以只靠父程序會認錯工具；紀錄檔若寫進專案資料夾，NAS 同步又會被觸發。": "Go to Design (Recommended)"
  }
}