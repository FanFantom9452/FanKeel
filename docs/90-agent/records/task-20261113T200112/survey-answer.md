{
  "questions": [
    {
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？\n\n做了什麼：我派五個 reader 把 TODO 的 57 條全部對過程式與 git 紀錄，再自己抽查五處。\n結果：11 條可以這輪直接做，5 條要你決定，其餘 41 條還在等條件，Blocked 的八條都會重蓋今天日期。\n要你決定：你要決定這輪做哪些，以及設計階段、land 紀錄、station 瀏覽器檢查三條怎麼處理。\n還沒驗過或有風險：Watch 裡的偶發紅只看了 git 紀錄沒重跑測試，所以有幾條可能其實已修好。",
      "header": "Survey→Plan",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "報告列的 11 條 do now 全部進 plan；專案清單與外部來源索引較大，plan 可能拆成幾組。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在這一步改清單或某條的判斷，例如要我重跑偶發紅的測試再決定要不要關。"
        },
        {
          "label": "只做小的八條",
          "description": "先不做專案清單、外部來源索引、主控花費這三條大的，其餘八條進 plan；三條大的留在 Ready 等下一輪。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，盤點結果留在檔案裡，之後從 Survey 的 gate 接著回答。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "設計階段與Mockup 那條已在 11-13 選定四步驟，要怎麼處理？",
      "header": "設計階段",
      "options": [
        {
          "label": "另開實作任務 (Recommended)",
          "description": "條目標成已決定並關掉，另開一個任務做四步驟（流程表、走查、plan lint、並行畫圖）；skill 大小上限只剩很少空間，那個任務要一起調。"
        },
        {
          "label": "併進這一輪",
          "description": "把它加進這次的 plan 一起做，這輪會明顯變大。"
        },
        {
          "label": "維持待決",
          "description": "什麼都不動，下次盤點再問。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "land 紀錄｜原狀存檔續跑 那條要怎麼做？",
      "header": "land 紀錄",
      "options": [
        {
          "label": "先開設計任務 (Recommended)",
          "description": "照條目自己的說法，和平行 session 的鎖問題併在一起先設計，再實作逐步紀錄。"
        },
        {
          "label": "只做可重跑",
          "description": "不做逐步紀錄，只讓版本號和紀錄寫入在重跑時不會重複，範圍小。"
        },
        {
          "label": "關掉等再發生",
          "description": "目前沒有新的中斷事件，關掉這條，真的再發生才重開。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "station｜四項沒在瀏覽器看過 那條要怎麼驗？",
      "header": "瀏覽器檢查",
      "options": [
        {
          "label": "agent 截圖你確認 (Recommended)",
          "description": "這輪 verify 用 Chrome 跑 render.js 把四格截圖，你只看圖簽收。"
        },
        {
          "label": "你自己開瀏覽器看",
          "description": "你在瀏覽器手動操作那四項，結果回報後關條目。"
        },
        {
          "label": "只靠測試就關",
          "description": "接受現有測試，不再看畫面，直接關掉。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？\n\n做了什麼：我派五個 reader 把 TODO 的 57 條全部對過程式與 git 紀錄，再自己抽查五處。\n結果：11 條可以這輪直接做，5 條要你決定，其餘 41 條還在等條件，Blocked 的八條都會重蓋今天日期。\n要你決定：你要決定這輪做哪些，以及設計階段、land 紀錄、station 瀏覽器檢查三條怎麼處理。\n還沒驗過或有風險：Watch 裡的偶發紅只看了 git 紀錄沒重跑測試，所以有幾條可能其實已修好。": "Go to Plan (Recommended)",
    "設計階段與Mockup 那條已在 11-13 選定四步驟，要怎麼處理？": "併進這一輪",
    "land 紀錄｜原狀存檔續跑 那條要怎麼做？": "先開設計任務 (Recommended)",
    "station｜四項沒在瀏覽器看過 那條要怎麼驗？": "agent 截圖你確認 (Recommended)"
  }
}