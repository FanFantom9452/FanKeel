# plan — TODO 全表盤點

docs/90-agent/plans/2026-11-19-todo-patrol-index.md — 8 組，23 tasks（commit 812e4e6c5）

build order: A、B1 同時；B1 後 B2、C、E；C 後 D；B2、C、D、E 後 G；全部之後 F。

- A 等子喚醒 — `scripts/fanout.js`、`lib/handoff.js`、`scripts/await.js`、`agents/fankeel-brain.md`、`lib/children.js`（3 tasks）
- B1 共用 helper — `station-ui/src/lib/format.ts`、`live.ts`、`sessions.ts`（3）
- B2 三個頁面 — `Now.tsx`、`Mobile.tsx`、`Session.tsx`（3）
- C 死程式碼 — `route.ts`、`model.js`、`Weekly.tsx`、`List.tsx`，刪 render harness（3）
- D UI 小修 — `ui/button.tsx`、`Docs.tsx`、`Spend.tsx`、四個 CSS（3）
- E 專案頁 — `Projects.tsx`（2）
- G 手機重判 — `Mobile.css`、重 build `assets/station-v2/app.js`、`app.css`（3，其中 2 個 in-session 派 render reviewer）
- F 文件、測試、寫法 — `station.md`、兩條 @slow 測試、`.fankeel/prose.md` 與 `prose.style`（3）

constraints: 各組 Global Constraints 取自 map.js 與 CONTRIBUTING.md
lint: index 與 8 份 plan 全部 `fankeel ledger — lint: clean`
reviewer: 8 個 reviewer，A、B2、E clean；B1、C、D、F、G 共 17 項，修 15 項，駁回 2 項（`Create:` 不是 Files 的種類，新檔照 skill 寫 `Modify:`；G 的 scratch `render-m.json` 是不提交的暫存檔）
neighbours: `task.js intends` 50 paths — none

found:
- 專案頁右側 TODO 卡片仍顯示「Blocked」（`station-ui/src/components/TodoPanel.tsx:15`、`:67`），不在本輪任何一組 — station-ui-6
- B1 留下兩行 re-export（`docs/90-agent/plans/2026-11-19-todo-patrol-b1-format.md:25`），B2、E 切換後沒人刪 — station-ui-7

Delete: `station-ui/src/render-main.tsx`、`station-ui/vite.render.config.ts`（都沒追蹤，C 組 Task 1）

```json gate
{
  "plain": {
    "done": "我把 14 條拆成 8 組、23 個 task，每組各派一個 planner 寫、一個 reviewer 查，查到的 15 處都修進 plan 了。",
    "result": "9 份 plan 的 lint 全乾淨，和其他 session 沒有撞檔；另外記了兩條新 TODO：卡片的 Blocked 字樣和兩行沒人刪的 re-export。",
    "decide": "你要決定照這份 plan 開工，以及要不要交棒讓之後每站自動走 Recommended。",
    "risk": "plan 裡的程式和測試一行都還沒跑過；時長顯示會改成統一寫法（例如「1 小時 12 分」變「1 時 12 分」）。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准並交棒，之後 gate 走 Recommended；刪 station-ui/src/render-main.tsx、station-ui/vite.render.config.ts。" },
        { "label": "Go to Build — 每站照問", "description": "核准 8 組 23 task 開工，但 build、verify、land 的 gate 照樣停下來問你。" },
        { "label": "Stay in Plan", "description": "還沒定的是範圍：時長統一後「1 小時 12 分」會變「1 時 12 分」；要保留舊寫法就先改 index 的 dur 形狀。" },
        { "label": "暫停 Plan", "description": "next 設成「plan 已寫好待核准：8 組 23 task」，什麼都不動。" }
      ]
    }
  ]
}
```
