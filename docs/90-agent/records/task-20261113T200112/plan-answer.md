{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份九組 23 個任務的計畫開始 build 嗎？\n\n做了什麼：我把 12 件事拆成九組共 23 個任務，九個 planner 各寫一組，九個 reviewer 審過，找到的 11 處缺口都補了。\n結果：索引的 lint 是 clean，每組只缺別組的承諾；只剩來源索引的回填任務一次改 31 個檔，因為 27 份判決各要加一行。\n要你決定：你要決定是否照這份計畫開始 build，以及之後各站要不要都自動走 Recommended。\n還沒驗過或有風險：計畫裡的程式碼都還沒跑過，而且 23 個任務都用 opus high，所以 build 的花費會偏高。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫並開始 build；先跑上限、專案清單、主控花費、引用核對、小修五組，之後各站的 gate 都自動選 Recommended，只有硬停才問你。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但 build、verify、land 每一站的 gate 都照常停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改計畫，例如把部分任務降到 sonnet 省花費，或拆掉某一組留到下一輪。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，計畫檔已寫好，之後從這個 gate 接著回答。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : TODO 全表盤點，照這份九組 23 個任務的計畫開始 build 嗎？\n\n做了什麼：我把 12 件事拆成九組共 23 個任務，九個 planner 各寫一組，九個 reviewer 審過，找到的 11 處缺口都補了。\n結果：索引的 lint 是 clean，每組只缺別組的承諾；只剩來源索引的回填任務一次改 31 個檔，因為 27 份判決各要加一行。\n要你決定：你要決定是否照這份計畫開始 build，以及之後各站要不要都自動走 Recommended。\n還沒驗過或有風險：計畫裡的程式碼都還沒跑過，而且 23 個任務都用 opus high，所以 build 的花費會偏高。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}