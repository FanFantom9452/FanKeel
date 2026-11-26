Paths: `X:n` means `docs/90-agent/todo/X.md:n`. All entries below are in that folder. "Opened" is the date in the source paragraph; none of the entries has a separate "opened" field. All except test-19 and audit-10 are stamped 2026-11-07, and audit-10 is stamped 11-12. The stamp is not a note date.

**1. Per entry** (status · opened / last dated note · test · stated cause · close condition or next check)
- **flaky-1:** watch (:5) · 10-16/10-16 (:12,:14) · `reviewcheck.test.js` (:9). Cause unknown; load or a tight time limit is only a possibility, and the four reds were all under parallel load (:12,:14). Next: on red, read the saved output; after a fix, several clean-worktree full runs pass (:12,:14). Trigger :7.
- **flaky-3:** watch (:5) · 10-16/10-16 (:12,:14) · `inject.test.js` (:9). Cause unknown, and not the git timeout (:4); load as for flaky-1 (:12,:14). Same close condition (:12,:14).
- **flaky-4:** watch (:5) · 10-16/10-16 (:12,:14) · `task-worktree.test.js` (:9). Same cause and close condition (:12,:14).
- **flaky-5:** watch (:5) · 10-16/10-16 (:12) · `serve.test.js` (:6). Suspects 300–500 ms HTTP timeouts under load, or a clash with the live station on :28888 (:12). Close: read the output, fix, then several full runs without this file failing (:12).
- **flaky-6:** watch (:5) · 10-22/10-22 (:12) · `station-serve.test.js` (:6). Either the 500 ms health probe is judged dead under load, or a `roots.json` write error is swallowed (:12). Close: the assertion message identifies the cause and it is fixed, or several full runs stay green (:12).
- **test-1:** watch (:5) · 09-29/10-21 (:12,:40). Link is `station-cli.test.js` (:6); also names `todo-check-folder` (:14), serve (:22), tune, inject (:24), dirty (:26), await `:567` (:38). Cause: load is still only a candidate (:38). The old trackedIn 80 MB copy (:12,:20) was replaced as candidate on 10-15 (:32). Close: reproduce and fix, or rewrite the candidate; a person may close it after a long quiet spell (:16). :20 asks for five green `npm test` runs.
- **test-8:** watch (:5) · 10-16/10-18 (:12,:18) · `docs-audit:123`, `render-cli:151`, `tracked:63` (:20); also `station-cli:248` (:14). Commit exhaustion, mostly vmmemWSL; unproven for these three (:16,:20). Next: if they fail in a solo full run (:22). Close: explain each in `development.md`, or confirm they are gone (:24). Trigger is the memory crash signatures (:8).
- **test-14:** watch (:5) · 10-21/10-21 (:12) · `station-chartroom:114`, `station-cli:248` (:14). No root cause; check server-start versus fetch timing, and the scan threshold or measurement (:4,:16). Close: root cause written, fixed, several full runs green (:18). Trigger :8.
- **test-19:** blocked (:5) · 11-04/11-24 (:14,:29) · link `bench-projects` (:6); many others (:19–21). Load inflation (:21). Close :16; next check :8.
- **audit-10:** watch (:5) · 11-12/11-12 (:12) · `serve.test.js` lines 377–411, the restart on fingerprint mismatch (:4). An unlocated race (:4). Close: 20 green runs in a row, with or without a located and fixed race (:13).
- **await-15:** watch (:5) · 10-25/10-25 (:11) · "await test file", land gate-tab test; no filename path (:11). Cause unknown; the TAP was overwritten (:11). Close: find and fix, or confirm it won't recur; save `suite.tap` on the next red (:11).

**2. Overlaps**
- **`serve.test.js`:** flaky-5:6 (probe/health) and audit-10:4 (restart) share the file but name different tests. test-1:22 records a serve "health timeout counts as busy" red. test-19:18 records a 3-second serve timing red (3456 ms, green alone).
- **`station-cli`:** test-1:32–40, test-8:14 (`:248`) and test-14:14 (`:248`). test-14:14 says test-1's Watch already covers station-cli, but nothing covers chartroom.
- **await:** test-1:38 (gate page for survey/design/build, `:567`) and await-15:11 (land gate tab). These are different test names.
- **Other files:** inject is in flaky-3 and test-1:24, but the test names differ. reviewcheck and task-worktree are in flaky-1/4 and were moved into test-1's watch (:34); test-19:21 only lists them as slow.
- **Full-suite red, green alone or on rerun:** flaky-1/3/4/5/6, test-1, test-14, await-15, and parts of test-19 (:18,:20). audit-10 only says "occasionally red" (:4).
- **Merge A (supported by the entries):** flaky-1/3/4/5/6 and test-1 share the group `整套再紅一次` (:7 in flaky-1/3/4/5/6 and test-1; flaky-1/3/4 have it at :6) and the same trigger. flaky-1/3/4 are near-identical (:12,:14). flaky-5 and flaky-6 should keep their own hypotheses.
- **Merge B (optional):** test-14's station-cli half can fold into test-1 (test-14:14). Chartroom needs to stay tracked.
- **Keep apart:** audit-10 (restart race, group `serve 偶發紅` :7), await-15 (its own group :6), test-8 (memory, :7) and test-19 (speed). The entries don't establish a shared cause for these.
- **Superseded:** none of the 11 says it supersedes another of the 11. test-1 absorbed test-4 (:32). Within test-1, the station-cli candidate was dropped on 10-20 (:36), but station-cli reds follow (:38, and a different 3 s assertion at :40, since removed).
- **No recurrence:**
  - flaky-1/3/4: not reproduced in three quiet runs on 10-16 (:14). This is not a "since" claim.
  - await-15: 127 later runs after the 10-25 red stayed green (:11).
  - test-1: trackedIn has not been blamed since 09-29 (:32).

**3. Retry and quarantine**
- A retry exists. `scripts/suite.js:17-21` reruns up to ten red files, each alone; if all pass, the run is recorded green with `retried`/`flaky`. It is called at `scripts/suite.js:447` and `:690`.
- The logic is at `lib/suite.js:378-399`. :378-380 accepts that a real intermittent failure can pass this way.
- Machine-stall labelling is at `scripts/suite.js:22-26`, and the machine-wide lock at `:47-50` and `:118-130`.
- My grep of `scripts/` found no quarantine.
- Among the 11, the only reference to the retry result is test-19:19 (`沒有 retried`, "none retried"). flaky-1/3/4:14 mention only the one-suite-per-machine behaviour. `test-16`, which added the retry, is `done` (test-16:5, :14), as are suite-6:5 and suite-7:5.
- My inference: a "red that vanishes on rerun" may now show up as a green run with `flaky`, so watch triggers that wait for a red could miss it.

**4. test-19 duration and wait condition**
- :19: `開跑時機器上另有 node 行程 39、63、86 個：711、841、810 秒；三次都紅` (all three red).
- :8: `機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次`.
- :16: `降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒`.
- Latest, :29: 11-24, `node.exe 9 個，條目要降到 9 以下，機器不閒，沒有量` (not measured). :8's "single digits" would allow 9, but :29 treated 9 as not idle, so the threshold wording needs settling.

I changed no files.

could not check: I ran no tests and did not check the `file:line` targets inside the test files or `station.js`. I also did not check whether any red has happened since the last notes (logs, TAP or git history). My retry search covered `scripts/`, plus targeted reads of `lib/suite.js`.