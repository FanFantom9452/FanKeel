{
  "questions": [
    {
      "question": "Plan -> Build | fankeel : 修 fankeel 分支管理缺陷，照五組計畫進 build？\n\n做了什麼：我把設計拆成五組計畫共 11 個 task，五位 reviewer 審過，找到的 4 個缺口都修好了。\n結果：A 組先做量距離的模組與兩個 profile 鍵，B 組再改 land.js；C、D、E 三組等 away-stuck land 後才動。\n要你決定：你要決定這份計畫能不能進 build，以及進 build 後要交棒還是每站照問。\n還沒驗過或有風險：計畫裡的程式都還沒跑過；away-stuck 會讓 task.js 等檔的行號移動，所以 C、D、E 用函式名找位置。",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫，A、B 組先做；C、D、E 等 away-stuck land 後再做，後面各站自動走推薦選項。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "要改某組的拆法或某個 task 的派法時選這個，例如把 E 組的 skill 文字改成你要的說法。"
        },
        {
          "label": "暫停 Plan",
          "description": "計畫檔已寫好並 commit，下次接手直接從 build 開始。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Plan -> Build | fankeel : 修 fankeel 分支管理缺陷，照五組計畫進 build？\n\n做了什麼：我把設計拆成五組計畫共 11 個 task，五位 reviewer 審過，找到的 4 個缺口都修好了。\n結果：A 組先做量距離的模組與兩個 profile 鍵，B 組再改 land.js；C、D、E 三組等 away-stuck land 後才動。\n要你決定：你要決定這份計畫能不能進 build，以及進 build 後要交棒還是每站照問。\n還沒驗過或有風險：計畫裡的程式都還沒跑過；away-stuck 會讓 task.js 等檔的行號移動，所以 C、D、E 用函式名找位置。": "Go to Build — 交棒，之後全部走 Recommended (Recommended)"
  }
}