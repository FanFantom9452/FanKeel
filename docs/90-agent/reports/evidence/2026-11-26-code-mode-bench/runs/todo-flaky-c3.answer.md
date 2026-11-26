Paths are relative to `F:/ymlab/fankeel`. `T/` means `docs/90-agent/todo/`. In Q1, "stamp" is the front-matter date, listed separately from the last dated note.

**Q1: status | opened → last note (stamp) | test file | stated cause | close or next check**
- **flaky-1:** watch `T/flaky-1.md:5` | 10-16 `:12` → 10-16 `:14` (11-07 `:8`) | reviewcheck `:9` | unknown; no error output, reds under parallel load `:14` | read the saved output at next red, fix, then several clean full runs `:12`.
- **flaky-3:** watch `T/flaky-3.md:5` | 10-16 `:12` → 10-16 `:14` (11-07 `:8`) | inject `:9` | unknown; a git timeout would make it pass, so that isn't it `:4`; load `:14` | same as flaky-1 `:12`.
- **flaky-4:** watch `T/flaky-4.md:5` | 10-16 `:12` → 10-16 `:14` (11-07 `:8`) | task-worktree `:9` | unknown; no time limit of its own, load `:14` | same as flaky-1 `:12`.
- **flaky-5:** watch `T/flaky-5.md:5` | 10-16 `:12` → same (11-07 `:9`) | serve `:6` | 300–500 ms HTTP timeouts too tight under load, or a clash with the station on :28888 (tentative) `:12` | read saved output, fix, several full runs with this file green `:12`.
- **flaky-6:** watch `T/flaky-6.md:5` | 10-22 `:12` → same (11-07 `:9`) | station-serve `:6` | two guesses: the 500 ms health probe judges the station dead, or a `rememberLeads` write error is swallowed `:12` | read the assertion message; fix, or several full runs without recurrence `:12`.
- **test-1:** watch `T/test-1.md:5` | 09-29 `:12` → 10-21 `:40` (11-07 `:9`) | station-cli `:6`; also todo-check-folder `:14,20`, await `:38`, and serve, tune, inject, dirty `:22-26` | first the 80 MB node copy `:20`, later slow station-cli under load `:32`; that assertion was fixed `:36`, and load is still a candidate for other reds `:38` | find the cause and fix, or rewrite the candidate; a person may close it if long unseen `:16`; five green `npm test` runs for the copy fix `:20`.
- **test-8:** watch `T/test-8.md:5` | 10-16 `:12` → 10-18 `:18` (11-07 `:9`) | docs-audit, render-cli, tracked `:14,20`; station-cli `:14` | Windows commit exhaustion; unproven for those three `:14-20`; vmmemWSL `:16` | investigate each if it reds in a single full run `:22`; name each cause in development.md, or close once confirmed gone `:24`. Trigger: `:8`.
- **test-14:** watch `T/test-14.md:5` | 10-21 `:12` → same (11-07 `:9`) | station-chartroom, station-cli `:14` | undetermined: fetch failed, and 3377 ms over threshold `:14`; check server/fetch timing `:16` | on next red read the TAP; record the root cause, fix, several green full runs `:16-18`.
- **test-19:** blocked `T/test-19.md:5` | 11-04 `:14` (judgement file dated 11-03 `:12`) → 11-24 `:29` (stamp `:9`) | bench-projects `:6`; many more `:17-21` | longest file sets wall time `:14`; load inflation `:21`; brief reds possibly from the longer worktree path `:20,23` | `:8,16`, see Q4.
- **audit-10:** watch `T/audit-10.md:5` | 11-12 `:12` → same (stamp `:9`) | serve, lines 377–411 (restart on fingerprint mismatch) `:4` | an unlocated race `:4` | 20 consecutive green runs, with or without finding the race first `:13`; trigger `:8`.
- **await-15:** watch `T/await-15.md:5` | 10-25 `:11` → same (11-07 `:8`) | "the await test file", no path or `link` `:4,11` | unknown; TAP overwritten `:11` | save `suite.tap` at next red; find and fix, or confirm it won't recur `:11`.

**Q2: overlaps and proposed merges**
- **Shared files:**
  - serve: flaky-5, audit-10, test-1 `:22`, test-19 `:18` (3 s timing test). The entries don't show these are the same test.
  - station-cli: test-1, test-14, test-8 `:14`.
  - inject: flaky-3, test-1 `:24,34`. reviewcheck and task-worktree: flaky-1, flaky-4, test-1 `:4,34`.
  - await: await-15 and test-1 `:38`, but they name different tests (the land one vs "survey, design and build").
