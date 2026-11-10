# build-2 — 判官題目與判決頁看得懂

- lib/plain.js +25 — `optionCodes` 與 `TERMS`
- lib/askhuman.js +13 — `questionProblem` 檢查代號與 bareCodes
- lib/judgepage.js +11/-2 — `glanceOf` 加 `名詞：` 行
- agents/fankeel-judge.md +14 — 四條出題規則與冷讀步驟
- tests/askhuman.test.js、tests/judge-page.test.js — 新斷言，各附 red-when
- docs/90-agent/reference/plain-language.md +2 — 規則也套到 `ask human:`

done: 6 of 6 — 設計表六列（無 plan，無 ledger），範圍 8b9fd362c..57644b86f
docs-check: 本次改動的檔案沒有新發現；其餘 moved 發現指向 lib/station.js、lib/profile.js、lib/stages.js 等本次沒動的檔案，我沒有逐一查它們是否早於本次，未修。
deferred: 無

整枝審查（1 位 reviewer，sonnet）：相關五個測試檔 119 項全過。找到的問題我已逐項查證：
- `optionCodes` 會誤擋「選 C 語言」「A 與 B 兩組比較」「A、B 都行」「維他命（D）」（我自己跑過，屬實）。裁決：接受。設計的目的就是擋「D 加 C」「選項 B」這類寫法，誤擋時 `judge.js record` 會退回，判官改寫即可；「A/B 測試」「plan B」不會被擋。代價是偶爾要改寫一次題目。
- 術語解釋只在判決頁 `glanceOf`，且只比對小寫整字；流程圖與 AskUserQuestion 不加。設計已知，未處理。
- 冷讀只靠文字規則，沒有程式檢查 reader 真的被派。設計已知，未處理。
- 設計寫 tests/judgepage.test.js，實際檔名 tests/judge-page.test.js，只是名稱差異。

未能確認：完整快測沒有在本 session 跑完。suite.js 被另一個 session（pid 107648）的鎖占住，我的 `--wait` 結束但沒有 suite.json 可讀，所以整個 tests/ 是否全綠未知；只確認相關五個檔通過。reviewer 沒有對每個新測試套用變異驗證 red-when。

reads:
- lib/plain.js — optionCodes 的規則與誤擋範圍
- lib/askhuman.js — questionProblem 的檢查面
- agents/fankeel-judge.md — 出題規則與冷讀步驟
- tests/askhuman.test.js — 新斷言與 red-when

```json gate
{
  "plain": {
    "done": "判官題目與判決頁的白話規則已做完：擋掉選項代號、判決頁加術語解釋、judge 規則加冷讀步驟，並有測試。",
    "result": "相關五個測試檔 119 項全過，整枝審查找到的問題已查證並裁決；完整測試套件因被另一個 session 占用沒有跑完。",
    "decide": "是否接受代號檢查偶爾誤擋「選 C 語言」這類句子，並進入 verify。",
    "risk": "完整測試套件未確認全綠；術語解釋只在判決頁，冷讀沒有程式檢查；各項新測試沒有逐一做變異驗證。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 判官題目看得懂已做完，接受代號檢查偶爾誤擋並進入驗證？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入驗證，由 verify 重跑完整測試並逐一做變異驗證；代價是判官題目寫了「選 C 語言」這類句子時會被退回一次要改寫。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，把 optionCodes 的「A 與 B」「A、B」「（D）」規則收窄後再審；代價是要多一輪修正，也可能漏擋真正的代號。"
        },
        {
          "label": "暫停",
          "description": "先停下來，現在不進入驗證；已提交的內容留在 main，下次從 verify 接續。"
        }
      ]
    }
  ],
  "next": "進入 verify：重跑完整測試並對新測試做變異驗證。"
}
```
