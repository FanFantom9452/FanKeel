{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : gate 只印 station 連結＋報告渲染器、Pane SVG 進度條，照 architectural 進 Design 嗎？\n\n做了什麼：我重新核對了兩份判決點名的程式位置，在 worktree 上全部對得上；另外派一位 sonnet 讀者查了歷史。\n結果：要改的地方都找到了。帳本卡在 0/34 是因為「ban-check｜基線全紅」這條 TODO 的基線紅擋下 complete，不是 build 漏寫或晚寫，所以不歸本 task。\n要你決定：你要決定是否照 architectural 七站進 Design，並且把「ban-check｜基線全紅」留給它自己的 TODO。\n還沒驗過或有風險：「ban-check｜基線全紅」沒修好之前，本 task 的進度條也會停在 0；session 35d7b50a 還在 land，它也改 scripts/await.js。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七站。Design 會先畫新舊並排的對照圖，範圍是 gate 頁的報告排版和兩處進度條；帳本 0/34 留給「ban-check｜基線全紅」這條 TODO。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 Survey，把擋住帳本的「ban-check｜基線全紅」這條 TODO 也併進本 task。這樣會改到 9 個鄰居檔的 renameSync，範圍會明顯變大。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡。已記下的事實都在 context.md，下次可以直接從 Design 開始。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : gate 只印 station 連結＋報告渲染器、Pane SVG 進度條，照 architectural 進 Design 嗎？\n\n做了什麼：我重新核對了兩份判決點名的程式位置，在 worktree 上全部對得上；另外派一位 sonnet 讀者查了歷史。\n結果：要改的地方都找到了。帳本卡在 0/34 是因為「ban-check｜基線全紅」這條 TODO 的基線紅擋下 complete，不是 build 漏寫或晚寫，所以不歸本 task。\n要你決定：你要決定是否照 architectural 七站進 Design，並且把「ban-check｜基線全紅」留給它自己的 TODO。\n還沒驗過或有風險：「ban-check｜基線全紅」沒修好之前，本 task 的進度條也會停在 0；session 35d7b50a 還在 land，它也改 scripts/await.js。": "Go to Design (Recommended)"
  }
}