Paths are relative to F:/ymlab/fankeel. `T/x:n` means `docs/90-agent/todo/x.md:n`. "Opened" is the date git added the file, which can differ from when the problem was first seen.

**1. Entries** (status; opened; last dated note; files; suspected cause; close or next check)
- **flaky-1:** watch `:5`; 10-16; note 10-16 `:14`; `tests/reviewcheck.test.js` `:9`. Cause unknown `:4,:12`; reds came under parallel load, and a tight timing assumption is possible `:12,:14`. Next: read the saved output at the next red `:14`; close when fixed and several clean-worktree full runs pass `:12` (all T/flaky-1).
- **flaky-3:** watch `:5`; 10-16; 10-16 `:14`; `tests/inject.test.js` `:9`. Cause unknown; the git timeout is ruled out `:4`; parallel load `:14`. Next and close as flaky-1 `:12,:14` (T/flaky-3).
- **flaky-4:** watch `:5`; 10-16; 10-16 `:14`; `tests/task-worktree.test.js` `:9`. Cause unknown; no time limit of its own `:4`; parallel load `:14`. Next and close as flaky-1 `:12,:14` (T/flaky-4).
- **flaky-5:** watch `:5`; 10-16; 10-16 `:12`; `tests/serve.test.js` `:6`. Cause: 300–500 ms HTTP timeouts under load, or a clash with the live station on :28888 `:4,:12`. Close: read the saved output, fix, then several green full runs for this file `:12` (T/flaky-5).
- **flaky-6:** watch `:5`; 10-22; 10-22 `:12` (its later changes are undated); `tests/station-serve.test.js` `:6`. Cause: the 500 ms health probe is misread as dead, or a roots.json write error is swallowed `:12`. Close: the assertion message shows the cause and it is fixed, or it stays away over several full runs `:12` (T/flaky-6).
- **test-1:** watch `:5`; 09-29; 10-21 `:40`; `tests/station-cli.test.js` `:6`, `todo-check-folder` `:14`, `await.test.js:567` `:38`; also unnamed-path serve, tune, inject and dirty tests `:22-26`. Cause: originally the 80 MB node copy `:20`, then a busy machine for station-cli `:32`; load is still a candidate for the others `:38`. Close: reproduce and fix, or clear trackedIn; a person may close it after a long quiet spell `:16`; five green `npm test` runs `:20` (T/test-1).
- **test-8:** watch `:5`; 10-16; 10-18 `:18`; `tests/docs-audit.test.js:123`, `render-cli.test.js:151`, `tracked.test.js:63` `:20`. Cause: probably commit-memory exhaustion, unproven `:14,:20`. Trigger `:8`; close when all three are explained and named in development.md, or stop recurring `:24` (T/test-8).
- **test-14:** watch `:5`; 10-21; 10-21 `:12-14`; `station-chartroom.test.js:114`, `station-cli.test.js:248` `:14`. Cause undetermined `:4,:22`; check server start versus fetch timing `:16`. Trigger `:8`; close when the root cause is recorded, fixed, and several full runs are green `:18` (T/test-14).
- **test-19:** blocked `:5`; 11-04; 11-24 `:29`; link `bench-projects.test.js` `:6`, plus many slow or red files `:19-22`. Cause: wall time follows the longest file `:14`; subprocess slowdown and some reds come from load `:20-21`. Details in section 4.
- **audit-10:** watch `:5`; 11-12; 11-12 `:12`; `tests/serve.test.js` lines 377–411 `:4`. Cause: an unlocated race in restart on fingerprint mismatch `:4`. Close: 20 green runs, or fix the race and then 20 green `:13` (T/audit-10).
- **await-15:** watch `:5`; 10-25; 10-25 `:11`; "await test file", with no path or link `:4,:11`. Cause unknown; the TAP was overwritten `:11`. Next: save `suite.tap` at the next red; close when explained and fixed, or confirmed not to recur `:11` (T/await-15).

