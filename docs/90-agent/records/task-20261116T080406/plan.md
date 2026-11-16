docs/90-agent/plans/2026-11-16-handover-land-index.md — 8 tasks，分四組（索引加四份組計畫）

A land（`docs/90-agent/plans/2026-11-16-handover-land-a-land.md`）
1. 定性測試、land-log 的 `test` 行、`land.js release`、升版不放鎖、等待行 — scripts/land.js, lib/landlog.js, scripts/version.js, tests/suite-tree-main.test.js, tests/land-release.test.js, tests/land.test.js, tests/landlog.test.js
2. 交棒中 `land.js clean` 先自證再刪 — scripts/land.js, tests/land.test.js

B guard（`...-b-guard.md`）
1. `landAllows` 與 `extra` 參數：照 profile 放行 land 的合併與自己的清理 — lib/guard.js, hooks/guard.js, tests/guard-preanswer.test.js
2. `stuck` 走 `NOTE_VERBS`、`PROFILE_KEY` 護住 land 鍵、交棒的 deny 說哪一層擋 — lib/guard.js, tests/guard-split.test.js

C text（`...-c-text.md`）
1. 人開過口後，hook 與注入規則照實說 — hooks/wrap-up.js, hooks/gate.js, lib/stages.js, tests/wrap-up-spoke.test.js
2. task.js 說明與 land skill 的交棒段、合併後順序 — scripts/task.js:2154-2158, skills/fankeel-land/SKILL.md, tests/skill-size.test.js, tests/land-skill-handover.test.js
3. 決策頁：人當下的話 > profile > 交棒預答 > hook 預設 — docs/03-decisions/2026-11-16-handover-profile-order.md, docs/03-decisions/2026-11-11-plan-handover.md, docs/README.md, tests/decision-handover-order.test.js

D guide（`...-d-guide.md`）
1. 說明頁的 land 順序 — docs/01-guide/development.md, tests/guide-land-order.test.js

定性問題我先讀出了答案：`suite.js --tree <main>` 對有 worktree 的 session 會被拒絕（`scripts/suite.js:533`，`tests/suite.test.js:248` 已釘住），所以 A 組 Task 1 先寫定性測試釘住這件事，合併後的綠燈改由 `land.js release` 在主線跑測試、寫成 land-log 的 `test` 行。建造順序是 A 和 C 同時，B 等 A，D 等 C。每個任務都派 opus、effort high，因為這是 architectural 任務的下限。

constraints: 12 lines, from map.md（A 組；各組各自產生）
lint: fankeel ledger — lint: clean（索引與四份組計畫都乾淨）
reviewer: 四組各派一個 fankeel-reviewer（high），共 8 處缺口，7 處已修：A 組補上「升版後鄰座仍被鎖、release 後才放」的測試與 `tests/tmp.js` 的 Read；B 組補齊只跑不寫的測試檔；C 組改正行號與過時的風險句；說明頁 `docs/01-guide/development.md` 原本沒有任務，另立 D 組。剩一處是 D 組 Coverage 表把行號寫成 :404-416（應為 :405-418），只是引用，不影響做法，我不能改組計畫，留給 build。
intends: 25 個路徑，沒有鄰座重疊。

reads:
docs/90-agent/plans/2026-11-16-handover-land-index.md — 共用介面與建造順序
docs/90-agent/plans/2026-11-16-handover-land-a-land.md — 先做的那組，Task 1 是定性測試
.fankeel/build/task-20261116T080406/context.md — 已驗證的行號與事實

```json gate
{
  "plain": {
    "done": "我把做法拆成四組共 8 個任務，四位 reviewer 各看一組，找到的缺口除一處行號外都補上了。",
    "result": "合併後的綠燈改由 land.js release 在主線跑測試並記進 land-log，因為 suite.js 拒絕替有 worktree 的任務跑主線。",
    "decide": "你要決定是否接受這份計畫開始 build，以及之後各站要交棒自動走 Recommended 還是每站照問。",
    "risk": "計畫裡的測試碼都還沒實際跑過，鄰座開第二個 worktree 的測試寫法只靠讀程式推定，所以 build 時第一輪可能要修測試。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 交棒任務在 profile 下自己走完 land，接受這份 8 個任務的計畫並開始 build 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "接受計畫並交棒：build 先做 A（land）和 C（文字），再做 B（guard）和 D（說明頁），之後每站自動選 Recommended，刪檔與推送照舊排進收工清單。"},
        {"label": "Go to Build — 每站照問", "description": "接受計畫開始 build，但之後每一站的關卡都停下來等你回答。"},
        {"label": "Stay in Plan", "description": "留在 plan 改計畫，例如改分組、改任務順序，或改用別的方式證明合併後測試是綠的。"},
        {"label": "暫停 Plan", "description": "先停在這裡，回來時從 plan 的關卡接手。"}
      ]
    }
  ],
  "next": "回來從 plan 關卡接手：決定是否照四組 8 個任務開始 build"
}
```
