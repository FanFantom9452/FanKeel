{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 卡頓取證看門狗與 /fankeel-stall，接受 architectural 分類進 design 嗎？\n\n做了什麼：我掃了 repo、讀了 land、reap、station、tune 的清理程式與兩份決策，並派一個 sonnet reader 查了這些規則的 git 歷史。\n結果：repo 裡沒有排程或看門狗的程式，所以要新做；land 刻意不關共用的 station，因為全殺會殺到別的 session 的站。\n要你決定：你要決定是否接受 architectural 分類（七站，多 plan 與 audit），並進 design 決定看門狗怎麼裝、land 要多停哪些伺服器。\n還沒驗過或有風險：Remote Control 能不能觸發 user-invoked skill 與送檔還沒驗證，排程工作在卡頓時能不能準時跑也沒量過。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural（七站，多 plan 與 audit）。design 會定看門狗的安裝、快照保留與觸發，以及 land 要多停哪些本任務的伺服器；共用 station 照舊不碰。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改分類，例如你認為排程工作夠小、想降成 bounded（五站，不寫 plan），或要我先查別的東西。"
        },
        {
          "label": "暫停",
          "description": "先不動。卡頓時仍可手動跑上次的 snapshot.ps1 留證據，之後再回來做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 卡頓取證看門狗與 /fankeel-stall，接受 architectural 分類進 design 嗎？\n\n做了什麼：我掃了 repo、讀了 land、reap、station、tune 的清理程式與兩份決策，並派一個 sonnet reader 查了這些規則的 git 歷史。\n結果：repo 裡沒有排程或看門狗的程式，所以要新做；land 刻意不關共用的 station，因為全殺會殺到別的 session 的站。\n要你決定：你要決定是否接受 architectural 分類（七站，多 plan 與 audit），並進 design 決定看門狗怎麼裝、land 要多停哪些伺服器。\n還沒驗過或有風險：Remote Control 能不能觸發 user-invoked skill 與送檔還沒驗證，排程工作在卡頓時能不能準時跑也沒量過。": "Go to Design (Recommended)"
  }
}