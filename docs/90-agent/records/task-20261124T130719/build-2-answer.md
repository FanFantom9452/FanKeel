{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，render 還剩 11 個 tap-spacing 待判，要進 Verify 嗎？\n\n做了什麼：我修了 6 個紅測試、補了五組任務審查發現的缺測試與一個關閉面板後焦點丟失的缺陷，改了 a11y probe 與手機 sheet 的換行，並重建 bundle。\n結果：6 個紅測試單跑已綠；render 再審仍判 fix，所以 H3、H2、J2、J3、L1 還不能在 ledger 記完成。\n要你決定：要不要接受「展開群組後 TODO 列旁 11 個 tap-spacing」當 probe 的座標誤差並進 Verify，還是再回 Build 查實。\n還沒驗過或有風險：快測這次 121 個紅沒完整重跑，只抽樣單跑；reviewer 沒真跑突變；重拍 bundle 的那一步，要等 land 與 plugin update。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "6 個紅測試已修，其餘 render 問題只剩展開群組後的間距（懷疑是 probe 座標）；進 Verify 重跑完整快測並再問 render 審查，ledger 完成留到那時"
        },
        {
          "label": "Stay in Build",
          "description": "再派一位查那 11 個間距與 2 個 cutNoTitle 是頁面還是 probe 的問題，並完整重跑快測，之後才進 Verify"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你看過 scratch/rr2 的圖與快測紅的清單再決定"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，render 還剩 11 個 tap-spacing 待判，要進 Verify 嗎？\n\n做了什麼：我修了 6 個紅測試、補了五組任務審查發現的缺測試與一個關閉面板後焦點丟失的缺陷，改了 a11y probe 與手機 sheet 的換行，並重建 bundle。\n結果：6 個紅測試單跑已綠；render 再審仍判 fix，所以 H3、H2、J2、J3、L1 還不能在 ledger 記完成。\n要你決定：要不要接受「展開群組後 TODO 列旁 11 個 tap-spacing」當 probe 的座標誤差並進 Verify，還是再回 Build 查實。\n還沒驗過或有風險：快測這次 121 個紅沒完整重跑，只抽樣單跑；reviewer 沒真跑突變；重拍 bundle 的那一步，要等 land 與 plugin update。": "Go to Verify (Recommended)"
  }
}