**2. Overlaps**
- **Same file:**
  - serve: flaky-5 and audit-10 name it. Their tests differ (probe/health versus restart). test-1:22 (health timeout) and test-19:18 (a 3 s timing test) also cite serve.
  - station-cli: test-1 and test-14.
  - await: test-1:38 and await-15:11 name different tests, and await-15 gives no path.
  - inject: flaky-3 and test-1:24; test-1 names a different test. test-19:21 lists inject only as slow.
  - docs-audit: test-8:20 (a failure) and test-19:19 (slow).
- **Red in the full suite, green alone or on rerun:** flaky-1, 3, 4, 5, 6, test-1, test-14 and await-15 (each `:4`; await-15 also `:11`). test-19:20 has some too. audit-10:4 only says "occasionally red". test-8 started with two suites run concurrently `:12`.
- **Same cause:**
  - Load or timing: flaky-1, 3 and 4 `:14`, flaky-5:12, flaky-6:12, test-1:32,38, test-19:20.
  - HTTP or server timing: flaky-5:12, flaky-6:12, test-14:16.
  - Memory: test-8 only.
  - Serve restart race: audit-10 only. No entry names a temp dir as a cause.
- **Proposed merges:**
  - **A:** flaky-1, 3 and 4 into test-1. They have the same group `:6`, trigger and 10-16 note, and test-1:34 says they moved into its observation group.
  - **B (optional):** flaky-5 and 6 into that umbrella. They share its group `:7`, but keep their specific hypotheses.
  - **C:** test-14's station-cli half is covered by test-1's watch (test-14:14). Its chartroom half has no other entry, and its group differs (`:7`).
  - **Keep separate:** audit-10 (group "serve 偶發紅" `:7`, not flaky-5's), await-15, test-8 and test-19.
- **Superseded:** none of the 11 is declared superseded. test-4 was merged into test-1 (test-1:32).
- **No recurrence stated:**
  - flaky-1, 3 and 4: not reproduced in three quiet full runs on 10-16 (`:14`).
  - await-15: 127 later runs without a red after 10-25, including 6-way parallel (`:11`).
  - test-1: trackedIn has not been blamed since 09-29 (`:32`). The 10-20 station-cli assertion was dropped as a candidate (`:36`), but a different 3 s assertion went red on 10-21 and was to be removed (`:40`).

**3. Retry mechanism: retry exists; my search found no quarantine**
- `scripts/suite.js:17-21` documents it and `:690` calls it; `:447` is a second call. `:723` prints the retried or still-red files.
- `lib/suite.js:327` caps it at 10 files. `:387-399` reruns each red file alone, records green with `flaky` if all pass, and otherwise stays red. It applies only to `node --test` (`:388`) and only when failures map cleanly to files (`:330-340`). Plain `npm test` is a bare `node --test` (`package.json:11`); whether `suite.js` treats that script string as eligible follows `NODE_TEST`, which I didn't open.
- The retry comments cite test-16 (10-21), widened 11-18 (`lib/suite.js:378-380`). None of the 11 describes it. The only related mention I saw is "沒有 retried" (no retries) at T/test-19:19.
- My inference: a red that passes alone is now recorded green. Watch triggers worded "a red that disappears on rerun" (e.g. T/flaky-1:7) should therefore also check `flaky` in suite.json.

**4. test-19**
- **Measured** (T/test-19:19): "2026-11-08 E 拆檔…後整套連跑三次，9dfbb2640，開跑時機器上另有 node 行程 39、63、86 個：711、841、810 秒；三次都紅，7315/5、7315/5、7314/6". Longest files: 587, 591 and 689 s.
- **Wait condition** (`:8`): "after: 機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次".
- **Completion** (`:16`): under 4 minutes, three green runs in a row, no file over 90 s, and ab-build-verify at most 60 s in the suite.
- **Latest** (`:29`, 11-24): "node.exe 9 個，條目要降到 9 以下，機器不閒，沒有量". This conflicts with `:8`, since 9 is a single digit. The notes read "below 9" strictly (`:25` says "9 以下"), so the threshold needs clarifying.

could not check: I ran no tests and checked no cited test line numbers or names against current code. I didn't resolve await-15's test file, open `NODE_TEST`, or search outside `scripts/` and `lib/suite.js` for quarantine.