{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Audit？\n\n做了什麼：重跑 fast suite 並把紅燈逐條對 BASE，檢查三份判決的測試與對照、決定頁順序，再派一位審查員挑錯。\n結果：8888 過、5 敗：4 條在 BASE 同樣紅，1 條因 worktree 內有 node 行程而紅，與這次改動無關；審查員沒有駁倒任何一列。\n要你決定：是否進 Audit。\n還沒驗過或有風險：docs-check 的 moved 項目沒有逐條對 BASE 比對；@slow 測試只跑了部分；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 Audit：5 條紅已確認 4 條 BASE 就紅、1 條是環境造成，三份判決的測試與決定頁順序都成立，審查員無異議。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify：要再把 docs-check 的 moved 項目逐條對 BASE，或把 @slow 測試整批跑完，才往下走。"
        },
        {
          "label": "暫停",
          "description": "暫停：不進下一步，之後再回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Audit？\n\n做了什麼：重跑 fast suite 並把紅燈逐條對 BASE，檢查三份判決的測試與對照、決定頁順序，再派一位審查員挑錯。\n結果：8888 過、5 敗：4 條在 BASE 同樣紅，1 條因 worktree 內有 node 行程而紅，與這次改動無關；審查員沒有駁倒任何一列。\n要你決定：是否進 Audit。\n還沒驗過或有風險：docs-check 的 moved 項目沒有逐條對 BASE 比對；@slow 測試只跑了部分；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。": "Go to Audit (Recommended)"
  }
}