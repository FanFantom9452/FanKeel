# J suite — notes for the plan session

1. **`.fankeel/suite.json` is not in row J's `owns`, and no row owns it.** Task 2 lists it under `Modify:`. That is required: lib/lenses.js grades a range that touches it as a `config` block unless the task names the file (tests/ban-check.test.js:130-135). Add it to J's owns cell in the index. Index lint did not flag it.

2. **suite-13 takes the ban-table owner route for all 11 calls.** None of the nine files (hooks/inject.js, lib/gatereport.js, lib/phone.js, lib/suitelock.js, lib/taskcard.js, scripts/commit.js, scripts/compact-window.js, scripts/migrate.js, scripts/tune.js) is in any group's owns. Moving calls would mean nine new owned files, and table entries do not.
   - Task 1 adds `{ path, max, why }` allow entries to scripts/ban-check.js. Past `max`, every hit in that file is reported, so a new `renameSync(` in an allowed file is still red. This meets suite-13's 完成條件 ("仍擋新增處"). A plain path allow would have let new calls through.
   - Six calls are real moves, not writes: phone.js:96, suitelock.js:121 and :129, commit.js:526, tune.js:471 and :632. They stay for good.
   - Five calls are hand-rolled temp-then-rename writes: inject.js:397, gatereport.js:453, taskcard.js:130, compact-window.js:84 (needs the `mode` argument) and migrate.js:124. They should fold into `registry.writeAtomic`. Their `why` says "replaces it the next time this file is changed".
   - Suggested follow-up: one TODO entry (about 60 lines across five files) to fold them and lower each `max`.
   - The twelfth call is lib/registry.js:348, which the table already allows.

3. **suite-12 cannot honestly be closed inside J's owns.**
   - Goals 1, 3 and verify's half of 2 are unbuilt code: scripts/land.js `release` (:350 still runs in the shared main checkout), scripts/residue.js, skills/fankeel-verify/SKILL.md and scripts/station.js. No group owns these files. They are testable, just not done, so "a written reason it cannot be tested" (§11) does not fit them.
   - Task 3 rewrites each cell to the code's current state. Goal 4 moves to 一半 (test-audit.js is in audit; mutation sampling exists only in verify). The cells name the files still to change and say `suite-12 留著開`.
   - tests/land-gaps.test.js pins those facts, so the fix that closes a gap turns the test red until its row is rewritten.
   - suite-12 therefore stays open, which design "What proves it done" row 4 allows ("or names why it stays open"). Its own `measure:` lines (沒有：/一半： == 0, verify `@slow` >= 2, `todo.js` >= 1, audit `mutation` >= 1) stay unmet.
   - Closing it needs a new group owning scripts/land.js, scripts/residue.js, skills/fankeel-verify/SKILL.md, skills/fankeel-audit/SKILL.md and scripts/station.js. My estimate is 500+ lines across three tasks, so it cannot fit in J alongside suite-13 (J is at 3 tasks).
