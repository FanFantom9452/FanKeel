{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，Pane 四項視覺成立但快速 suite 還有 2 條鄰居紅，進 Land 嗎？\n\n做了什麼：我重跑了快速 suite 與 docs-check，並用 HEAD 重畫 Pane 的現在與警戒兩張圖，和舊圖並排成 compare3.png，另開 TODO「Pane｜build 任務完成數與耗時」。\n結果：四項 Pane 視覺都成立；快速 suite 8301 過、2 紅，兩條紅在鄰居檔。\n要你決定：是否帶著這 2 條鄰居紅與帳本沒有完成線進 Land，還是先回 Build 處理。\n還沒驗過或有風險：沒有派對抗審查也沒有 mutation；兩條紅未修，land 的 suite 檢查可能會擋下。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；兩條紅是鄰居檔問題，land 的完整 suite 若仍紅會停下來，帳本沒有完成線是「ban-check｜基線全紅」那條 TODO 的基線紅。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build 補對抗審查與 mutation，並處理「ban-check｜基線全紅」的 11 行 renameSync，才能讓帳本登記完成；會動到鄰居檔。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify 補派對抗審查再問一次；其他結果不變。"
        },
        {
          "label": "暫停",
          "description": "停在這裡；對照圖與新開的 TODO「Pane｜build 任務完成數與耗時」都已存檔，不受影響。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，Pane 四項視覺成立但快速 suite 還有 2 條鄰居紅，進 Land 嗎？\n\n做了什麼：我重跑了快速 suite 與 docs-check，並用 HEAD 重畫 Pane 的現在與警戒兩張圖，和舊圖並排成 compare3.png，另開 TODO「Pane｜build 任務完成數與耗時」。\n結果：四項 Pane 視覺都成立；快速 suite 8301 過、2 紅，兩條紅在鄰居檔。\n要你決定：是否帶著這 2 條鄰居紅與帳本沒有完成線進 Land，還是先回 Build 處理。\n還沒驗過或有風險：沒有派對抗審查也沒有 mutation；兩條紅未修，land 的 suite 檢查可能會擋下。": "Go to Land (Recommended)"
  }
}