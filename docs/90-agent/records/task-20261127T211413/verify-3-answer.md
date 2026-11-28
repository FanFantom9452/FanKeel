{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : 兩個缺口已重驗，進 audit？\n\n做了什麼：我重驗了兩個被打回的缺口：實跑 12 種連結樣本，並跑完 fast 層測試與三個相關測試檔。\n結果：結果：控制字元連結都留成文字，相關測試 101 of 101 過，fast 層 8336 of 8346 過，唯一紅的是連接埠測試。\n要你決定：要你決定：進 audit，還是先補測試樣本與計畫紀錄的過時文字？\n還沒驗過或有風險：沒驗到的：真實瀏覽器、ledger、沒派 adversary、那個紅的連接埠測試的根因，以及 60 字元主機名加空 station.link 的 2403 字案例。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：兩個修補都實跑驗過；已知殘留是低嚴重度，包括測試樣本沒涵蓋中間控制字元，與一個疑似無關的連接埠測試紅。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：派 adversary 與真實瀏覽器再驗一輪，或先關掉 28905/28906 伺服器重跑紅的測試。"
        },
        {
          "label": "Back to Build",
          "description": "回 build：補 tests/mdhtml.test.js 的中間控制字元樣本、更新計畫紀錄的過時文字。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，證據都寫在這輪驗證報告裡，回來再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : 兩個缺口已重驗，進 audit？\n\n做了什麼：我重驗了兩個被打回的缺口：實跑 12 種連結樣本，並跑完 fast 層測試與三個相關測試檔。\n結果：結果：控制字元連結都留成文字，相關測試 101 of 101 過，fast 層 8336 of 8346 過，唯一紅的是連接埠測試。\n要你決定：要你決定：進 audit，還是先補測試樣本與計畫紀錄的過時文字？\n還沒驗過或有風險：沒驗到的：真實瀏覽器、ledger、沒派 adversary、那個紅的連接埠測試的根因，以及 60 字元主機名加空 station.link 的 2403 字案例。": "Go to Audit (Recommended)"
  }
}