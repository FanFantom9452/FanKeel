{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 實點延到收工清單、沒有變更，進 verify 嗎？\n\n做了什麼：做了什麼：我把實機十步這一列依交棒代答記成「晚點做」，並把 users.md 一句與兩份計畫封存也記進收工清單，沒有改任何檔。\n結果：結果：四列都沒有 diff；三個對應 TODO 條目（Desktop 實機沒點過、遠端 chip 沒反應、k-ready 計畫第三項沒做）仍開著，待你實點。\n要你決定：要決定的：是否進 verify；實點第 8、9 步通過前，users.md 那句與兩份計畫封存都不會做。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 會不會畫出 toast 只有實按才知道；因為沒有任何變更，verify 只能確認現況沒有被動過。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "沒有 diff 可驗，verify 只確認現況；實點與兩項文件、封存留在收工清單，land 時處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，等你現在在 Desktop 上照十步點完，再補 users.md 一句並封存兩份計畫。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build。next 設成：Pane 實機延到收工清單，build 沒有變更，等你決定進 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 實點延到收工清單、沒有變更，進 verify 嗎？\n\n做了什麼：做了什麼：我把實機十步這一列依交棒代答記成「晚點做」，並把 users.md 一句與兩份計畫封存也記進收工清單，沒有改任何檔。\n結果：結果：四列都沒有 diff；三個對應 TODO 條目（Desktop 實機沒點過、遠端 chip 沒反應、k-ready 計畫第三項沒做）仍開著，待你實點。\n要你決定：要決定的：是否進 verify；實點第 8、9 步通過前，users.md 那句與兩份計畫封存都不會做。\n還沒驗過或有風險：還沒驗過或有風險：Desktop 會不會畫出 toast 只有實按才知道；因為沒有任何變更，verify 只能確認現況沒有被動過。": "Go to Verify (Recommended)"
  }
}