{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : TODO 全表盤點 + station 版面重新設計（從手機 /m 開始），照這份盤點進 design？\n\n做了什麼：我逐條查了 TODO 的 44 條，並在程式碼裡核對 6 條 Ready 和手機 /m 的現況。\n結果：6 條 Ready 都還成立；版面重新設計那條等的就是這個任務，所以一起做，共 7 條 do now。\n要你決定：請你說 /m 哪裡難用、users.md 要不要加 app、Pane 遠端 chip 這次要不要一起修。\n還沒驗過或有風險：Pane 的 Desktop 實機點擊要你親手做；knip 新版這輪沒上網查；沒查 Mobile.tsx 的 git 歷史。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "7 條照 do now 做：6 條 Ready 加上 /m 重新設計；design 先畫 /m 的新版面給你看，再補 users.md 的 Screens 段。"
        },
        {
          "label": "Stay in Survey",
          "description": "盤點結果有不對的地方，例如某條其實已做完或不想做，留在 survey 改。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，盤點結果留著，之後從 design 接著做。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "手機 /m 最常卡住你的是哪一種？可多選；也可以在「其他」寫是哪一頁、哪個動作。",
      "header": "/m 難用處",
      "options": [
        {
          "label": "慢",
          "description": "資料要等很久才更新，或按下去要等才有反應。"
        },
        {
          "label": "找不到",
          "description": "想看的東西不知道在哪個分頁（現在、等你、遠端、完成）或哪張卡（卡你、額度、進度）。"
        },
        {
          "label": "點不到",
          "description": "按鈕太小、列太擠，常點錯或點不中。"
        },
        {
          "label": "看不懂",
          "description": "一列字太多、狀態看不出來，要讀很久才知道要做什麼。"
        }
      ],
      "multiSelect": true
    },
    {
      "question": "users.md 的 nature 要寫成什麼？加了 app，design 和渲染審查才會套用 app 的設計規則。",
      "header": "nature",
      "options": [
        {
          "label": "tool, app (Recommended)",
          "description": "station 是本機工具，/m 是手機上當 app 用的頁面，兩套規則都套用。"
        },
        {
          "label": "只寫 tool",
          "description": "只套用工具頁的規則，手機版不照 app 的規則畫。"
        },
        {
          "label": "只寫 app",
          "description": "整個 station 都照 app 的規則畫，桌面版也一樣。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "Pane 的遠端 chip 按了沒反應，這次要不要一起修成「被拒時顯示原因」？",
      "header": "遠端 chip",
      "options": [
        {
          "label": "這次一起做 (Recommended)",
          "description": "chip 被拒時直接顯示原因，例如 session 正在跑，請等它停下或打 /remote-control；加測試鎖住，實機在 verify 由你按一次。"
        },
        {
          "label": "留到下一輪",
          "description": "這次不動，條目留在待決定，下次盤點再問。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : TODO 全表盤點 + station 版面重新設計（從手機 /m 開始），照這份盤點進 design？\n\n做了什麼：我逐條查了 TODO 的 44 條，並在程式碼裡核對 6 條 Ready 和手機 /m 的現況。\n結果：6 條 Ready 都還成立；版面重新設計那條等的就是這個任務，所以一起做，共 7 條 do now。\n要你決定：請你說 /m 哪裡難用、users.md 要不要加 app、Pane 遠端 chip 這次要不要一起修。\n還沒驗過或有風險：Pane 的 Desktop 實機點擊要你親手做；knip 新版這輪沒上網查；沒查 Mobile.tsx 的 git 歷史。": "Go to Design (Recommended)",
    "手機 /m 最常卡住你的是哪一種？可多選；也可以在「其他」寫是哪一頁、哪個動作。": [
      "APP 設計應該都是收闔 滑動操作等等 還有 單個畫面要顯示ˋ甚麼 不要單個畫面 顯示太多",
      "慢",
      "找不到",
      "點不到",
      "看不懂"
    ],
    "users.md 的 nature 要寫成什麼？加了 app，design 和渲染審查才會套用 app 的設計規則。": "tool, app (Recommended)",
    "Pane 的遠端 chip 按了沒反應，這次要不要一起修成「被拒時顯示原因」？": "這次一起做 (Recommended)"
  }
}