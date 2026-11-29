{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : 完整套件多兩項紅、eval 一題退步，要回 Build 修嗎？\n\n做了什麼：我跑了 after eval、完整套件、docs-check，並派一位 reviewer 查過 diff；兩份 eval summary 已寫進 commit 檔。\n結果：不能進 Land：完整套件多兩項紅（build 的 SKILL.md 超過 4 bytes 上限、profile 測試的前提被刪句改掉），eval 的 security-lens 從 3/3 掉到 1/3。\n要你決定：你要決定回 Build 修這兩個測試，還是先重跑 security-lens 看是不是噪音。\n還沒驗過或有風險：security-lens 的降幅與噪音上限同大，我沒重跑，所以不知道是不是這次改動造成；eval 也沒有題目測被刪的七句。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build：縮 build 的 SKILL.md 4 bytes、改 profile 測試前提，再重跑 security-lens eval 三次。"
        },
        {
          "label": "Stay in Verify",
          "description": "先只重跑 security-lens 的 eval（約 0.3 USD）判斷是否噪音，兩項測試紅仍要回 Build。"
        },
        {
          "label": "Go to Land",
          "description": "不建議：套件多兩項紅，land 的 suite --check 會擋下。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停；兩份 eval summary 在 worktree 未提交，commit 檔已備好。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : 完整套件多兩項紅、eval 一題退步，要回 Build 修嗎？\n\n做了什麼：我跑了 after eval、完整套件、docs-check，並派一位 reviewer 查過 diff；兩份 eval summary 已寫進 commit 檔。\n結果：不能進 Land：完整套件多兩項紅（build 的 SKILL.md 超過 4 bytes 上限、profile 測試的前提被刪句改掉），eval 的 security-lens 從 3/3 掉到 1/3。\n要你決定：你要決定回 Build 修這兩個測試，還是先重跑 security-lens 看是不是噪音。\n還沒驗過或有風險：security-lens 的降幅與噪音上限同大，我沒重跑，所以不知道是不是這次改動造成；eval 也沒有題目測被刪的七句。": "Back to Build (Recommended)"
  }
}