{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，第三輪四項修補都完成，進 verify 重驗？\n\n做了什麼：我派了 3 個 sonnet implementer 做四項修補。之後再派 1 個修正輪，重生 flow 快照並縮小 land.js 與 record.js 的 catch，最後由 1 個 reviewer 審過。\n結果：fast suite 8406 過 4 敗，4 敗與上一輪 verify 相同；docs-check 只剩一條早於本 task 的引用。\n要你決定：是否進 verify 重驗這四項。\n還沒驗過或有風險：沒有實際變異驗證；兩條 file:// 測試沒用 Chrome 重跑；pane 的 openGateAt 備援目前沒有測試觀察得到。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗：pane 鍵、landlog 只吞 ENOENT、重啟重問、等你計入開著的 gate 都已做完並過測試。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：例如刪掉 openGateAt 備援，或補 pkeyOf 的磁碟代號大小寫，再進 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，等你回來再決定是否進 verify；程式與報告都已在 main。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，第三輪四項修補都完成，進 verify 重驗？\n\n做了什麼：我派了 3 個 sonnet implementer 做四項修補。之後再派 1 個修正輪，重生 flow 快照並縮小 land.js 與 record.js 的 catch，最後由 1 個 reviewer 審過。\n結果：fast suite 8406 過 4 敗，4 敗與上一輪 verify 相同；docs-check 只剩一條早於本 task 的引用。\n要你決定：是否進 verify 重驗這四項。\n還沒驗過或有風險：沒有實際變異驗證；兩條 file:// 測試沒用 Chrome 重跑；pane 的 openGateAt 備援目前沒有測試觀察得到。": "Go to Verify (Recommended)"
  }
}