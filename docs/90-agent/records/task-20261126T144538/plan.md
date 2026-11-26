docs/90-agent/plans/2026-11-26-todo-patrol-index.md — 25 tasks in 10 groups

A why (3) — scripts/why.js, tests/why.test.js, scripts/judge.js, tests/judge-related.test.js
B ask (2) — agents/fankeel-judge.md, skills/fankeel-ask/SKILL.md, tests/judge-missed.test.js, tests/why-skills.test.js
C guard (2) — .claude-plugin/plugin.json, tests/guard-onfailure.test.js, docs/90-agent/reference/enforcement.md, .fankeel/audit.json
D render (3) — lib/probes/a11y.js, lib/probes/stress.js, scripts/render.js, .fankeel/render.json, three new tests
E station (3) — GatePage.tsx/.css, Work.css, Mobile.css, assets/station-v2/
F pane (2) — hooks/pane-status.ts, hooks/pane-svg.ts, tests/pane-picks-tab.test.js, tests/pane-todo.test.js, docs/90-agent/todo/pane-36.md
G misc (3) — scripts/sessions.js, bench/security-screen/, lib/bench.js, hooks/stop.js, docs/90-agent/reference/subagents.md
H strict (3) — hooks/mod.ts, pane-agents.ts, pane-bar.ts, pane-shell.ts, pane-survey.ts, docs/01-guide/development.md
I suite (1) — docs/90-agent/reports/evidence/2026-11-26-suite-timing/ (in-session, three full runs, last)
J todo (3) — nine docs/90-agent/todo/ entries moved out of Ready

build order: A, C, D, F, G, J at once; then B (after A), E (after D), H (after F); I last.

constraints: each group plan carries its own Global Constraints, from map.md (HEAD cf4e5fd27), package.json and the tests
lint: fankeel ledger — lint: clean (index and all 10 group plans)
intends: 60 paths, none (no neighbour overlap)
reviewer: 10 fankeel-reviewer (sonnet); J and E clean; 14 gaps in A, B, C, D, F, G, H, I fixed inline; 2 left as decisions below

found: none

Left open, for the gate:
- pane-33 (Pane TODO｜其餘畫面沒畫) cannot close this round: tests/pane-todo-press.test.js is in no group and the 44px exemption lives in D's files.
- mod-2 (mod｜strict 型別警告) cannot close this round: F's three pane files keep 64 warnings and hooks/pane-band.ts (untracked) keeps 7.
- E's splitter: the a11y probe measures the element's own box, so the handle itself becomes 44px (margin -20px, drawn line in ::before) instead of only a pseudo-element hit area.
- J sorts per docs/90-agent/reference/todo.md: ask-4, compact-9, survey-8, pane-34, pane-35 to Watch; station-ui-12/-24/-27 and verify-11 to Blocked (the survey gate said all to Blocked).

```json gate
{
  "plain": {
    "done": "我把 19 件拆成 10 組 25 個 task，派 10 個 planner 寫計畫、10 個 reviewer 檢查，並改掉 reviewer 找到的 14 處問題。",
    "result": "索引和 10 份計畫的 lint 都乾淨，60 個要改的檔沒有一個和別的 session 撞到，也沒有要刪的檔。",
    "decide": "你要決定交棒還是每站照問，以及這輪關不掉的兩條和分割把手的做法。",
    "risk": "計畫裡的程式都還沒跑過，因為 plan 只寫不跑；git 在 Windows 上搜中文 commit 和 CDP 的 prefers-contrast 名稱都要到 build 才驗得到。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 25 個 task 的計畫開始做嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 10 組 25 個 task 照 build order 做，之後每個閘門自動走建議選項；不刪任何檔；J 組照 todo.md 把 5 條放 Watch、4 條放 Blocked。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份計畫，但 build、verify、land 的閘門都停下來等你。" },
        { "label": "Stay in Plan", "description": "留在 plan，改某一組的做法或拆法。" },
        { "label": "暫停 Plan", "description": "先停，next 設成「從 2026-11-26-todo-patrol-index.md 的 build order 開工」。" }
      ]
    },
    {
      "header": "關不掉的",
      "question": "Pane TODO 其餘畫面和 strict 型別警告這輪都只做一半，剩下的怎麼辦？",
      "multiSelect": false,
      "options": [
        { "label": "留到下一輪 (Recommended)", "description": "這輪照計畫做完能做的部分，land 時兩條各記一行剩下什麼，條目不關，下一輪盤點再排。" },
        { "label": "這輪補一組", "description": "回 plan 加一組：等 F 落地後清 pane 三檔的 64 條警告，並把 pane-todo-press 測試交給 F；多一輪 planner 和 reviewer。" },
        { "label": "拆成新條目", "description": "land 時各開一條新 TODO 只寫剩下的部分，舊條目照這輪做完的關掉。" }
      ]
    },
    {
      "header": "分割把手",
      "question": "閘門頁 4px 的分割把手，要改成把手本身 44px 寬、畫面上仍只看到 4px 的線嗎？",
      "multiSelect": false,
      "options": [
        { "label": "把手本身 44px (Recommended)", "description": "a11y 探針量的是元素自己的框，只有這樣「閘門頁｜點擊區不足 44x44」才關得掉；看起來一樣是 4px。" },
        { "label": "照原答案用偽元素", "description": "只用 ::before 放大命中區；手感一樣，但探針仍報 4x935，這條關不掉。" },
        { "label": "把手寫成豁免", "description": "把手只給滑鼠用，在 render.json 記成豁免，CSS 不動。" }
      ]
    }
  ]
}
```
