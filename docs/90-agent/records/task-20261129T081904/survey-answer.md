{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 第二批每輪注入縮減，照 bounded 進 design 嗎？\n\n做了什麼：我讀了上一輪的三份判決、注入規則原文和對照表，也量了現在每站三段的大小。\n結果：模糊判定的逐條頁已經被刪，所以 design 要從對照表的 53 列只靠文字的規則重判哪些算模糊。\n要你決定：你要決定是否照 bounded 進 design，在 design 重建模糊清單、決定刪改哪幾句。\n還沒驗過或有風險：刪錯一句規則就沒了，因為 eval 沒有逐條檢查這些句子，所以只能靠前後兩次 eval 比對。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：design 先從對照表 53 列重判模糊清單，再定刪改哪幾句、前後各跑一次 eval（每次約 4.3 美元）。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先派 reader 把 53 列逐條判成模糊或必要，清單做好再進 design。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後回來從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 第二批每輪注入縮減，照 bounded 進 design 嗎？\n\n做了什麼：我讀了上一輪的三份判決、注入規則原文和對照表，也量了現在每站三段的大小。\n結果：模糊判定的逐條頁已經被刪，所以 design 要從對照表的 53 列只靠文字的規則重判哪些算模糊。\n要你決定：你要決定是否照 bounded 進 design，在 design 重建模糊清單、決定刪改哪幾句。\n還沒驗過或有風險：刪錯一句規則就沒了，因為 eval 沒有逐條檢查這些句子，所以只能靠前後兩次 eval 比對。": "Go to Design (Recommended)"
  }
}