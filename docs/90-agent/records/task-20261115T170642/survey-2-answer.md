{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 修 fankeel 分支管理缺陷：land 說實話與離 main 距離、起跑看分支、未推送提醒、agent 分支清理、主題線宣告與快照 tag、profile show 讀錯根，進 design？\n\n做了什麼：我派了四個 reader 讀收尾、起跑、清理與 git 歷史，並親手打開每個引用的行號確認過。\n結果：七項要修的東西在程式碼裡都還沒有；快照 tag 這一項，因為舊決策寫了不打 tag，所以要先新增一頁決策。\n要你決定：你要決定是否接受 architectural 這個分類，並照六站路線進 design。\n還沒驗過或有風險：agent 目錄名能不能推出它的分支名，目前沒有實測過；另外 away-stuck 還在改 task.js 與 commit.js，所以 build 得排在它收尾之後。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "選這個就是接受 architectural 與六站路線。design 會定新的收尾結果值、兩個 profile 新鍵、起跑條目的欄位，再寫一頁新決策推翻「不打 tag」。"
        },
        {
          "label": "Stay in Survey",
          "description": "要改分類或範圍時選這個。例如把快照 tag 拆成另一個任務，這個任務就不必推翻舊決策。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告和十六條事實都已存好。下次接手時，從這份報告直接進 design。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 修 fankeel 分支管理缺陷：land 說實話與離 main 距離、起跑看分支、未推送提醒、agent 分支清理、主題線宣告與快照 tag、profile show 讀錯根，進 design？\n\n做了什麼：我派了四個 reader 讀收尾、起跑、清理與 git 歷史，並親手打開每個引用的行號確認過。\n結果：七項要修的東西在程式碼裡都還沒有；快照 tag 這一項，因為舊決策寫了不打 tag，所以要先新增一頁決策。\n要你決定：你要決定是否接受 architectural 這個分類，並照六站路線進 design。\n還沒驗過或有風險：agent 目錄名能不能推出它的分支名，目前沒有實測過；另外 away-stuck 還在改 task.js 與 commit.js，所以 build 得排在它收尾之後。": "Go to Design (Recommended)"
  }
}