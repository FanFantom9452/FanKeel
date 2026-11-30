{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第四輪修完，進 verify 嗎？\n\n做了什麼：補完驗證站退回的六項修補。兩個新測試證明了紅綠，work-card 加了 empty 與 error 狀態，Tab 焦點環拍了，左欄 tone 加 title，Gate 分頁捲到頂，render reviewer 回 ship。\n結果：Work.test.tsx 38 個測試全過；render reviewer 第二輪 disposition ship、quality ship，stress 無 cutNoTitle；存成 render-ship-4.md。\n要你決定：要不要進 verify；進的話用 `task.js stage verify --render` 帶 render-ship-4.md。\n還沒驗過或有風險：loading 狀態沒拍（沒有網址走得到）；render 第二輪只看這輪改的部分；我這站用 Bash 改了檔，超出規則，請 verify 看 diff。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：六項修補都做完，兩個新測試各自改壞過會紅、還原會綠，render reviewer 回 ship。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：如果你要我補拍 loading 狀態或補拍基準圖，再多跑一輪。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第四輪修完，進 verify 嗎？\n\n做了什麼：補完驗證站退回的六項修補。兩個新測試證明了紅綠，work-card 加了 empty 與 error 狀態，Tab 焦點環拍了，左欄 tone 加 title，Gate 分頁捲到頂，render reviewer 回 ship。\n結果：Work.test.tsx 38 個測試全過；render reviewer 第二輪 disposition ship、quality ship，stress 無 cutNoTitle；存成 render-ship-4.md。\n要你決定：要不要進 verify；進的話用 `task.js stage verify --render` 帶 render-ship-4.md。\n還沒驗過或有風險：loading 狀態沒拍（沒有網址走得到）；render 第二輪只看這輪改的部分；我這站用 Bash 改了檔，超出規則，請 verify 看 diff。": "Go to Verify (Recommended)"
  }
}