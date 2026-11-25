{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，快測剩 1 紅、render 仍判 fix，要進 Land 嗎？\n\n做了什麼：我單獨跑了完整快測，只剩 1 個紅；並請 render reviewer 重審，確認 11 個 tap-spacing 是 probe 的問題、2 個 cutNoTitle span 是頁面的問題。\n結果：快測 7673 過、1 紅（skills/registry.json 過期）；render 仍判 fix，所以 ledger 的 H3、H2、J2、J3、L1 沒記完成，這輪不能進 Land。\n要你決定：要不要回 Build 修 registry、兩個沒有 title 的省略號 span 與 probe 的捲動座標，修完再驗一輪。\n還沒驗過或有風險：沒派 adversary，沒逐元素 dump 那 11 對，沒跑 @slow 計時測試，stress 下 m-phone 與 shell-header 溢出沒拍基準圖，不知是不是舊問題。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "不建議：registry 紅與頁面 title 缺漏還在，render 沒到 ship，ledger 五項無法記完成，land 會被擋"
        },
        {
          "label": "Back to Build",
          "description": "回 build 修四件事：重生 registry、兩個 span 加 title、probe 略過被裁掉的目標、查 stress 溢出；修完再驗一輪，ledger 完成留到 render ship"
        },
        {
          "label": "Stay in Verify",
          "description": "留在這裡再補查：逐元素 dump 11 對、派 adversary、跑 @slow 計時測試，但不會改任何東西"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在這裡：這輪要改的是程式與技能，驗證階段不能改，等你決定回 build 還是別的做法"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，快測剩 1 紅、render 仍判 fix，要進 Land 嗎？\n\n做了什麼：我單獨跑了完整快測，只剩 1 個紅；並請 render reviewer 重審，確認 11 個 tap-spacing 是 probe 的問題、2 個 cutNoTitle span 是頁面的問題。\n結果：快測 7673 過、1 紅（skills/registry.json 過期）；render 仍判 fix，所以 ledger 的 H3、H2、J2、J3、L1 沒記完成，這輪不能進 Land。\n要你決定：要不要回 Build 修 registry、兩個沒有 title 的省略號 span 與 probe 的捲動座標，修完再驗一輪。\n還沒驗過或有風險：沒派 adversary，沒逐元素 dump 那 11 對，沒跑 @slow 計時測試，stress 下 m-phone 與 shell-header 溢出沒拍基準圖，不知是不是舊問題。": "暫停 (Recommended)"
  }
}