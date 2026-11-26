docs/90-agent/plans/2026-11-26-todo-patrol-index.md — 26 tasks in 11 groups

A1. Ship 0.256.0 to the installed plugin — docs/90-agent/reports/2026-11-26-release-check.md
A2. User restarts and opens the Pane TODO picks — (user check)
B1. Shoot the Pane TODO states (pane-33) — docs/90-agent/reports/2026-11-26-patrol-shots.md
B2. Shoot large-text header and /m 305/412 — station-ui/src/components/Shell.tsx, the report
C1. Refuse an untimed whole-tree walk — lib/guard.js, tests/guard-search-time.test.js, tests/guard-search-scope.test.js
C2. Stall watchdog reaps an orphaned search — lib/stall.js, tests/stall-orphan-search.test.js
C3. Agent files carry the no-root-find sentence — agents/fankeel-reader.md, implementer, verifier
D1. Card schema table — docs/90-agent/reference/task-card.md, tests/task-card-schema.test.js, lib/taskcard.js
D2. down and land clean write the card — scripts/task.js, scripts/land.js, tests/down-card.test.js
D3. down and no-worktree close the process tree — scripts/task.js, scripts/land.js, tests/land-reap-down.test.js
E1-1. Web Push library — lib/webpush.js, tests/webpush.test.js
E1-2. notify.push key, docs, notify-gone tests — lib/profile.js, docs/01-guide/profile.md, tests/notify-gone-*.test.js
E2-1. Station push loop, /m control, bundle — scripts/station.js, Mobile.tsx, assets/station-v2/app.js
E2-2. Real locked iPhone gets the question — (user check)
F1. Compaction keeps corrections — hooks/compact.ts, tests/compact.test.js
F2. Rule-text list skips module imports — scripts/memory-check.js, tests/memory-check.test.js
F3. Slimmer memory-vs-plugin step, pairs judged — agents/fankeel-slimmer.md, .fankeel/audit.json, skills
G1. Runner arm in lib/bench.js — lib/bench.js, tests/bench-foreign-runner.test.js
G2. Runner branch in scripts/bench.js — scripts/bench.js
H1. tune done takes several ids, partial rollback — scripts/tune.js, tests/tune-done-block.test.js
H2. Ban-table row removal needs a reason — lib/lenses.js, scripts/suite.js
H3. Task tier and retro ban rows (last of all) — .fankeel/suite.json, lib/suite.js, agents/fankeel-retro.md
I1. Cache re-measure report — docs/90-agent/reports/2026-11-26-cache-rewrites.md
I2. Trovara report, foreign-1 slug — docs/90-agent/reports/2026-11-26-trovara-trial.md, todo/foreign-1.md
J1. Batch page in judgepage — lib/judgepage.js, tests/judge-batch-page.test.js
J2. judge.js record writes the batch page — scripts/judge.js, .fankeel/render.json, skills/fankeel-ask/SKILL.md

constraints: 8-10 lines per group plan, from map.md
lint: fankeel ledger — lint: clean
intends: 59 paths, neighbour overlap none
reviewer: 11 reviews, 5 gaps fixed (F audit.json, E1 Read line, design §2 found:, C RECURSE, D land-21/23 at land); 4 dismissed (Create vs Modify ×3 is the skill rule; E2 bundle as one file)

```json gate
{
  "plain": {
    "done": "我把 23 條拆成 11 組、26 個 task，每組一份 plan，11 個 reviewer 各看一組，找到的 5 個缺口已補好。",
    "result": "lint 乾淨，59 個檔案和鄰座 session 沒有重疊；先發 0.256.0，所以你這輪就能在 Pane 看到本輪的 TODO。",
    "decide": "你要決定照這 26 個 task 開工；其中 design skill 和 implementer 兩處「不必新建、用現有的」那段重複，要你點頭確認是刻意保留。",
    "risk": "濃縮時有保留你的糾正，但 instructions 是疊加還是取代還沒量；Web Push 要等你的 iPhone 實測，因為 PWA 和 Safari 共用 cookie 只能在真機確認。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點 11-26，照 26 個 task 開工嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "照 index 開工，不刪任何檔，之後每站走 Recommended。A 先發版，E2、G 等 E1，B 最後拍圖。任務卡要求/決定/Commit 展開，其餘摺起。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "同樣 26 個 task 開工，不刪任何檔；但 build 之後每一站停下來問你，不自動走 Recommended。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改分組或拿掉某組，例如這輪先不做 Web Push（E1、E2），或不給主 session 加 guard。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在這裡，plan 檔都留著。next 設成：plan 已審完 lint 乾淨，回來從 plan gate 接著問。"
        }
      ]
    }
  ],
  "next": "plan 已審完 lint 乾淨，回來從 plan gate 接著問"
}
```
