{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 任務卡第四輪，兩個測試弱點與焦點環蓋 3px 內容，退回 build 補還是進 audit？\n\n做了什麼：第四輪驗證：重跑 Work 測試 38 個全過，adversary 讀完整個 diff，render reviewer 全頁重審；fast suite 8746 過 1 紅，docs-check 沒結果。\n結果：adversary 找到兩個測試弱點，render reviewer 回 fix：分隔條焦點環壓住約 3px 內容；其餘版面與 walk F1、F2 都 ok。\n要你決定：要退回 build 補這三點，還是接受現況進 audit。\n還沒驗過或有風險：docs-check 沒有結果；loading 與 base 沒拍；d-changes 檔案清單在 fixture 是 404，未驗證。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit",
          "description": "進 audit：帶著兩個測試弱點與焦點環壓內容的問題，fast suite 有一個測試紅、docs-check 沒有結果；風險是這些留到 audit 才被擋。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build：捲到頂測試補 sel?.id 與 ref 位置的檢查、scrollTo 還原改成刪除、分隔條焦點環畫進欄距內；補完再驗。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：等 docs-check 跑完並查那個紅是否由本輪造成，把結果補進報告再決定。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在 verify：我建議之後退回 build 補兩個測試弱點、焦點環壓內容與 pm-gate-render-rows 測試紅，因為這些是已確認的缺口；這一輪不再自動退回。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 任務卡第四輪，兩個測試弱點與焦點環蓋 3px 內容，退回 build 補還是進 audit？\n\n做了什麼：第四輪驗證：重跑 Work 測試 38 個全過，adversary 讀完整個 diff，render reviewer 全頁重審；fast suite 8746 過 1 紅，docs-check 沒結果。\n結果：adversary 找到兩個測試弱點，render reviewer 回 fix：分隔條焦點環壓住約 3px 內容；其餘版面與 walk F1、F2 都 ok。\n要你決定：要退回 build 補這三點，還是接受現況進 audit。\n還沒驗過或有風險：docs-check 沒有結果；loading 與 base 沒拍；d-changes 檔案清單在 fixture 是 404，未驗證。": "暫停 (Recommended)"
  }
}