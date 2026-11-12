fankeel map — 2190 markdown files, 6 planned, not built, 524 retired, 533 undeclared（HEAD 1cafdc792，已重跑 map.js）

```
fankeel survey — 3971 files, matching: pushcontext, context.js, requiregraph, check-report, affected, budget
source: git
skipped: 1 over the size cap, 1535 with no pattern for their extension
declarations: lib/render.js:830 pushContext; lib/requires.js:51 requireGraph; scripts/survey.js:569 affectedReport
files whose name matches: scripts/context.js, lib/context.js, tests/survey-affected.test.js, tests/requires-affected.test.js, tests/context-budget.test.js
```

做法已由判決 85（docs/90-agent/judgements/2026-11-12-survey-module-miss.md）定案，這站只盤點現成的東西。

- lib/stages.js:791 — 只有 design、plan 傳 `model: opus`，其餘 `no model`；survey 改 opus 就是把 `['design','plan']` 加上 `'survey'`，agents/fankeel-brain.md:5 仍是 `model: sonnet`。
- tests/stages.test.js:1239 — 預算迴圈寫死 `['verify','land']`，要放寬成七站。
- lib/render.js:830 — `pushContext` 把 context.md 整份貼進 brief，呼叫點 :701（brain）與 :964（其他 agent）；scripts/ledger.js:487-519 `prefix()` 是第三個。
- scripts/context.js:24 — `CAP = 40`，每行沒有站別標記，`show` 不能篩。
- scripts/survey.js:569 — `affectedReport` 一次一個 .js、只印直接 require 者；:554 `--check-report` 只查 considerations 列。
- lib/requires.js:51 — `requireGraph` 可重用於批次鄰居清單。
- `added at gate:`、`survey-miss`、`modules:` 在 lib、scripts、skills、hooks 全部搜不到，三者都是新增。

planned, not built: 6 頁（見 .fankeel/map.md），與本題無關
not found: `survey-miss`、`added at gate`、`modules:`（新名詞，專案內尚無）
unknown: 站別戳記怎麼寫進 context.md 舊行（無戳記的舊行要全站可見或略過）由 design 決定；hooks/gate.js 接點判決 85 也列為未開
skipped: 1535 個無宣告樣式的檔案（json、md、assets 等）與 1 個超大檔，皆非本題的程式路徑，只報數；我沒有另派 reader，因為判決 85 已讀過同一批
users: none — 無前端
considerations: stops=none; away=n; neighbours=none
class: architectural — 要同時改 survey、audit 規則、context 注入三支組裝程式與 gate，牽動多站介面
route: unchanged

reads:
docs/90-agent/judgements/2026-11-12-survey-module-miss.md — 判決 85 的 pick、注入表、六、pick 的細節
lib/render.js — :701、:830、:964 的 context 注入
scripts/ledger.js — :487-519 prefix()
scripts/context.js — 站別戳記要加在這
scripts/survey.js — :554、:569 的量漏與鄰居對帳接點
lib/stages.js — :791 與各站 budget
tests/stages.test.js — :1239 預算測試


```json gate
{
  "plain": {
    "done": "盤點判決 85 要動的現成程式：模型選擇句、預算測試、context 注入三處、--affected 與 --check-report。",
    "result": "survey 模型切換只要改 lib/stages.js:791 一處；context 注入有三個組裝點；added at gate、survey-miss、modules: 都要新做。",
    "decide": "是否照判決 85 的三步加上 survey 改 opus 進入 design。",
    "risk": "沒有量過實際送出的 brief 大小，也沒開 hooks/gate.js；舊 context 行沒有站別標記，design 要決定怎麼處理。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : survey 漏模組三步加 opus，是否進入 design？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 分類，design 照判決 85 設計三步並讓 survey 改 opus；controller 只拿路徑。"
        },
        {
          "label": "Stay in Survey",
          "description": "分類或盤點有誤時留在這站，例如你認為 context 注入不只三個組裝點，或想先改範圍。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Design：量漏、鄰居對帳、分站裁切、survey 改 opus、added at gate 行、預算測試七站。"
}
```
