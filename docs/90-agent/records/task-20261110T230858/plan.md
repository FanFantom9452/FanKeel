.fankeel/worktrees/2624ae72/docs/90-agent/plans/2026-11-11-land-close-residue.md — 5 tasks

1. A fixture starter that says why it failed — tests/fixtures/start-fixture.js, tests/fixture-start.test.js
2. Fixture stations exit when idle; the implementer stops what it started — tests/fixtures/focus-station.js, tests/fixtures/mobile-station.js, agents/fankeel-implementer.md, tests/fixture-station-idle.test.js
3. The two browser tests take a free port — tests/station-real-305.test.js, tests/render-gate-plain.test.js
4. reap lists any process by name and matches command lines by path — lib/reap.js, tests/reap.test.js
5. land.js clean closes this task's processes and lists the rest — scripts/land.js, skills/fankeel-land/SKILL.md, tests/land-clean-procs.test.js

constraints: 9 lines, from map.md, CONTRIBUTING.md, package.json
lint: fankeel ledger — lint: clean
reviewer: 4 gaps, 3 fixed — startFixture now rejects on `close` (exit can come before stderr drains, losing EADDRINUSE); focus-station line numbers :191-192; Task 5's Read note says the setup is adapted. Kept as written: Create is not a Files kind in this plan format, so new files stay `Modify: … (new)` / `Test:`; what-runs.md has no land.js row, struck in Coverage.
intends: none

```json gate
{
  "plain": {
    "done": "我寫好 5 個任務的計畫，每個都附上程式碼和先紅後綠的測試；lint 是 clean，reviewer 找到 4 個問題，修了 3 個。",
    "result": "計畫先修測試站和兩條測試，再讓 reap 認得 node 程序，最後讓 land.js clean 關掉本任務的程序、其餘列出來。",
    "decide": "核可這份計畫並開始 build。",
    "risk": "Windows 上程序剛被關時 git worktree remove 會不會失敗沒實測；測試站被占 port 時多久報錯沒量過，測試先放寬到 20 秒。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : land 收工自動關閉 agent 殘留，照這 5 個任務開始 build？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核可 2026-11-11-land-close-residue.md 的 5 個任務並開工，全部派 sonnet implementer。"},
        {"label": "Stay in Plan", "description": "沒有待決定的事；計畫有要改的地方時留在這裡改。"},
        {"label": "暫停", "description": "先不往下；next 設為「從 Plan gate 接續，計畫在 worktree 的 docs/90-agent/plans」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "Plan 完成，等使用者核可進 Build。"
}
```
