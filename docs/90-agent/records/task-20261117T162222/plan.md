docs/90-agent/plans/2026-11-18-todo-sweep-index.md — 33 tasks（12 組，已進 commit 3a5a32a7d）

1. A await（2）— lib/handoff.js, scripts/await.js
2. B hooks（3）— hooks/wake-gate.js, scripts/commit.js, lib/guard.js
3. C plugin-profile（3）— scripts/plugin-prune.js, docs/90-agent/reference/profile-keys.md, .fankeel/profile.json
4. D render（3）— lib/shots.js, scripts/render.js, scripts/task.js:2040-2070
5. E ask（2）— scripts/judge.js, lib/stages.js, skills/fankeel-ask/SKILL.md
6. F suite（3）— lib/suite.js, scripts/suite.js, scripts/docs-check.js
7. G repo-template（3）— tests/helpers/repo.js 與 12 個測試檔
8. H in-process（3）— tests/tune、why、wait、drift、cli-contract
9. J flaky（3）— tests/inject、agent-end、station-flow-expect、station-real-305
10. K station-doc（2）— docs/90-agent/reference/station.md
11. P1 pane-model（3）— hooks/pane-status.ts, hooks/pane-agents.ts, lib/agentends.js
12. P2 pane-draw（3）— hooks/pane-svg.ts, hooks/pane.ts, docs/02-architecture/users.md

constraints: 每組各自從 map.md 與 CLAUDE.md 產生
lint: 索引 clean；九組 clean，A、B、C、F 各 21 條，都是 P1/P2 的 Pane 承諾
reviewer: 12 位，A、D clean，其餘 25 處已補，2 處留成風險
build order: B 等 A，J 等 P1，P2 等 P1 與 E，其餘同時開工。

留下的風險有四件。plugin-prune.js 要靠發版流程在 `claude plugin update` 之後執行，這一步寫在記憶裡，不在 repo 裡，所以 land 時要補。profile-5 判「改 hook」的那條（land.push）只開了 TODO profile-6，所以還沒有測試。停住門檻 `STALL_MS` 定為 10 分鐘，pane-26 原本要沿用 11 分鐘的 `BUSY_MS`。B 會改 guide 頁 development.md 的一個字（seventeen 改成 eighteen），改的是 implementer，不是 writer。另外 E 開出的 ask entry 還不能被後來的正式任務接手，因為 `scripts/task.js` 屬於 D，這件事要另開 TODO。`task.js intends` 對索引和 design 都只記到 0 條路徑，所以鄰居比對沒有實際做到。

reads:
docs/90-agent/plans/2026-11-18-todo-sweep-index.md — 共用介面、各組 owns 與 build order
docs/90-agent/plans/2026-11-18-todo-sweep-p1-pane-model.md — Pane 資料面，P2 和 J 都等它
docs/90-agent/plans/2026-11-18-todo-sweep-p2-pane-draw.md — Pane 畫面與 pane.ts 接線
docs/90-agent/plans/2026-11-18-todo-sweep-a-await.md — B 等它
.fankeel/build/task-20261117T162222/design.md — Pane 的規格
.fankeel/build/task-20261117T162222/context.md — 已查證的事實

```json gate
{
  "plain": {
    "done": "我把 Pane 重新設計和 22 條小修拆成 12 組、33 個任務，12 位 planner 各寫一組，12 位 reviewer 各審一組，我再把審出的缺漏補齊。",
    "result": "索引 lint 是 clean，各組只剩別組的 Pane 承諾；B 等 A、J 等 P1、P2 等 P1 和 E，其餘九組可以同時開工。",
    "decide": "要不要照這份索引進 build，以及交棒之後是全部走 Recommended，還是每站照問。",
    "risk": "plan 裡的程式都還沒跑過；plugin-prune 要等 land 把它接進發版流程；停住門檻定 10 分鐘，不是 11 分鐘；task.js intends 沒有記到路徑，所以沒跟鄰居比對；分支是 main。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 12 組 33 個任務進 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "批准索引與 12 份組計畫，build 先開九組，B、J、P2 等它們依賴的組做完再開；之後每一站都自動選 Recommended，問題留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣批准這份 plan 開始 build，但 build、verify、land 每一站的問題都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "停住門檻要改成 11 分鐘、要縮小範圍，或某一組要重拆，就留在 plan 改組計畫。"
        },
        {
          "label": "暫停 Plan",
          "description": "索引和 12 份組計畫已經進了 commit 3a5a32a7d，下次從這個 gate 接著問。"
        }
      ]
    }
  ],
  "next": "進 build：先開九組，B 等 A，J 等 P1，P2 等 P1 和 E。"
}
```
