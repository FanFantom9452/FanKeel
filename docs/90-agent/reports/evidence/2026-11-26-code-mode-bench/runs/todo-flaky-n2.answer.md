All paths are under `F:/ymlab/fankeel/`. `T/` means `docs/90-agent/todo/`. "Opened" comes from the dated source note, because I saw no "opened" field. `stamp` is listed separately.

**1. Entries** (status; opened → last note; test files; stated cause; close or next check)
- **flaky-1**: watch (`T/flaky-1.md:5`); 10-16 (:12) → 10-16 (:14); `tests/reviewcheck.test.js` (:9). Cause unknown; maybe tight timing under load (:12), with the reds under parallel load (:14). Next: on a full-suite red (:7), read the saved error. Close after a fix and several clean full runs (:12).
- **flaky-3**: watch (`T/flaky-3.md:5`); 10-16 → 10-16 (:12,:14); `tests/inject.test.js` (:9). Cause unknown; load or timing (:12,:14), and git timeout is ruled out (:4). Trigger :7; close :12.
- **flaky-4**: watch (`T/flaky-4.md:5`); 10-16 → 10-16 (:12,:14); `tests/task-worktree.test.js` (:9). Cause unknown; load or timing, with no per-test timeout (:12,:14). Trigger :7; close :12.
- **flaky-5**: watch (`T/flaky-5.md:5`); 10-16 → 10-16 (:12); `tests/serve.test.js` (:6). Suspects: 300–500 ms HTTP timeouts under load, or a clash with the station on port 28888 (:12). Trigger :8; close after a fix and repeated clean full runs (:12).
- **flaky-6**: watch (`T/flaky-6.md:5`); 10-22 → 10-22 (:12); `tests/station-serve.test.js` (:6). Suspects: the 500 ms health probe errors under load and reads as dead, or a `roots.json` write error is swallowed (:12). Next: read the assertion message. Close when the cause is fixed, or repeated full runs stay clean (:12).
- **test-1**: watch (`T/test-1.md:5`); 09-29 (:12) → 10-21 (:40). Linked file is `tests/station-cli.test.js` (:6); it also names `todo-check-folder` (:14), `await` (:38), and serve, tune, inject and dirty tests (:22–26). Original suspect was an 80 MB copy (:12,:20), later replaced by machine load (:32); load is still a candidate (:38).
  - Close: :16 says fix once found, or rewrite the suspect, or a person closes it after a long quiet. :20 asks for five green `npm test` runs. Trigger :8.
- **test-8**: watch (`T/test-8.md:5`); 10-16 (:12) → 10-18 (:18). Files: `docs-audit`, `render-cli`, `tracked` (:20), plus `station-cli` (:14). Cause: commit memory exhausted (:16), unproven for those three (:20). Trigger :8; close when all three are explained and named in `development.md`, or stop recurring (:24).
- **test-14**: watch (`T/test-14.md:5`); 10-21 → 10-21 (:12–14); `tests/station-chartroom.test.js` and `station-cli` (:4,:14). No cause settled; check server start vs fetch timing, and the scan threshold (:16). Trigger :8; close with the root cause recorded and repeated green full runs (:18).
- **test-19**: blocked (`T/test-19.md:5`); 11-04 (:14; cites an 11-03 judgement, :12) → 11-24 (:29). Linked file is `tests/bench-projects.test.js` (:6); many others at :14–22, including `brief` and `serve`. Causes: wall time follows the longest file (:14), load (:20–21), and worktree path length for `brief` (:20). Check and close: see Q4.
- **audit-10**: watch (`T/audit-10.md:5`); 11-12 → 11-12 (:12); `tests/serve.test.js` lines 377–411 (:4). Unknown race (:4). Trigger :8; close on 20 green runs, with or without a found and fixed race (:13).
- **await-15**: watch (`T/await-15.md:5`); 10-25 → 10-25 (:11); it names only "the await test file" and a test title (:11), no path. Cause unknown (:11). Next: save `suite.tap` on a red. Close when fixed, or confirmed not to recur (:11).

