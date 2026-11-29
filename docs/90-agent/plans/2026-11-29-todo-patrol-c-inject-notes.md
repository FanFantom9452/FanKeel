# C inject — notes for the plan session

Items 1, 2, 3 and 5 were folded into the plan on the second pass, once row C's owns gained `tests/stage-registry.test.js`, `tests/profile.test.js`, `tests/stages-intends.test.js` and `skills/registry.json`. Item 9 is new and still open.

1. Done in the plan. `skills/registry.json` is regenerated with `node scripts/stage-registry.js` in Task 1 Step 9 and in Task 3 Step 9. Task 1 also lists it under Modify. To keep Task 1 at FILE_CAP 3 Modify entries, the seven `budget:` lines and the two 2400 comments in lib/stages.js moved from Task 1 Step 7 to Task 3 Step 3. No code reads `budget` after Task 1, and Task 3 Step 2 adds the test `no stage carries a hand-written budget`.
2. Done in the plan. Task 1 Step 7 replaces tests/stage-registry.test.js:37-53 with the parts check and drops `byName` from its import.
3. Done in the plan. Task 1 Step 7 changes `room under 2640` to `room under 2990` at tests/profile.test.js:555, :556 and :571, and fixes the comment at :559. At a6c1576db, a 200-character `prompt.all` still leaves survey at -25 bytes under 2990. That keeps the test at :565-576 able to fail.
4. These belong to C2 and B, not C:
   - `scripts/input-check.js:262`, `:264` (chars → bytes)
   - registry.md:274, subagents.md:960 and skills/fankeel/SKILL.md:279 (row C2)
   - `scripts/task.js:1647-1652` (row B)
5. Done in the plan. Task 3 Step 8 sets tests/stages-intends.test.js:11 to plan.3's new opening.
6. Unchanged. Task 2's parts sentence goes through `fit()` under BRIEF_MAX (lib/render.js:941). A failure in tests/render-fanout.test.js is that file's to fix, and the sentence changes only together with E's copies.
7. Unchanged. The eight-row re-judge found no row blocked whole. See the earlier notes, and the table in Task 3 Step 6.
8. Unchanged. B does not run survey.js, docs-audit.js or todo-check.js, so their rules are not cut.
9. **Settled at plan: `tests/input-check.test.js` is now in row C's owns, and Task 1 Step 11 rewrites :133-136.** What follows is the original finding. Task 1 changes `BLOCK_CAP` from 2640 to 2990, so :133 (`cap 2,640 chars`) goes red. C2 then changes the `chars` labels to `bytes`, so :133 and :135 go red a second time. Suggestion: add the file to row C's owns, and to C's Task 1 as `Test:`, with patterns that accept both labels:

   ```js
     assert.match(text, /injected on every prompt \(hook block, sample entry; cap 2,990 (chars|bytes)\):/);
     for (const [stage, c] of Object.entries(sizes)) {
       const head = stage.padEnd(8) + c.toLocaleString('en-US').padStart(6);
       assert.ok(text.includes(head + ' chars') || text.includes(head + ' bytes'), 'no line for ' + stage);
     }
   ```

   C2's tests/inject-docs.test.js then pins the exact `bytes` labels. Until this is settled, Task 1 Step 11 only runs the file and reports the failure.
