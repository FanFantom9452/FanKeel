{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 兩列修好、10 敗都非本批造成，進 audit 嗎？\n\n做了什麼：我重驗上一輪退回的兩列、在 commit fea1396f3 跑了 5 個突變，並把快速 suite 的 12 個敗測逐個對照 base 與這批的尖端。\n結果：兩列修正成立；突變 5 個殺掉 4 個；12 個敗測都是前人或鄰居造成，這批尖端 commit ce2a5d4ab 上相關測試檔全過。\n要你決定：要你決定：照現狀進 audit，還是先回 build 補 stop-failure 倖存突變的測試。\n還沒驗過或有風險：stop-failure.js:26 的突變活下來；這輪沒派對手 reviewer；手機卡片 render 與 StopFailure 真實欄位沒驗；兩個只在工作樹紅的測試沒查出原因。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；倖存的 stop-failure.js:26 突變只會多記一筆 stuck，會留作已知的覆蓋缺口，audit 照常檢查。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補一個測試釘住未啟用 session 不寫 stuck，殺掉倖存突變；多一輪，約一個小測試的量。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，要我再補派對手 reviewer 或把 12 個敗測二分到更小的鄰居 commit，不改任何檔案。"
        },
        {
          "label": "暫停",
          "description": "先暫停；結果都寫在這份驗證報告裡，任務停在 verify。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 兩列修好、10 敗都非本批造成，進 audit 嗎？\n\n做了什麼：我重驗上一輪退回的兩列、在 commit fea1396f3 跑了 5 個突變，並把快速 suite 的 12 個敗測逐個對照 base 與這批的尖端。\n結果：兩列修正成立；突變 5 個殺掉 4 個；12 個敗測都是前人或鄰居造成，這批尖端 commit ce2a5d4ab 上相關測試檔全過。\n要你決定：要你決定：照現狀進 audit，還是先回 build 補 stop-failure 倖存突變的測試。\n還沒驗過或有風險：stop-failure.js:26 的突變活下來；這輪沒派對手 reviewer；手機卡片 render 與 StopFailure 真實欄位沒驗；兩個只在工作樹紅的測試沒查出原因。": "Go to Audit (Recommended)"
  }
}