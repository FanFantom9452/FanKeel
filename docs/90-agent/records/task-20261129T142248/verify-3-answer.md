{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第三輪驗證兩列被推翻，暫停還是退回 build？\n\n做了什麼：我重跑整個 fast suite（8750 過，1 個搶 port 的測試單跑通過）和 docs-check，派 adversary 與 render 審查員各一位（sonnet）。\n結果：打包檔、左欄 title、還欠 gate 連結都成立；新測試沒有改壞驗紅，render 審查員回 fix/polish，所以建議退回 build。\n要你決定：退回 build 修這幾點，還是帶著 polish 往 audit 走。\n還沒驗過或有風險：worktree 沒有 vitest，UI 測試這邊沒跑；splitter focus 外框、Tab 走訪沒拍；render 審查員的完整回傳只在 journal，沒存成檔。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build",
          "description": "退回 build：把兩個新測試實際改壞程式驗紅，補 work-card 的 states 與 Tab 走訪，修 .wk-tone 截斷 title 和 Gate 標題被壓住。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：先補齊 vitest 環境與 mutator 紅綠，再重審；不改程式。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit：主要功能與 suite 都過，但新測試未紅綠、render 仍是 fix/polish，這些會帶到 audit。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在這裡：verify 已退回過一次，再退回會是第二次，交棒規定這時暫停；測試紅綠與 render 三項修正等你回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第三輪驗證兩列被推翻，暫停還是退回 build？\n\n做了什麼：我重跑整個 fast suite（8750 過，1 個搶 port 的測試單跑通過）和 docs-check，派 adversary 與 render 審查員各一位（sonnet）。\n結果：打包檔、左欄 title、還欠 gate 連結都成立；新測試沒有改壞驗紅，render 審查員回 fix/polish，所以建議退回 build。\n要你決定：退回 build 修這幾點，還是帶著 polish 往 audit 走。\n還沒驗過或有風險：worktree 沒有 vitest，UI 測試這邊沒跑；splitter focus 外框、Tab 走訪沒拍；render 審查員的完整回傳只在 journal，沒存成檔。": "暫停 (Recommended)"
  }
}