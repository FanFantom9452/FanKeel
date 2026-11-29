# group I holes — notes

## Paths outside the row's `owns`

The index says a planner who finds a file elsewhere names the real path (index, line 48). No other row owns any of these.

- `tests/mdhtml.test.js` replaces `tests/mdhtml-alt.test.js`. render-17's acceptance is `measure: count-matches onerror tests/mdhtml.test.js >= 1`, and its 不算完成 has `skip: tests/mdhtml.test.js`. A separate file would not satisfy the measure.
- `scripts/todo.js:270` (Task 3). `done` hands `transcriptOf` into `lib/todo.js` close. Without the one-line swap to `harnessTranscriptOf`, the fix in lib/detail.js is never called on the `done` path. A change to `transcriptOf` itself would reach station, bundle and session-cost, and would turn red the many fixtures that write transcripts with no `sessionId`.
- `tests/todo-done-verify.test.js:265-272` (Task 3). Its `transcript()` fixture writes entries with no `sessionId`. The test at :462-469 runs `todo.js done` on it, so it would go red. The helper now stamps `sessionId` on every entry. The other tests in that file call `lib.close` with the plain `transcriptOf`, and they are unaffected.

## todo-12: what lib/todo.js still does

The entry's 要做的 also names `lib/todo.js` `transcriptFor`. It is unchanged here: it only calls the function it is handed, and the stricter function is what scripts/todo.js now hands it. The refusal text stays `user: no transcript for session <id> under <projects>`. It does not say *why* the file was rejected; a reason line would need a change to lib/todo.js.

## Known limits of the caller check (Task 3)

- It trusts `CLAUDE_CODE_SESSION_ID`. A forger can clear that in its own shell, or build the file name at run time (`'fa' + 'ke.jsonl'`), and so pass the caller check. The `sessionId` check still applies, but a forger who also writes `sessionId: "fake"` into the file passes both. Closing that gap needs Claude Code to say which files it wrote. Nothing in the repository records that today.
- A Bash or PowerShell command that only reads `<id>.jsonl`, for example `cat`, counts as a write. That refuses a real close; it never wrongly closes one.

## Lint

The group plan's lint lists 46 `promise with no task` lines. Every one belongs to §1–§9, §11, §12 or the What proves it done table, which are other groups' sections. The index lint's `group D: lib/detail.js from group I is not in 共用介面` is D's: D reads `transcriptOf`, which this group leaves unchanged.
