{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : design reviewer for fankeel-design step 8，照這個範圍進 design 嗎？\n\n做了什麼：我讀了 design 第 8 步、gate-check.js、stagegate.js、gate hook、相關測試、enforcement 表和審查者的 agent 檔。\n結果：需要改的地方都找到了。但這個專案的 design 不是由 stage agent 跑，所以只改 gate-check.js 擋不到這裡的 design 閘門。\n要你決定：你要決定 design 能不能照「派唯讀審查者，閘門缺結果行就拒絕」這個方向往下做。\n還沒驗過或有風險：主 session 跑 design 時，hook 會不會讀 design.md 還沒確認，因為 hooks/gate.js:696 只在 stage agent 時讀閘門，所以 design 要先查清楚檢查該掛在哪裡。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 會照這份 survey 設計審查者契約和結果行格式，並決定主 session 跑 design 時檢查掛在哪個 hook。"
        },
        {
          "label": "Stay in Survey",
          "description": "先留在 survey，再派一位 reader 查清楚主 session 的 design 閘門有沒有讀 design.md，查完再進 design。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告會留著，之後從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : design reviewer for fankeel-design step 8，照這個範圍進 design 嗎？\n\n做了什麼：我讀了 design 第 8 步、gate-check.js、stagegate.js、gate hook、相關測試、enforcement 表和審查者的 agent 檔。\n結果：需要改的地方都找到了。但這個專案的 design 不是由 stage agent 跑，所以只改 gate-check.js 擋不到這裡的 design 閘門。\n要你決定：你要決定 design 能不能照「派唯讀審查者，閘門缺結果行就拒絕」這個方向往下做。\n還沒驗過或有風險：主 session 跑 design 時，hook 會不會讀 design.md 還沒確認，因為 hooks/gate.js:696 只在 stage agent 時讀閘門，所以 design 要先查清楚檢查該掛在哪裡。": "Go to Design (Recommended)"
  }
}