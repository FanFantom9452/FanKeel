{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 12 組 33 個任務進 build？\n\n做了什麼：我把 Pane 重新設計和 22 條小修拆成 12 組、33 個任務，12 位 planner 各寫一組，12 位 reviewer 各審一組，我再把審出的缺漏補齊。\n結果：索引 lint 是 clean，各組只剩別組的 Pane 承諾；B 等 A、J 等 P1、P2 等 P1 和 E，其餘九組可以同時開工。\n要你決定：要不要照這份索引進 build，以及交棒之後是全部走 Recommended，還是每站照問。\n還沒驗過或有風險：plan 裡的程式都還沒跑過；plugin-prune 要等 land 把它接進發版流程；停住門檻定 10 分鐘，不是 11 分鐘；task.js intends 沒有記到路徑，所以沒跟鄰居比對；分支是 main。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "批准索引與 12 份組計畫，build 先開九組，B、J、P2 等它們依賴的組做完再開；之後每一站都自動選 Recommended，問題留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣批准這份 plan 開始 build，但 build、verify、land 每一站的問題都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "停住門檻要改成 11 分鐘、要縮小範圍，或某一組要重拆，就留在 plan 改組計畫。"
        },
        {
          "label": "暫停 Plan",
          "description": "索引和 12 份組計畫已經進了 commit 3a5a32a7d，下次從這個 gate 接著問。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : TODO 全表盤點，照這 12 組 33 個任務進 build？\n\n做了什麼：我把 Pane 重新設計和 22 條小修拆成 12 組、33 個任務，12 位 planner 各寫一組，12 位 reviewer 各審一組，我再把審出的缺漏補齊。\n結果：索引 lint 是 clean，各組只剩別組的 Pane 承諾；B 等 A、J 等 P1、P2 等 P1 和 E，其餘九組可以同時開工。\n要你決定：要不要照這份索引進 build，以及交棒之後是全部走 Recommended，還是每站照問。\n還沒驗過或有風險：plan 裡的程式都還沒跑過；plugin-prune 要等 land 把它接進發版流程；停住門檻定 10 分鐘，不是 11 分鐘；task.js intends 沒有記到路徑，所以沒跟鄰居比對；分支是 main。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}