- **Full-suite-only or rerun-green:** flaky-1, 3, 4 `:4`; flaky-5 `:12`; flaky-6 `:12`; test-1 `:4`; test-14 `:14`; await-15 `:11`; test-19 `:20` (excluding the three brief reds). audit-10 says only "intermittent" `:4`. test-8's three unproven failures come from two concurrent suites `:12-14`.
- **Shared causes:** load or timing: flaky-1/3/4 `:14`, flaky-5/6 `:12`, test-1 `:32,38`, test-19 `:20-21`. Port clash: only flaky-5. Serve restart: only audit-10. Memory: test-8. Temp dir: none of the 11 states it.
- **Merge A:** flaky-1, 3, 4 into test-1. All share group `整套再紅一次` (`:6`; test-1 `:7`), and test-1 says reviewcheck, inject and task-worktree moved into it `:34`. Keep each file's test name and close condition.
- **Optional in A:** flaky-5 and flaky-6 have the same group and trigger (`:7-8`), but their own hypotheses, so keep those as separate sub-items.
- **Merge B (weaker):** test-14 into test-1 for station-cli only. Its group differs (`全套 suite 再紅`, `T/test-14.md:7`), and chartroom has no other entry per `:14`, so it must be carried over.
- **Keep separate:** audit-10 (group `serve 偶發紅` `:7`; different suspected cause from flaky-5), await-15 (its own group `:6`), test-8 (memory, `:7`) and test-19 (speed).
- **Superseded:** none of the 11 is declared superseded. test-4, outside the set, was merged into test-1 `T/test-1.md:32`. test-14 `:14` says test-1 already covers its station-cli half.
- **Non-recurrence statements:**
  - flaky-1, 3, 4: not reproduced in three quiet runs on 10-16 `:14`.
  - test-1: trackedIn not named again since 09-29, and test-4's assertion not red since 10-05 `:32`.
  - test-1: the station-cli first-run assertion was fixed and dropped as a candidate on 10-20 `:36`. A station-cli red was still recorded later that day `:38`, and the second-run threshold failed 10-21 `:40`.
  - await-15: 127 green runs after the 10-25 red, with no end date given `:11`.

**Q3: retry exists; there is no quarantine in what I searched**
- A `node --test` run red in up to 10 files reruns each file alone. If all pass, it is recorded green with `retried` and `flaky` `scripts/suite.js:17-21`, `lib/suite.js:327,387-399`; it is called at `scripts/suite.js:690` (baseline `:447`).
- It is skipped if failures can't all be mapped to in-tree files or the counts differ `lib/suite.js:329-340`.
- After a still-red run, `--baseline` runs only `redFiles` `scripts/suite.js:443-447`. A baseline that passes only on retry keeps no failed names `lib/suite.js:662`.
- Machine-stall labelling (at least 3 ETIMEDOUT reds, mostly of that kind) is a diagnostic `scripts/suite.js:22-26,144-151`. `package.json`'s test scripts call `node --test` directly, so they don't get this retry.
- In the 11 entries, my search found one retry reference: "沒有 retried" `T/test-19.md:19`. Other `suite.js` mentions concern the one-suite lock (`T/flaky-1.md:14`), ordinary runs, concurrency or TAP.

**Q4: test-19**
- Latest full-suite times: "711、841、810 秒；三次都紅，7315/5、7315/5、7314/6", with 39, 63 and 86 other node processes at the start `T/test-19.md:19`. Earlier post-split times were 359, 526 and 502 s `:18`.
- Wait: "機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次" `:8`.
- Done when: under 4 minutes, three consecutive greens, no file over 90 s, and ab-build-verify at most 60 s within the suite `:16`.
- The wording conflicts: `:8` says single digits, but the 11-24 note counted 9 and called the machine busy ("降到 9 以下") `:29`.
- `:15` proposes adding `--concurrency`, which now exists `scripts/suite.js:34-36`.

could not check: I ran no tests and counted no node processes; I didn't verify that non-recurrence still holds, check git history for opening dates or read the saved TAP and external logs; the retry/quarantine search covered `scripts/` and `package.json`, plus targeted reads of `lib/suite.js`.