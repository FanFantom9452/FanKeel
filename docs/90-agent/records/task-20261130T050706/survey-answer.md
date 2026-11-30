{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 有 fankeel 任務的 session 自動打包完整對話，可以進設計了嗎？\n\n做了什麼：我讀了打包程式、停下任務的各個指令和 session 結束時的背景工作，也量了現有包的大小。\n結果：打包功能已經有，但只在收工選匯出時才跑，而且沒有完工紀錄就拒絕，所以 down、暫停和 ask 都包不到。\n要你決定：你要決定是否進入設計，在設計階段定下在哪些停下點自動打包、包放在哪、留多久。\n還沒驗過或有風險：我沒量過打包大包要花多久，也沒查 Desktop 刪掉 session 時會不會觸發結束程序，所以背景的 60 秒限時可能不夠。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "進設計後，我會定下收工、down、暫停、接手和 ask 哪些點自動打包，包放哪、留多久，並拿掉要先有完工紀錄的限制。"
        },
        {
          "label": "Stay in Survey",
          "description": "選這個，我會留在盤點，先實測打包一個 31 MB 的包要花多久，再查 Desktop 刪掉 session 時會不會觸發結束程序，然後再問一次。"
        },
        {
          "label": "暫停",
          "description": "選這個，任務會停在盤點，下次從設計自動打包的觸發點和保存規則接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 有 fankeel 任務的 session 自動打包完整對話，可以進設計了嗎？\n\n做了什麼：我讀了打包程式、停下任務的各個指令和 session 結束時的背景工作，也量了現有包的大小。\n結果：打包功能已經有，但只在收工選匯出時才跑，而且沒有完工紀錄就拒絕，所以 down、暫停和 ask 都包不到。\n要你決定：你要決定是否進入設計，在設計階段定下在哪些停下點自動打包、包放在哪、留多久。\n還沒驗過或有風險：我沒量過打包大包要花多久，也沒查 Desktop 刪掉 session 時會不會觸發結束程序，所以背景的 60 秒限時可能不夠。": "Go to Design (Recommended)"
  }
}