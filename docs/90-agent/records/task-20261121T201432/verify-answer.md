{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 重新設計 station 手機版 /m，驗證已過，要進 Audit 嗎？\n\n做了什麼：我跑了快速測試與 docs-check，並派一位審查者和一位渲染審查者檢查 /m 新版。\n結果：7474 項測試全過，12 個畫面與原型相符，審查者沒有推翻任何宣稱。\n要你決定：要不要直接進 Audit，還是先退回 Build 修渲染審查列的 polish 項目。\n還沒驗過或有風險：F2 到 F5 流程的截圖拍不到，使用者在手機上開 /m 也沒有實測；a11y 的 focus ring 項目沒有 base 圖可比對。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 Audit：測試全過、審查者沒有推翻任何宣稱，渲染的 polish 項目留作 TODO，不擋出貨。"
        },
        {
          "label": "Back to Build",
          "description": "退回 Build 修 gate 面板選項位置、focus ring、點擊間距；會多一輪 build 與 verify。"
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
    "Verify -> Audit | fankeel : 重新設計 station 手機版 /m，驗證已過，要進 Audit 嗎？\n\n做了什麼：我跑了快速測試與 docs-check，並派一位審查者和一位渲染審查者檢查 /m 新版。\n結果：7474 項測試全過，12 個畫面與原型相符，審查者沒有推翻任何宣稱。\n要你決定：要不要直接進 Audit，還是先退回 Build 修渲染審查列的 polish 項目。\n還沒驗過或有風險：F2 到 F5 流程的截圖拍不到，使用者在手機上開 /m 也沒有實測；a11y 的 focus ring 項目沒有 base 圖可比對。": "Go to Audit (Recommended)"
  }
}