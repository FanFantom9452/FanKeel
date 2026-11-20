{
  "questions": [
    {
      "header": "Survey→Plan",
      "options": [
        {
          "description": "plan 會把 20 條可以現在做的條目分組寫成計畫；要在 Desktop 實按的幾條留到 build 結束後給你按。",
          "label": "Go to Plan (Recommended)"
        },
        {
          "description": "先在這裡改某一條的去處，例如把手機 peer 那條拆小，或從 20 條裡拿掉幾條，再往下走。",
          "label": "Stay in Survey"
        },
        {
          "description": "盤點結果留在報告裡，之後接回來直接從 plan 開始。",
          "label": "暫停"
        }
      ],
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，20 條可以現在做的要進 plan 嗎？\n\n做了什麼：我派 8 個 reader 讀完 62 條 TODO，再親自打開其中 15 處程式碼確認。\n結果：20 條可以現在做，3 條要你決定，11 條還在等，28 條 Watch 留著。\n要你決定：你要決定 20 條要不要全部進 plan，以及 ui.landing、檔案頁深色語法色、station 版面那條怎麼收。\n還沒驗過或有風險：伺服器的 detach 端點和 app.css 不一致的原因都還沒查證，所以這兩條的範圍可能會變大。"
    },
    {
      "header": "ui.landing",
      "options": [
        {
          "description": "四頁外殼沒有「起始頁」這個選擇，所以把 lib/profile.js 的這一列和 profile.md 的說明一起拿掉。",
          "label": "刪掉這個鍵 (Recommended)"
        },
        {
          "description": "打開 station 而網址沒指定頁時，就照這個鍵選頁。",
          "label": "讓外殼讀它"
        },
        {
          "description": "不改程式，只在文件寫明這個鍵目前沒人讀。",
          "label": "留著並寫明沒用"
        }
      ],
      "question": "設定鍵 ui.landing 存了但外殼不讀它，要怎麼處理？"
    },
    {
      "header": "深色語法色",
      "options": [
        {
          "description": "淺色和深色各配一套，都從頁面現有的色票算出；深色那套以 oneDark 類的配色當起點。",
          "label": "照頁面色票配兩套 (Recommended)"
        },
        {
          "description": "裝一個現成的 CodeMirror 深色主題套件，所以多一個依賴。",
          "label": "裝現成的深色主題"
        },
        {
          "description": "語法色不動，只改背景。改得最少，但有些字的對比可能還是不夠。",
          "label": "只把底色調深"
        }
      ],
      "question": "檔案頁的程式碼語法色在深色底看不清，要用哪種配色？"
    },
    {
      "header": "版面那條",
      "options": [
        {
          "description": "你在新外殼上指出還難用的地方，每一處各開一條附量測的新條目，然後關掉這條。",
          "label": "你列出還難用的地方 (Recommended)"
        },
        {
          "description": "直接關檔，不另外開條目。",
          "label": "當作 0.248.0 已做完"
        },
        {
          "description": "等輪詢和 SSE 怎麼推送的決定出來再說。",
          "label": "繼續擋著"
        }
      ],
      "question": "station 版面重新設計已上線，「等版面重新設計任務」那條要怎麼收？"
    }
  ],
  "answers": {
    "Survey -> Plan | fankeel : TODO 全表盤點，20 條可以現在做的要進 plan 嗎？\n\n做了什麼：我派 8 個 reader 讀完 62 條 TODO，再親自打開其中 15 處程式碼確認。\n結果：20 條可以現在做，3 條要你決定，11 條還在等，28 條 Watch 留著。\n要你決定：你要決定 20 條要不要全部進 plan，以及 ui.landing、檔案頁深色語法色、station 版面那條怎麼收。\n還沒驗過或有風險：伺服器的 detach 端點和 app.css 不一致的原因都還沒查證，所以這兩條的範圍可能會變大。": "Go to Plan (Recommended)",
    "station 版面重新設計已上線，「等版面重新設計任務」那條要怎麼收？": "你列出還難用的地方 (Recommended)",
    "檔案頁的程式碼語法色在深色底看不清，要用哪種配色？": "mockup給我看",
    "設定鍵 ui.landing 存了但外殼不讀它，要怎麼處理？": "刪掉這個鍵 (Recommended)"
  }
}