{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 實測後伺服器改由主對話開，照這個做法進 design 嗎？\n\n做了什麼：我用一支 Workflow 腳本實測背景伺服器，發現 agent 結束後伺服器就停了。\n結果：Workflow 可以用，但伺服器要由主對話開，mockup agent 只畫頁面並檢查網址。\n要你決定：你要決定是否照這個做法進 design，或是先量 Agent 工具的情況。\n還沒驗過或有風險：用 Agent 工具派出的 mockup 留下的伺服器能不能活，這次沒有量，所以現行流程也可能有同樣問題。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "照 bounded 進 design：主對話先開一次 tune.js serve，mockup 改走 Workflow，只畫頁面並檢查網址。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，再量一次用 Agent 工具派出的 mockup，它留下的伺服器在回傳後是否還活著。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，任務保留在 survey，實測結果已寫進 context.md。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 實測後伺服器改由主對話開，照這個做法進 design 嗎？\n\n做了什麼：我用一支 Workflow 腳本實測背景伺服器，發現 agent 結束後伺服器就停了。\n結果：Workflow 可以用，但伺服器要由主對話開，mockup agent 只畫頁面並檢查網址。\n要你決定：你要決定是否照這個做法進 design，或是先量 Agent 工具的情況。\n還沒驗過或有風險：用 Agent 工具派出的 mockup 留下的伺服器能不能活，這次沒有量，所以現行流程也可能有同樣問題。": "Go to Design (Recommended)"
  }
}