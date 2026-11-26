{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : design reviewer 與 design-review 閘門，要回 build 補 hooks/gate.js 的測試嗎？\n\n做了什麼：我在本分支跑了 13 個相關測試檔，刪掉兩處新檢查各做一次變異，並派了一位對抗審查員檢查證據。\n結果：gate-check.js:43 與 stagegate.js:111 被測試殺掉；hooks/gate.js:801 沒有測試，刪掉它測試仍全綠。\n要你決定：要不要回 build 補 hooks/gate.js:801 的測試，還是帶著這個缺口進 land。\n還沒驗過或有風險：完整 suite 因登記根目錄在主 checkout，跑的不是本分支；6 個失敗看起來與本變更無關，但沒有基線對照。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "補一個 stage agent 自己跑 design 的測試，讓 hooks/gate.js:801 刪掉就會變紅；這是對抗審查員唯一推翻的一列。"
        },
        {
          "label": "Stay in Verify",
          "description": "再多跑一輪，例如在 commit a37f7e93a 基線上跑那 6 個失敗測試，確認它們本來就紅。"
        },
        {
          "label": "Go to Land",
          "description": "帶著 hooks/gate.js:801 沒有測試的缺口直接收尾；另一處 gateErrors 仍會擋住，所以功能上不會漏，但這一處日後被改壞不會有人發現。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : design reviewer 與 design-review 閘門，要回 build 補 hooks/gate.js 的測試嗎？\n\n做了什麼：我在本分支跑了 13 個相關測試檔，刪掉兩處新檢查各做一次變異，並派了一位對抗審查員檢查證據。\n結果：gate-check.js:43 與 stagegate.js:111 被測試殺掉；hooks/gate.js:801 沒有測試，刪掉它測試仍全綠。\n要你決定：要不要回 build 補 hooks/gate.js:801 的測試，還是帶著這個缺口進 land。\n還沒驗過或有風險：完整 suite 因登記根目錄在主 checkout，跑的不是本分支；6 個失敗看起來與本變更無關，但沒有基線對照。": "Back to Build (Recommended)"
  }
}