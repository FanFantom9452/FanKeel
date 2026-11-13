{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : neighbour waiter，照這份 3 個 task 的計畫進 build？\n\n做了什麼：我把 neighbour waiter 拆成 3 個 task，lint 乾淨，reviewer 找到的 5 處缺口也都補上了。\n結果：build 先做 presumedGone 和 waitersOn，接著「wait.js --for 與 land 紅燈停」和「持有者看到誰在等」兩件同時派出。\n要你決定：你要決定是否照這份計畫進 build，以及之後各站要不要都走 Recommended。\n還沒驗過或有風險：我在 waitingFor 加了 spec 沒寫的 pid，因為被砍掉的 wait.js 會留下標記；Desktop 刪掉 session 後行程是否還活著，我仍然沒量過。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫並開始 build，之後每一站都自動選 Recommended。三件都派 opus（high），wait.js --for 和持有者顯示兩件同時跑。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但之後每一站的 gate 仍然問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改計畫，例如拿掉 waitingFor 的 pid，或把 --for 的前綴解析改成只收完整 id。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在 plan。計畫檔已寫好，next 設為「確認 neighbour waiter 計畫後進 build」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : neighbour waiter，照這份 3 個 task 的計畫進 build？\n\n做了什麼：我把 neighbour waiter 拆成 3 個 task，lint 乾淨，reviewer 找到的 5 處缺口也都補上了。\n結果：build 先做 presumedGone 和 waitersOn，接著「wait.js --for 與 land 紅燈停」和「持有者看到誰在等」兩件同時派出。\n要你決定：你要決定是否照這份計畫進 build，以及之後各站要不要都走 Recommended。\n還沒驗過或有風險：我在 waitingFor 加了 spec 沒寫的 pid，因為被砍掉的 wait.js 會留下標記；Desktop 刪掉 session 後行程是否還活著，我仍然沒量過。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}