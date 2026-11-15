{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : 卡頓取證看門狗與 /fankeel-stall，照這份 10 個任務的計畫開始 build？\n\n做了什麼：做了什麼：我把設計拆成一份索引和五份組計畫，共 10 個任務，並派五個 reviewer 各審一組，再把找到的 17 個缺口修好。\n結果：結果：快照、排程、報告、land 四組可以同時做，指令列、skill 和說明頁那組最後做；計畫檔已經 commit 進任務分支。\n要你決定：要你決定：要不要照這份計畫進 build，以及之後的關卡是交給 Recommended 自動走，還是每站照問。\n還沒驗過或有風險：還沒驗過或有風險：Windows 藏視窗用的 conhost --headless 還沒在這台實跑，所以 build 第一步要先試；macOS 和 Linux 只能比對 dry-run 內容。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "開始 build，之後關卡自動選 Recommended；push、刪除、合併等排進收工清單。implementer 用 opus、effort high。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "開始 build，但之後每個關卡都停下來問你。implementer 用 opus、effort high。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有還開著的決定；選這個代表你想改計畫，例如拆法、派工模型或說明頁內容，請在對話裡說。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，計畫已 commit，next 設成「plan 完成待核准，等 build」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 卡頓取證看門狗與 /fankeel-stall，照這份 10 個任務的計畫開始 build？\n\n做了什麼：做了什麼：我把設計拆成一份索引和五份組計畫，共 10 個任務，並派五個 reviewer 各審一組，再把找到的 17 個缺口修好。\n結果：結果：快照、排程、報告、land 四組可以同時做，指令列、skill 和說明頁那組最後做；計畫檔已經 commit 進任務分支。\n要你決定：要你決定：要不要照這份計畫進 build，以及之後的關卡是交給 Recommended 自動走，還是每站照問。\n還沒驗過或有風險：還沒驗過或有風險：Windows 藏視窗用的 conhost --headless 還沒在這台實跑，所以 build 第一步要先試；macOS 和 Linux 只能比對 dry-run 內容。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}