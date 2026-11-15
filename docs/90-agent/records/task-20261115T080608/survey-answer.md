{
  "questions": [
    {
      "header": "→Design",
      "options": [
        {
          "description": "接受架構級分類與七站路線；design 先決定計畫怎麼列要刪的檔，以及刪鎖檔前怎麼確認沒有 git 在跑，再寫 park、stop hook 與 StopFailure 的介面。",
          "label": "Go to Design (Recommended)"
        },
        {
          "description": "如果你覺得分類太重（例如想降成 bounded、跳過 plan 與 audit），留在這站改分類；但路線只能往上調，已升的七站降不回去。",
          "label": "Stay in Survey"
        },
        {
          "description": "照七站進 design，但這次只做任務要刪的檔的預先核准；git 鎖檔維持 commit.js 現在的做法，只印出刪除指令讓你自己跑。",
          "label": "Go to Design — 刪鎖檔先不做"
        },
        {
          "description": "先停在這裡，報告與路線都已存好；回來後從 design 接著做。",
          "label": "暫停 Survey"
        }
      ],
      "question": "Survey -> Design | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意以架構級七站進 design 嗎？"
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意以架構級七站進 design 嗎？": "Go to Design (Recommended)"
  }
}