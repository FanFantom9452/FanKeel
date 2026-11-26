{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 驗證沒過，退回 build 修 3 個壞掉的測試與 lint 行為嗎？\n\n做了什麼：做了什麼：我在 worktree 跑完整 fast suite、5 組相關測試、--scene 與 docs-check，並派一位 adversary 讀證據。\n結果：結果：沒過。fast suite 14 紅，其中 3 條是這次改動造成；adversary 另找到提醒行讓 ledger lint 失敗的問題。\n要你決定：要你決定：退回 build 修這幾處，還是先停下。\n還沒驗過或有風險：還沒驗過或有風險：沒做 mutation；ask 兩條與 port、git add 五條紅沒在舊基底逐條對照，未確認是否與本次無關。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "退回 build 修 3 個壞掉的測試與提醒行；修完再回 verify，細項見報告。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，先對照舊基底確認其餘 11 條紅是否與本次無關；不改任何檔。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡；程式已提交，不再改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 驗證沒過，退回 build 修 3 個壞掉的測試與 lint 行為嗎？\n\n做了什麼：做了什麼：我在 worktree 跑完整 fast suite、5 組相關測試、--scene 與 docs-check，並派一位 adversary 讀證據。\n結果：結果：沒過。fast suite 14 紅，其中 3 條是這次改動造成；adversary 另找到提醒行讓 ledger lint 失敗的問題。\n要你決定：要你決定：退回 build 修這幾處，還是先停下。\n還沒驗過或有風險：還沒驗過或有風險：沒做 mutation；ask 兩條與 port、git add 五條紅沒在舊基底逐條對照，未確認是否與本次無關。": "Back to Build (Recommended)"
  }
}