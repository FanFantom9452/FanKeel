{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，要帶著 probe 修法未驗證的風險進 verify 嗎？\n\n做了什麼：我重生了 registry，替兩個被省略號切掉的 span 加了 title，並讓 a11y probe 略過被裁掉的控制項，已 commit；快測抓到 sources-doc 紅，也已修好。\n結果：快測 7674 過，唯一的紅已修；但 probe 的修法在真實 TODO 頁上沒驗，而且 m-phone 溢出沒拍基準圖。\n要你決定：要不要現在回 verify 讓它用 28888 重跑 render 驗證，以及要不要把兩條缺漏加進 build 的 review 範本。\n還沒驗過或有風險：11 個 tap-spacing 可能沒消失：列若是被 sticky 的頂欄蓋住而不是被自己的捲動容器裁掉，這輪的修法不會生效；m-phone 溢出是否為舊問題不明。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "verify 可用真實 station 重跑 TODO 頁的 a11y，一次確認 11 個命中是否消失，並重審 render；若沒消失就再回 build 改用 elementFromPoint"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 把兩條 review 檢查寫進 skills/fankeel-build/SKILL.md，會觸發完整快測"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你批准對 28888 的 render 指令，或決定 m-phone 溢出要不要先拍基準圖"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，要帶著 probe 修法未驗證的風險進 verify 嗎？\n\n做了什麼：我重生了 registry，替兩個被省略號切掉的 span 加了 title，並讓 a11y probe 略過被裁掉的控制項，已 commit；快測抓到 sources-doc 紅，也已修好。\n結果：快測 7674 過，唯一的紅已修；但 probe 的修法在真實 TODO 頁上沒驗，而且 m-phone 溢出沒拍基準圖。\n要你決定：要不要現在回 verify 讓它用 28888 重跑 render 驗證，以及要不要把兩條缺漏加進 build 的 review 範本。\n還沒驗過或有風險：11 個 tap-spacing 可能沒消失：列若是被 sticky 的頂欄蓋住而不是被自己的捲動容器裁掉，這輪的修法不會生效；m-phone 溢出是否為舊問題不明。": "Go to Verify (Recommended)"
  }
}