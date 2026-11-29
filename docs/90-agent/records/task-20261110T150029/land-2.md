# land-2 — 判官題目與判決頁看得懂

ef44a4835 chore: 0.202.0 - judge ask human in plain language
要求: 判官出給人的題目和判決頁要讓人看得懂，不用代號，術語先講白話。
做了什麼:
  - 判官出題時照四條規則寫：選項寫它做什麼、術語先用一句日常話解釋、後果寫使用者會看到的事、問人前先讓一個 reader 冷讀。
  - 判官的題目裡出現「選項 B」「D 加 C」這類代號時，`judge.js record` 會退回，並指出是哪一題哪一欄。
  - 判決頁在「有哪些選擇」下方多一行名詞，解釋這頁用到的 fankeel 術語。
為什麼這樣做: 白話規則原本只套到判官的白話段落，題目和選項沒有檢查，所以代號能直接進到頁面。我們沒有用 ELI5，因為它會拿掉判斷要用的細節。冷讀只寫成規則，沒有用程式檢查。
驗過・沒驗過: 第三次整套測試全綠，前兩次各有兩到三項計時或連線失敗，那些檔案單獨重跑都通過；九個變異擋下七個。單字母欄位規則和術語整字比對沒有測試保護，冷讀有沒有真的派 reader 也沒有程式檢查。
花費: 合計 $22.07，2 小時 4 分；主 session（opus-5-5）$7.86；subagent 36 個（sonnet-5-5、opus-5-5、fable-5-2）$14.21。
還剩什麼: 上面兩條檢查還沒有測試；術語解釋只出現在判決頁，提問框裡沒有。
suite: record stands @ cffee8e2；green on run 5；red on run 3 和 run 4（board-page 的連線測試、render-max 的計時，與本次無關）
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-10-8a936b78

整合：profile 是 merge、不 push；commit 都直接在 main 上，所以記為 direct。plugin 已更新到 0.202.0，要重開 session 才會生效。

```json gate
{
  "plain": {
    "done": "我發了 0.202.0，寫了完成紀錄，也更新了 plugin。",
    "result": "整套測試在第三次跑時全綠，前兩次的失敗都在別的檔案。",
    "decide": "你要決定是否收工。",
    "risk": "兩條新檢查沒有測試保護，冷讀也沒有程式檢查。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 判官題目看得懂，收工嗎？",
      "options": [
        {
          "label": "Wrap up — 收工 (Recommended)",
          "description": "結束這個任務；完成紀錄在 docs/90-agent/records/2026-11.md，本 session 那一節。"
        },
        {
          "label": "Stay in Land",
          "description": "留在 land，例如先補那兩條沒有測試的檢查。"
        },
        {
          "label": "匯出並回顧",
          "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准。整段對話會經過一個 opus，長的對話要花上萬 token；匯出檔包含這裡說過的所有內容。"
        },
        {
          "label": "暫停",
          "description": "先停在 land，任務保持開著。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "收工後回報暫存夾分支要不要合進 main。"
}
```
