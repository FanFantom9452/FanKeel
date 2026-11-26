{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 四模型各畫一版全新 Station，要進 design 嗎？\n\n做了什麼：我盤點了 Station 的使用者、畫面、資料量，也查了 design 站怎麼派四個模型畫圖。\n結果：四個模型可以各派一張草圖，因為 guard 不查 model；所以 haiku 也能派，只是 design.mockup 這個設定不收它。\n要你決定：你要決定進 design，並選四張是靜態草圖（快）還是完整 mockup（慢、會審查）。\n還沒驗過或有風險：草圖規則預設連結既有樣式，所以 prompt 要寫明全新；haiku 畫完整 mockup 能不能跑完還沒驗過。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 spike 分類：design 先寫 Situation，再一次派 Fable、Opus、Sonnet、Haiku 各畫一張。角色 guest 的對照見報告。"
        },
        {
          "label": "Stay in Survey",
          "description": "如果使用者對照有錯，或要補畫面，就留在 survey 改 users.md 的判讀，再問一次。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，下次從 design 接著做。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "四個模型各畫的版本要多完整？",
      "header": "畫多細",
      "options": [
        {
          "label": "靜態草圖 (Recommended)",
          "description": "最快：每張只畫桌面首屏，加一個主要操作畫面，不跑審查，四張同時派。"
        },
        {
          "label": "完整 mockup",
          "description": "比較慢：每張會自己派 render 審查和規則審查；haiku 能不能撐完，還沒驗過。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 四模型各畫一版全新 Station，要進 design 嗎？\n\n做了什麼：我盤點了 Station 的使用者、畫面、資料量，也查了 design 站怎麼派四個模型畫圖。\n結果：四個模型可以各派一張草圖，因為 guard 不查 model；所以 haiku 也能派，只是 design.mockup 這個設定不收它。\n要你決定：你要決定進 design，並選四張是靜態草圖（快）還是完整 mockup（慢、會審查）。\n還沒驗過或有風險：草圖規則預設連結既有樣式，所以 prompt 要寫明全新；haiku 畫完整 mockup 能不能跑完還沒驗過。": "Go to Design (Recommended)",
    "四個模型各畫的版本要多完整？": "靜態草圖 (Recommended)"
  }
}