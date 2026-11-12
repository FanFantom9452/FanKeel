{
  "questions": [
    {
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份 10 項加開場分組列表進 plan 嗎？",
      "header": "Survey→Plan",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "plan 會把 10 筆 do now 條目和開場分組列表寫成任務；等待中的 37 筆維持原狀，只重新蓋今天的日期。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在盤點，改哪些條目算 do now，或補查 fk/ 分支與整套測試紀錄。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，之後從 Go to Plan 接著做。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "render.json 補四類格（任務卡分頁、流程圖、ERD 的 light 與 412）要怎麼處理？",
      "header": "render格",
      "options": [
        {
          "label": "四類都補並重拍 (Recommended)",
          "description": "四類格都加進 render.json，由 render reviewer 重拍，拿到 ship 才結案。"
        },
        {
          "label": "只補 ERD 兩格",
          "description": "只加 ERD 的 light 與 412；任務卡與流程圖可能已被 f-board 頁涵蓋。"
        },
        {
          "label": "不補，條目關掉",
          "description": "verify 用別的方式檢查這些畫面，條目直接移除。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "bench --cap 的上限迴圈沒有測試，要怎麼補？",
      "header": "bench 測試",
      "options": [
        {
          "label": "抽到 lib 再測 (Recommended)",
          "description": "把 scripts/bench.js 的迴圈判斷抽進 lib，寫單元測試，不需要假的 claude。"
        },
        {
          "label": "用假 claude 測",
          "description": "保留原結構，用替身 claude 執行檔帶 --cap 跑整段。"
        },
        {
          "label": "接受現狀",
          "description": "capStop 已有測試，迴圈本身不補，條目關掉。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "UI 元件庫參考清單的事件已發生（station v2 選了 React+Vite+shadcn），這筆要怎麼處理？",
      "header": "元件庫清單",
      "options": [
        {
          "label": "關掉條目 (Recommended)",
          "description": "決策文件已記下選型，清單的任務完成，條目移除。"
        },
        {
          "label": "留作 v2 參考",
          "description": "v2 後續階段可能還用得到 Sonner、Vaul、cmdk 等，條目留在 Watch 並重新蓋日期。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Plan | fankeel : TODO 全表盤點，照這份 10 項加開場分組列表進 plan 嗎？": "Go to Plan (Recommended)",
    "render.json 補四類格（任務卡分頁、流程圖、ERD 的 light 與 412）要怎麼處理？": "四類都補並重拍 (Recommended)",
    "bench --cap 的上限迴圈沒有測試，要怎麼補？": "抽到 lib 再測 (Recommended)",
    "UI 元件庫參考清單的事件已發生（station v2 選了 React+Vite+shadcn），這筆要怎麼處理？": "關掉條目 (Recommended)"
  }
}