# G pane — notes for the index holder

Written by the G pane plan writer, 2026-11-18, at d33c7abd4. Revised the same day after the index update: every item below is resolved.

## 1. ~~Two test files outside G's owns assert the field entry-7 removes~~

Resolved: the index's G row now owns `tests/limits-account.test.js` and
`tests/live.test.js`. Task 1 step 5 and Task 2 step 4 carry the edits (the test at
`limits-account` :65 asserts no `login`; the test at `live` :310 drops its
`sightOf().login()` lines).

## 2. ~~Names Task 2 needs from F that `## 共用介面` does not spell~~

Resolved: the index now has the rows `Act` `{ press: 'remote' }` and
`paneParts` `more.swept` `more.remoteOpening` (signature
`paneParts(input, rows, more)`). Task 2 consumes exactly those.