**2. Overlaps and proposed merges**
- **Existing group `整套再紅一次`:** flaky-1, 3, 4 (:6), flaky-5 and 6 (:7), and test-1 (:7) share a trigger. All describe a full-suite red; green alone is stated for flaky-1/3/4/5/6 (:4 or :12).
- **Merge A:** flaky-1, 3 and 4 into one entry. Their source, cause, 10-16 note and close condition match (:12,:14), though the files differ. test-1 already says all three moved into its group (`T/test-1.md:34`), but none is declared superseded.
- **Merge B (group, keeping causes separate):** flaky-5 and audit-10 share `serve.test.js`. flaky-5 covers probe and health (:12), audit-10 the restart (:4). test-1 also records a serve health-timeout red (:22), and test-19 a 3 s serve timing red (:18). The entries don't say audit-10 shares a cause.
- **Related, not a merge:** flaky-5 and flaky-6 both suspect 500 ms HTTP timing under load, in different files (each :12).
- **Merge C:** test-14's `station-cli` half goes to test-1, since test-14 says test-1's watch covers it (`T/test-14.md:14`). Its chartroom half has no other entry, by that same line as of 10-21.
- **Await:** await-15 and `T/test-1.md:38` share the file but quote different test titles and symptoms, so don't merge on that alone.
- **Other shared causes:** load is also in test-19 (:20–21). Only flaky-5 suspects a port, and none of the 11 states a temp-dir cause. test-8's memory exhaustion (:16) has its own trigger (:8); keep it separate.
- **Superseded:** test-1 absorbs test-4, which isn't among the 11 (`T/test-1.md:32`; its state is done). I saw no statement superseding any of the 11 whole. Within test-1, the first `station-cli` assertion is no longer a candidate (:36), and the later 3 s threshold was to be removed (:40).
- **No recurrence:** flaky-1/3/4 did not reproduce in three quiet runs on 10-16 (:14 each). await-15 had 127 clean runs after its 10-25 red (:11); neither is a promise about later dates. test-14 says "seen only once" (:22). flaky-6 reports only green single-file reruns (:12).

**3. Retry and quarantine**
- **Retry exists:** `scripts/suite.js:17-21` describes it, and it's called at :447 and :690. `lib/suite.js:387-399` reruns each red file alone. If all pass, the run is recorded green with `retried` and `flaky` (:397); otherwise it stays red (:398-399). The limit is 10 files (:327,:340).
- **Related:** machine-stall labelling is at `scripts/suite.js:22-26`. My searches of `scripts/` and `lib/suite.js` showed no quarantine mechanism.
- **References:** among the 11, my search found one: test-19 says its three red runs had no `retried` (`T/test-19.md:19`). The decision and widening are in test-16 and suite-6, both done (`lib/suite.js:378-380`).
- **My inference:** triggers worded "a failure that disappears on rerun" may now show up as a green run with `flaky`. Whoever watches these should check that field, not only red runs.

**4. test-19 (`T/test-19.md`)**
- **Latest full-suite timing:** "整套後連跑三次…：711、841、810 秒；三次都紅", with 39, 63 and 86 other node processes at the start (:19; summary :4). Earlier runs took 359, 526 and 502 s, none fully green (:18).
- **Wait:** "機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次" (:8). The latest check on 11-24 found 9 processes and didn't measure, because the note requires "below 9" (:29). That conflicts with :8, since 9 is a single digit.
- **Close:** under 4 minutes, three green runs in a row, no file over 90 s, and `ab-build-verify` at most 60 s within the suite (:16).

could not check: I ran no tests and didn't open `.fankeel` TAP logs, the judgement page or `lib/render.js:840`; line 718 of `lib/suite.js` was cut from search output; I didn't verify test line numbers or titles (only part of the serve restart test was displayed).