# group A picks — notes for the plan session

1. **pane-34 moved to group B (done in the index).** A has no pane-34 step left. Its Coverage row is gone, and the lint now lists that promise as B's. pane-34 still shows up in Task 1, but only as the 30th pick id of the real survey report. That is fixture data, not work.

2. **Owns added (done in the index):** `tests/fixtures/pane-survey/`, `tests/gate-survey-links.test.js` and `tests/handoff-donow-route.test.js`.

3. **Review round 1 closed (scratch/review/a-picks.md).**
   - design.md:38 "require the id": Task 2 now makes `doNowProblem` refuse an entry that has an id unless an item on the do-now line opens with that id. A title alone is refused, and the detail says which entries were named by title only. A hand-written TODO.md has no ids, so there the title still names an entry.
   - design.md:39 "always prints": Task 3 now refuses once on every survey gate whose report carries a `- do now：` line. That covers in session and controlled, and with or without a station. With no serve.json, the desk line is the station's default url `http://127.0.0.1:28888/` (scripts/station.js:186), and the refusal names `station.js serve`. The once-per-question state is now one flag, so the "none" round trip is gone.
   - design.md:106 the `open-todo` press: Task 1 now has a test that runs `statusRows` from hooks/pane-status.ts (K's file, read only) over the fixture, and asserts every pick's row carries `open-todo` with its id.

4. **How the route change is built (Task 2).**
   - `isPatrol` stays the exact route `survey,plan,build,verify,land`. tests/handoff-patrol.test.js:23 still holds: `survey,design,build,verify,land` has no plan, so it is false.
   - New `isPatrolRoute(route)`: the first stage is survey, and the route carries plan and build.
   - At survey, `patrolEntries` now also answers on an `isPatrolRoute` route. Off the exact route, the list carries a non-enumerable `doNowOnly`.
   - New `owedProblem` skips `patrolProblem` (the line per open entry) for a `doNowOnly` list, then runs `doNowProblem`. `readGate` and `reportProblem` both use it.
   - For a `doNowOnly` list, `reportProblem` leaves a missing report to the existing report check.
   - The three callers (hooks/gate.js:685, hooks/gate-write.js:72, lib/stagegate.js:48) get the wider list without any change. Only hooks/gate.js's refusal wording changes, and that file is A's.

   Why only the do-now lint widens: every full-route feature task has the route `survey,design,plan,build,verify,land`. Widening `isPatrol` would make every such survey name every open TODO entry. The do-now lint stays quiet unless a report bullet ends in `do now` and names an open entry.

5. **Not checked: other tests on design routes.** I did not run the plan's tests. I did run a scratch probe of hooks/gate.js (scratch/a-probe.js). It showed that the Task 3 fixture, with header `→Design`, goes out today both in session and controlled, with or without `CLAUDE_CONFIG_DIR` set. So the new test's first ask fails only on the missing refusal.

6. **The parent must decide: tests/handoff-patrol-donow.test.js.** No group owns it. Once the id is required, three of its cases fail, because they name entries that have ids by title alone. Either add the file to A's owns, or let the group that owns it apply this. The fix is three lines:
   - :36 → `const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限', '- waiting on：換機器再做', '', '## Ready'].concat(LINES).join('\n');`
   - :41 → `const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目', '', '## Ready'].concat(LINES).join('\n');`
   - :71 → `write('結論先說\n- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限\n\n## Ready\n');`

   The test names at :35, :40 and :64 say "title". They could read "item" instead, but the cases pass either way. :48 and :50 still match `/above/`. :61 has no id, so its title still names it.

7. **The survey skill is at its byte cap.** skills/fankeel-survey/SKILL.md is 27042 bytes. tests/skill-size.test.js:20, D's file, caps it at 27100. Task 2's paragraph is 509 bytes against the 460 it replaces, so the file ends at 27091. Nothing else can grow that skill this round unless D raises the cap.

8. **The parent should know: the Pane draws eight picks.** hooks/pane-status.ts:589 (`SHOW`, K's file) shows the first eight picks, then 還有 N 條. This report has 30 picks, so 22 of them have no row of their own on the Pane. Task 1 proves each pick's row opens when it is drawn, eight at a time. Making all 30 reachable would need a change to K's or B's file. The spec does not ask for one.

9. **No phone url without a station.** The phone line needs serve.json's tailnet url. With no station serving, the refusal prints only the desk line, and says the phone line comes with a station on the tailnet. design.md:39 says "desktop and phone". With no station, only the desktop half can be delivered.

10. lib/stages.js is in A's owns, but this plan does not change it. The controlled survey already carries SURVEY_LINKS_RULE (lib/stages.js:896), and the hook now enforces it.
