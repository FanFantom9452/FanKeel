{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : Desktop Pane key 修正，探針與單元測試都過，fast suite 有 1 項無關的逾時失敗，進 land 嗎？\n\n做了什麼：我在真實引擎上跑了探針，desktop 與 terminal 都通過，並用暫存副本驗證新測試在舊 key 下會紅。\n結果：key 修正成立，pane.test.js 113 項全過；整套 fast suite 有 1 項逾時失敗（station-cli，與 pane 無關）。\n要你決定：要不要在 fast suite 有 1 項無關逾時失敗的情況下進 Land。\n還沒驗過或有風險：station-cli 逾時測試單獨重跑仍失敗，未在基底比對；adversary 沒派；探針只畫空 Pane，不涵蓋雙層 Client。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "land 本來就會跑完整 suite，會再跑一次，能確認那項逾時是否重現；因為修改只動一行 key，風險小。"
        },
        {
          "label": "Stay in Verify",
          "description": "先補派 adversary 並在基底提交上比對 station-cli 逾時，確認沒有別的測試被影響後再決定。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再回來處理。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : Desktop Pane key 修正，探針與單元測試都過，fast suite 有 1 項無關的逾時失敗，進 land 嗎？\n\n做了什麼：我在真實引擎上跑了探針，desktop 與 terminal 都通過，並用暫存副本驗證新測試在舊 key 下會紅。\n結果：key 修正成立，pane.test.js 113 項全過；整套 fast suite 有 1 項逾時失敗（station-cli，與 pane 無關）。\n要你決定：要不要在 fast suite 有 1 項無關逾時失敗的情況下進 Land。\n還沒驗過或有風險：station-cli 逾時測試單獨重跑仍失敗，未在基底比對；adversary 沒派；探針只畫空 Pane，不涵蓋雙層 Client。": "Go to Land (Recommended)"
  }
}