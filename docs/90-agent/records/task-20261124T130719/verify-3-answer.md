{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，補驗 F1 到 F3 後要進 Land 嗎？\n\n做了什麼：你選了留在 verify，我補驅動 F1 到 F3 並看截圖，另外重拍 m-ask-flip，沒有重派 render reviewer。\n結果：F1、F2 走得通，F3 的 null 狀態走得通、off 狀態沒驅動；m-ask-flip 只剩舊溢出；但 reviewer 沒重審，所以 ledger 四項仍沒有 ship 證據。\n要你決定：要不要帶著這幾個缺口進 Land，把 7 個間距與基準圖缺口開成 TODO，ledger 四項留著不記。\n還沒驗過或有風險：1024 寬 7 個間距未判定；對照組不乾淨；m-ask-multi 與 m-ask-flip 沒有基準圖；正式的 28888 從沒被驗過；F3 的 off 狀態沒看。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land，殘留的間距與基準圖缺口開成 TODO，ledger 四項不記完成"
        },
        {
          "label": "Stay in Verify",
          "description": "再留一輪：重派 render reviewer 審到 ship，機器卡，預計很久"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你決定要不要批准對正式 28888 做唯讀的 render"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，補驗 F1 到 F3 後要進 Land 嗎？\n\n做了什麼：你選了留在 verify，我補驅動 F1 到 F3 並看截圖，另外重拍 m-ask-flip，沒有重派 render reviewer。\n結果：F1、F2 走得通，F3 的 null 狀態走得通、off 狀態沒驅動；m-ask-flip 只剩舊溢出；但 reviewer 沒重審，所以 ledger 四項仍沒有 ship 證據。\n要你決定：要不要帶著這幾個缺口進 Land，把 7 個間距與基準圖缺口開成 TODO，ledger 四項留著不記。\n還沒驗過或有風險：1024 寬 7 個間距未判定；對照組不乾淨；m-ask-multi 與 m-ask-flip 沒有基準圖；正式的 28888 從沒被驗過；F3 的 off 狀態沒看。": "Go to Land (Recommended)"
  }
}