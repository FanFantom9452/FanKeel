# J askpage — notes for the plan session

1. Resolved: the index now gives J `.fankeel/render.json`. Task 2 steps 6-11 register `judge-batch` and `judge-batch-412` (url `build/judge-batch/index.html`, ready `[data-block="batch"] [data-block="card"]`); a test writes that page from `batchPageOf`, the same pattern as `pane-todo` (`tests/pane-todo-press.test.js:214`). Folded into Task 2, not a Task 3: a third task writing `tests/judge-batch-page.test.js` trips lint (one test file, at most 2 tasks), and that is the only test path J owns.

2. Resolved: the index now gives J `skills/fankeel-ask/SKILL.md`. Task 2 step 9 adds the `batch: <path>` sentence to step 3; the line sits above `reply:`, so `lib/askreply.js`, the skill's Output section and the stop hook are unchanged.

3. Batch boundary: session plus task, from frontmatter. Two /fankeel-ask runs in one session on one task share one page (Risks in the plan). A per-batch id would need `judge.js open` to stamp the session entry, which `scripts/judge.js:378` deliberately leaves untouched for an active task.

4. For group B: the `judge-batch` cells load a file that only exists after `node --test tests/judge-batch-page.test.js` has run (it writes `.fankeel/build/judge-batch/index.html`, git-ignored by `.fankeel/.gitignore:3`), as the pane-todo cells need their test run first.
