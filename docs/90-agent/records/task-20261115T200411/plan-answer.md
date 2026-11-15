{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : 任務交件聯鎖，照 2026-11-16-task-check-index.md 的六組 12 個 task 進 build？\n\n做了什麼：我把設計拆成一份索引和六份組計畫，共 12 個 task。六位 reviewer 各審一組，我請 planner 修掉了 11 條。\n結果：七份檔案的 lint 都是 clean。實作 task 全派 sonnet，只有 Trovara 那一個要你親手做。\n要你決定：你要決定這份計畫能不能交給 build 照 B、A、C、D/E、F 的順序做。\n還沒驗過或有風險：計畫裡的程式碼只有 B 組實跑過，所以其他組可能在 build 才發現錯字。Trovara 後端的環境變數寫法要到最後一組才試。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "build 照 B、A、C、D/E、F 的順序做，之後各站都自動選 Recommended；Trovara 那一組要你親手做，會留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣照這份計畫開始 build，但之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "要改切組或某個介面形狀時選這個，例如紀錄放的位置、180 秒時限或註解分級的規則。"
        },
        {
          "label": "暫停 Plan",
          "description": "計畫檔已寫好，下次從 build 接手。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 任務交件聯鎖，照 2026-11-16-task-check-index.md 的六組 12 個 task 進 build？\n\n做了什麼：我把設計拆成一份索引和六份組計畫，共 12 個 task。六位 reviewer 各審一組，我請 planner 修掉了 11 條。\n結果：七份檔案的 lint 都是 clean。實作 task 全派 sonnet，只有 Trovara 那一個要你親手做。\n要你決定：你要決定這份計畫能不能交給 build 照 B、A、C、D/E、F 的順序做。\n還沒驗過或有風險：計畫裡的程式碼只有 B 組實跑過，所以其他組可能在 build 才發現錯字。Trovara 後端的環境變數寫法要到最後一組才試。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}