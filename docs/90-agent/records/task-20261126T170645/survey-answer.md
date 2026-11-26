{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 流程表 scenes 欄，照 bounded 進 design 嗎？\n\n做了什麼：我讀了判決、TODO 和流程表的解析與 lint 程式碼，也確認 design-traits.js 還沒有 --scene。\n結果：scenes 可以加在最後一欄，不會弄壞解析；不過有一條測試釘住表頭，要一起改。\n要你決定：你要決定是否照 bounded 進入 design，在對話裡定下欄位說明的位置和第 5 條測試。\n還沒驗過或有風險：SKILL.md 只剩 96 位元組，所以欄位說明放不進去；現在也沒有場景卡，所以第 5 條測試要等前 4 張場景卡寫好。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：design 在對話裡進行，不寫計畫檔。要定三件事：欄位說明放哪、沒卡片時第 5 條測試釘什麼、第 2 條比對哪些字。"
        },
        {
          "label": "Stay in Survey",
          "description": "類別改成 architectural，多走一次 plan，並加讀 git 歷史。理由是流程表是 plantasks、render reviewer 和測試共用的格式。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改。之後從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 流程表 scenes 欄，照 bounded 進 design 嗎？\n\n做了什麼：我讀了判決、TODO 和流程表的解析與 lint 程式碼，也確認 design-traits.js 還沒有 --scene。\n結果：scenes 可以加在最後一欄，不會弄壞解析；不過有一條測試釘住表頭，要一起改。\n要你決定：你要決定是否照 bounded 進入 design，在對話裡定下欄位說明的位置和第 5 條測試。\n還沒驗過或有風險：SKILL.md 只剩 96 位元組，所以欄位說明放不進去；現在也沒有場景卡，所以第 5 條測試要等前 4 張場景卡寫好。": "Go to Design (Recommended)"
  }
}