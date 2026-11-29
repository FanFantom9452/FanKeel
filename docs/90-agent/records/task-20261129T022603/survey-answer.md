{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，分類 bounded 對嗎？\n\n做了什麼：我讀了 Pane 的畫圖、滑鼠判定和引擎的型別說明，找出專案裡沒有任何地方量過 Desktop 一格幾 px。\n結果：圖用 16px 一列，滑鼠用 Desktop 的格，兩邊不一致就會越往下差越多；引擎不直接給格的 px，所以要用截圖或 probe 去量。\n要你決定：你要決定這個分類（bounded，有限範圍的修改）是否對，以及進 design 去定量法和新舊用詞對照。\n還沒驗過或有風險：Desktop 實際行高還沒量，漂移方向也沒確認，所以兩種修法現在都還不能選。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：改的是現有的 Pane 畫圖與滑鼠判定。design 會先給兩種量法（截圖量列距，或 probe 印 hover 格座標），再畫 TODO 與任務區的新舊用詞對照給你看。"
        },
        {
          "label": "Stay in Survey",
          "description": "分類或範圍不對：例如你覺得這會動到其他 plugin 也依賴的介面，要升成 architectural，或要我把用詞問題拆成另一個任務。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 design 接著做；目前讀到的事實已記進 context.md，下次不用重讀。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，分類 bounded 對嗎？\n\n做了什麼：我讀了 Pane 的畫圖、滑鼠判定和引擎的型別說明，找出專案裡沒有任何地方量過 Desktop 一格幾 px。\n結果：圖用 16px 一列，滑鼠用 Desktop 的格，兩邊不一致就會越往下差越多；引擎不直接給格的 px，所以要用截圖或 probe 去量。\n要你決定：你要決定這個分類（bounded，有限範圍的修改）是否對，以及進 design 去定量法和新舊用詞對照。\n還沒驗過或有風險：Desktop 實際行高還沒量，漂移方向也沒確認，所以兩種修法現在都還不能選。": "Go to Design (Recommended)"
  }
}