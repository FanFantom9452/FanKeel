docs/90-agent/plans/2026-11-13-patrol-index.md — 19 tasks，分七組（已 commit：97c9ab48f..3f1124d39）

計畫超過單檔 3 個 task 的上限，所以我寫了一份索引，再派 7 個 fankeel-planner（opus）各寫一組。之後派 7 個 fankeel-reviewer（sonnet）各審一組，又派 planner 補了審查找到的缺口。

A 開場與 ledger（`2026-11-13-patrol-a-orient.md`）
1. ledger prefix 只讀 --plan 指向的計畫 — scripts/ledger.js, tests/ledger-prefix-plan.test.js
2. orient 把每筆 TODO 依分類列出 — scripts/orient.js, skills/fankeel/SKILL.md, tests/orient-todo-groups.test.js

B station（`…-b-station.md`，等 G 完成）
1. /v2 補陳舊程式碼偵測 — scripts/station.js, tests/station-v2-stale.test.js
2. Pane 把畫面資料寫成檔 — hooks/pane.ts, lib/panestate.js, tests/pane-state.test.js
3. station 讀取並畫出 Pane 卡 — scripts/station.js, assets/station/session-page.js, tests/pane-state.test.js

C retro 重寫倍數（`…-c-retro.md`）
1. 重寫倍數與原因 — lib/rewrite.js, tests/rewrite.test.js
2. conversation.js --rewrites — scripts/conversation.js, tests/conversation-rewrite.test.js
3. retro 與 retro-all 列出重寫 — agents/fankeel-retro.md, skills/fankeel-retro-all/SKILL.md

D 渲染格與圖數（`…-d-render.md`，等 G 完成）
1. render.json 補四類格 — .fankeel/render.json, tests/render-json-cells.test.js
2. 手繪圖數改成 18 — docs/99-archive/2026-11-12-todo-batch-j-flow-docs.md

E 交棒後停點（`…-e-away.md`）
1. 交棒後 gate 直接作答，碰撞改排隊 — lib/guard.js, hooks/guard.js, hooks/gate.js, tests/away-stops.test.js
2. 注入規則與 wrap-up 走推薦，模擬 build→land — lib/stages.js, hooks/wrap-up.js, tests/away-sim.test.js, tests/wrap-up-away.test.js
3. 停點盤點頁 — docs/90-agent/reference/away-stops.md, docs/README.md

F 小補丁（`…-f-small.md`）
1. docs-health 加 flows 格，drive.md 與 registry.md 補文字 — scripts/docs-health.js, docs/90-agent/reference/drive.md, docs/90-agent/reference/registry.md
2. bench --cap 抽到 lib 再測 — lib/benchcap.js, scripts/bench.js, tests/benchcap.test.js
3. record show 任務卡測試，關掉 station-95 — tests/record-show-card.test.js

G ERD（`…-g-erd.md`）
1. 匯出 foreignKeys，畫出相鄰表 — lib/erd.js, lib/gatereport.js, tests/erd-neighbours.test.js
2. 摺疊鈕加讀屏說明 — assets/station/gate-tab.js, assets/station/i18n.js
3. 兩個不連網的 spy 測試 — tests/erd-net.test.js, tests/gatereport-net.test.js

constraints: 78 lines, from map.md（7 組各 10–12 行）
lint: fankeel ledger — lint: clean（7 份組計畫與索引都是）
reviewer: 7 位審查員回報 14 個缺口，都已修好。其中一個是交棒後 wrap-up 還叫人回答，現在併進 E 組 Task 2。另外 B 和 E 原本會在 `git add` 加上不存在的 `TODO.md`，已經拿掉。
neighbours: `task.js intends` 對 60 個路徑回 `none`。

D 組的格子要等 verify 由 render reviewer 重拍，拿到 ship 才關 audit-6。計畫裡的程式碼都還沒跑過。

reads:
docs/90-agent/plans/2026-11-13-patrol-index.md — 組別、owns、共用介面、build order
docs/90-agent/plans/2026-11-13-patrol-g-erd.md — B 與 D 要等它先完成
docs/90-agent/plans/2026-11-13-patrol-e-away.md — 範圍最大的一組，Task 2 排在 Task 1 之後
.fankeel/build/task-20261112T194201/context.md — 已核對的事實

```json gate
{
  "plain": {
    "done": "我派 7 個 planner 寫出七組計畫，共 19 個 task，再派 7 個審查員審過，補好 14 個缺口。",
    "result": "七組計畫都通過 lint 並已 commit；A、C、E、F、G 可以同時開工，B 與 D 要等 G 完成。",
    "decide": "你要決定是否照這份計畫進 build，以及交棒後的停點是不是全部照 Recommended 走。",
    "risk": "計畫裡的程式碼都還沒跑過，所以 E 組的模擬和 D 組的重拍是否會過，要到 build 與 verify 才知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份七組 19 個 task 進 build 嗎？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "build 照索引的順序開工，之後每個停點都照 Recommended 走；push、刪除和 merge 會排進收工清單，等你回來再處理。"},
        {"label": "Go to Build — 每站照問", "description": "build 照同一份計畫開工，但每一站的 gate 都會停下來等你回答。"},
        {"label": "Stay in Plan", "description": "先不 build，留在 plan 調整分組、拿掉某些 task，或改某個 task 的派遣模型。"},
        {"label": "暫停 Plan", "description": "先停在這裡；計畫已經 commit，之後可以從 Go to Build 接著做。"}
      ]
    }
  ],
  "next": "plan 完成：七組 19 個 task 已 commit，等你決定是否進 build。"
}
```
