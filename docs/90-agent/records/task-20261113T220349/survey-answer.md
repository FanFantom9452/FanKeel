{
  "questions": [
    {
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？\n\n做了什麼：我把 TODO 的 47 條逐條對過程式、registry 和 git log，這輪沒有派 reader。\n結果：5 條可以這輪直接做，2 條要你決定，其餘 40 條還在等條件，Blocked 裡沒成立的 7 條會重蓋今天日期。\n要你決定：你要決定這輪做哪些，以及被拒刪減紀錄和 land 逐步紀錄兩條怎麼處理。\n還沒驗過或有風險：整套量速要機器閒著才準，因為 build 期間會有 implementer 在跑；main 上還有一個不在 TODO 的 port 紅測試沒查。",
      "header": "Survey→Plan",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "五條 do now 全部進 plan：監控站頁鍵、跨專案查、worktree 收尾對文件、鑽入格查修再拍、整套量速（排在 verify 單獨跑三次，約多 40 分鐘）。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在這一步改清單或某條的判斷，例如要我先查 main 上那個 port 紅測試要不要開成新條目。"
        },
        {
          "label": "不量整套速度",
          "description": "其餘四條進 plan，整套量速留在 Blocked 重蓋日期，等你確定機器整段空著再量，這輪少約 40 分鐘。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，盤點結果留在檔案裡，之後從 Survey 的 gate 接著回答。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "audit｜被拒的刪減會重提 那條要怎麼處理？目前沒有重提發生過的證據。",
      "header": "被拒刪減",
      "options": [
        {
          "label": "關掉等再發生 (Recommended)",
          "description": "沒有證據顯示 audit 真的重提過同一條，先關掉，真的重提時再開。"
        },
        {
          "label": "這輪一起做",
          "description": "加一份被拒提議的紀錄檔，audit 先讀它再提案，並加測試；這輪多一組小工作。"
        },
        {
          "label": "維持 Ready",
          "description": "什麼都不動，下次盤點再問。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "land 紀錄｜原狀存檔續跑 那條你上次選了先設計，這輪要怎麼處理？",
      "header": "land 紀錄",
      "options": [
        {
          "label": "另開單獨任務 (Recommended)",
          "description": "它要和版號鎖併成一份設計，範圍大，另開一個從 design 開始的任務，不拖慢這輪。"
        },
        {
          "label": "這輪加 design",
          "description": "路線加上 design，這輪一起設計並實作逐步紀錄，這輪會明顯變長。"
        },
        {
          "label": "維持 Ready",
          "description": "什麼都不動，下次盤點再問。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？\n\n做了什麼：我把 TODO 的 47 條逐條對過程式、registry 和 git log，這輪沒有派 reader。\n結果：5 條可以這輪直接做，2 條要你決定，其餘 40 條還在等條件，Blocked 裡沒成立的 7 條會重蓋今天日期。\n要你決定：你要決定這輪做哪些，以及被拒刪減紀錄和 land 逐步紀錄兩條怎麼處理。\n還沒驗過或有風險：整套量速要機器閒著才準，因為 build 期間會有 implementer 在跑；main 上還有一個不在 TODO 的 port 紅測試沒查。": "Go to Plan (Recommended)",
    "audit｜被拒的刪減會重提 那條要怎麼處理？目前沒有重提發生過的證據。": "這輪一起做",
    "land 紀錄｜原狀存檔續跑 那條你上次選了先設計，這輪要怎麼處理？": "這輪加 design"
  }
}