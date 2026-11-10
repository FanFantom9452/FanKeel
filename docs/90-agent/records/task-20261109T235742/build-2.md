# Build 第二輪：修 verify 退回的三件事

- lib/guard.js +新增 `rules` 硬停：預答中改 `preanswer.rules`（`task.js profile set/unset`，或任何非純讀的指令碰到 profile.json）一律硬停，任何 allow 都放不過
- hooks/guard.js — 讀 profile 自成一個 try，讀不到時規則為 null，內建四類硬停照舊
- tests/guard-rules-edit.test.js (new) — 釘住以上兩點與繞過寫法
- docs/90-agent/todo/await-24.md、station-91.md — description 改成白話，tests/source.test.js:228 轉綠
- docs/90-agent/todo/guard-11.md、guard-12.md — 標為 done；guard-14.md (new) — 預答時用 Edit/Write 改 profile.json 仍不硬停
- docs/01-guide/profile.md、lib/preanswer-rules.js — 說明改規則本身是硬停
- docs/90-agent/reference/collisions.md、subagents.md — 五處行號由 docs-moved.js 修正

done: 3 of 3 — 沒有計畫檔，三項修正皆完成；整個快速套件 7408 通過、0 失敗（@ 52383b62）；@slow 測試留給 land。
docs-check: 5 fixed and 8 left（profile.md:76 兩處、collisions.md:182/:200、subagents.md:602、model-3.md:12、fankeel-survey/SKILL.md:346、station.md:38 句長；基準版本沒有，是此 build 位移行號造成，皆需不只兩行的改動，留給 land）
deferred: 預答時 Edit/Write 改設定 — guard-14

審查：一位 reviewer 第一輪回五項，我沒有另派確認者，因為第 1、2 項（動詞必須在檔名之前、`profile` 與 `set` 之間不能有旗標）讀正則即可確認，已全部交 implementer 修（第 3 項改記成 guard-14）。第二輪修正沒有再送審查，這是缺口。
注意：提到 profile.json 的提交訊息（例如 `git commit -m "fix profile.json"`）預答中也會被硬停，刻意從嚴。

reads:
- lib/guard.js — HARD_STOPS.rules 與 rulesEdit，新硬停本體
- tests/guard-rules-edit.test.js — 新測試
- hooks/guard.js — 讀 profile 的獨立 try
- docs/90-agent/todo/guard-14.md — 留下的缺口

```json gate
{
  "plain": {
    "done": "我修了 verify 退回的三件事：三筆 TODO 的描述改白話、讀 profile 的 try 獨立、預答中改 preanswer.rules 變成硬停，並重跑整個快速套件。",
    "result": "快速套件 7408 通過、0 失敗；預答中改規則的指令會被硬停，兩筆相關的待辦已標為完成。",
    "decide": "是否進 verify 重驗；另有八筆 docs-check 行號問題要留給 land 處理。",
    "risk": "預答中用 Edit 或 Write 工具改 profile.json 仍不硬停（已另記一筆待辦）；第二輪修正沒有再送審查；含 @slow 的測試沒跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，三項退回修正已完成且套件全綠，進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify 重驗：套件 7408 通過，預答改規則已硬停；用 Edit 工具改設定的缺口已另記一筆待辦。"},
        {"label": "Stay in Build", "description": "留在 build：先補 Edit 工具改設定的缺口，或對第二輪修正再派一位審查員；代價是多一輪。"},
        {"label": "暫停", "description": "先停在這裡，之後再接手；修正都已提交，報告在這一輪的 build 報告檔。"}
      ]
    }
  ],
  "next": "進 verify 重驗三項修正；Edit 工具缺口與八筆行號問題留給 land。"
}
```
