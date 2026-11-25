# group D ask — notes for the index

## `tests/skill-size.test.js` has no owner, and Task 2 needs one line of it

- Task 2 adds `## Several questions at once` to `skills/fankeel-ask/SKILL.md`. Measured on a scratch copy with every Task 2 edit applied (`.fankeel/build/task-20261125T124742/scratch/d-ask-SKILL.md`): 13909 bytes before, 14249 after, before the one-line description change (about +60). The cap is `'fankeel-ask': 14000` (`tests/skill-size.test.js:27`).
- Task 2 already cuts two duplicated passages (the `record writes a self-contained HTML page` sentence repeated by step 3's `html: <path>` line, and the long missing-flag sentence that `record`'s own exit message carries). It does not cut further: the file says "growing past it is a decision, made by raising it here" (`tests/skill-size.test.js:15`).
- Needed: `'fankeel-ask': 14400` with the comment tail `, then the several-questions section (11-25 todo-patrol D ask-5)`.
- Settled: the index gives `tests/skill-size.test.js` to group D (row D owns). Task 2 step 3 raises only the `fankeel-ask` line to 14400 before the skill edit, so Task 2 no longer ends `BLOCKED: skill-size cap`.
- Groups A, G, J and K also grow skills (`fankeel-survey`, `fankeel-land`, `fankeel`, `fankeel-design`, `fankeel-build`, `fankeel-verify`). Their cap lines are other lines of the same `CAPS` object; D's plan does not edit them. Whether those groups hand D their numbers through `## 共用介面` or raise their own lines at build is the index's call, not settled by this plan.
