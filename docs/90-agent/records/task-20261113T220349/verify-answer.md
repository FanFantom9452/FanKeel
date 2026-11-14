{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，有 1 條新紅燈和 1 個存活變異，退回 build？\n\n做了什麼：我跑了 fast suite、docs-check，派了 7 個變異（6 個被殺、1 個存活）和一次真 Chrome 重拍。\n結果：suite 8386 過 4 敗，其中 1 敗是這輪造成（audit 技能新段落擺錯位置），另有 1 個變異沒被測試抓到。\n要你決定：要不要把這兩處退回 build 修，修完再 verify 一次？\n還沒驗過或有風險：逐 task 核對與 adversary 沒做；平移還原沒有位移數字；「測試｜整套太慢，等閒時重量」的計時因機器不閒沒量。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "修 audit 技能段落位置讓 test-audit 轉綠，並補 lib/landlog.js:53 的測試；修完回 verify 派 adversary 與逐 task 核對。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify，等機器閒時單獨量「測試｜整套太慢，等閒時重量」的整套計時三次，再一起帶著結果回 build。"
        },
        {
          "label": "Go to Land",
          "description": "不修直接收尾：會帶著一條這輪造成的紅燈 test-audit 進 main，不建議。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告與證據都已存在 verify.md，之後可接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : TODO 全表盤點，有 1 條新紅燈和 1 個存活變異，退回 build？\n\n做了什麼：我跑了 fast suite、docs-check，派了 7 個變異（6 個被殺、1 個存活）和一次真 Chrome 重拍。\n結果：suite 8386 過 4 敗，其中 1 敗是這輪造成（audit 技能新段落擺錯位置），另有 1 個變異沒被測試抓到。\n要你決定：要不要把這兩處退回 build 修，修完再 verify 一次？\n還沒驗過或有風險：逐 task 核對與 adversary 沒做；平移還原沒有位移數字；「測試｜整套太慢，等閒時重量」的計時因機器不閒沒量。": "Back to Build (Recommended)"
  }
}