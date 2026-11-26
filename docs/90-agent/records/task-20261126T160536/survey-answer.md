{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : gate 圖真實測試四問題，照 architectural 進 design 嗎？\n\n做了什麼：我查了四個問題在程式裡的現況，也派一個 sonnet reader 查 git 歷史。\n結果：四個問題都找到確切位置：index 檔名沒有撞名檢查，parseIndex 不讀依賴，排版每層沒有上限而且接線不看方向，gate 題目沒有短句欄位。\n要你決定：你要決定是照 architectural 七站進 design，還是先補問。\n還沒驗過或有風險：085711 原版 index 沒進 git 已經被覆蓋，只剩 record 的 task 列；有 25 個以上的 neighbour 我沒有逐一查。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 會決定四件事：index 怎麼不撞名、依賴改成程式讀得到、排版怎麼折行與接線、菱形用什麼短句；也改寫 11-25 的 board-mermaid 設計。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 補查。目前沒有讀完卻還沒查的東西，只有 25 個以上沒逐一查的 neighbour。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留在 survey.md，下次回來再從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : gate 圖真實測試四問題，照 architectural 進 design 嗎？\n\n做了什麼：我查了四個問題在程式裡的現況，也派一個 sonnet reader 查 git 歷史。\n結果：四個問題都找到確切位置：index 檔名沒有撞名檢查，parseIndex 不讀依賴，排版每層沒有上限而且接線不看方向，gate 題目沒有短句欄位。\n要你決定：你要決定是照 architectural 七站進 design，還是先補問。\n還沒驗過或有風險：085711 原版 index 沒進 git 已經被覆蓋，只剩 record 的 task 列；有 25 個以上的 neighbour 我沒有逐一查。": "Go to Design (Recommended)"
  }
}