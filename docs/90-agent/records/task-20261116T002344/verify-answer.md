{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 鄰座等待與通知，有 2 個新紅與 2 個確認缺陷，要退回 build 嗎？\n\n做了什麼：我重跑了 fast suite、逐一對照 base、派了對抗審查與確認者，並嘗試做 station 的 render 驗證。\n結果：完成條件的測試過了，但 suite 有 2 個新紅（兩個測試釘住的 skill 位置與日期被這次改動動到）、2 個已確認缺陷、station render 沒做成。\n要你決定：要退回 build 修這些，還是不修就進 land。\n還沒驗過或有風險：SendMessage 能否送到別的 session 沒驗證；mutation 沒實際套用；station 畫面沒有實拍。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "不修就進 land；但 land 要跑整包 suite，worktree-land-order 與 todo-gap-wording-b 會紅而被擋，手機頁還有送出鈕被停用的缺陷。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "build 修 4 件事：改兩個釘位置與日期的測試、手機列表 waiting 欄位改名、喚醒後清 next 或停止重複擋、補 fixture station 並拿到 render ship。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify 不動，只在你要我補查某一項（例如單獨重跑某個測試）時使用。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要退回 build 還是進 land。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 鄰座等待與通知，有 2 個新紅與 2 個確認缺陷，要退回 build 嗎？\n\n做了什麼：我重跑了 fast suite、逐一對照 base、派了對抗審查與確認者，並嘗試做 station 的 render 驗證。\n結果：完成條件的測試過了，但 suite 有 2 個新紅（兩個測試釘住的 skill 位置與日期被這次改動動到）、2 個已確認缺陷、station render 沒做成。\n要你決定：要退回 build 修這些，還是不修就進 land。\n還沒驗過或有風險：SendMessage 能否送到別的 session 沒驗證；mutation 沒實際套用；station 畫面沒有實拍。": "Back to Build (Recommended)"
  }
}