Paths are under `docs/90-agent/todo/` unless they start with `scripts/`, `lib/` or `tests/`. "Opened" is the commit that first added the file. `stamp` is listed separately because it isn't a dated note.

**Q1: id | status | opened | last dated note | files | stated cause | closes when / next check**
- **flaky-1** | watch `flaky-1.md:5` | 10-16 | 10-16 `:14`, stamp 11-07 `:8` | reviewcheck `:9` | unknown; reds came under parallel load `:4,:14` | trigger `:7`; read the saved error, fix, several clean-worktree full runs green `:12`
- **flaky-3** | watch `flaky-3.md:5` | 10-16 | 10-16 `:14`, stamp `:8` | inject `:9` | unknown; not the git timeout `:4`; parallel load `:14` | same `:7,:12`
- **flaky-4** | watch `flaky-4.md:5` | 10-16 | 10-16 `:14`, stamp `:8` | task-worktree `:9` | unknown; no time limit of its own; parallel load `:4,:14` | same `:7,:12`
- **flaky-5** | watch `flaky-5.md:5` | 10-16 | 10-16 source `:12`, stamp `:9` | serve `:6` | likely tight 300–500 ms HTTP timeouts under load, or a clash with the live station on :28888 `:12` | trigger `:8`; save output, fix, several full runs green `:12`
- **flaky-6** | watch `flaky-6.md:5` | 10-22 | 10-22 `:12`, stamp `:9` | station-serve `:6` | guesses: 500 ms health probe judged dead, or a swallowed roots.json write error `:12` | read the assertion message; fix it, or several full runs without a red `:12`
- **test-1** | watch `test-1.md:5` | 09-29 | 10-21 `:40`, stamp `:9` | station-cli `:6`; todo-check-folder `:14`; await `:38` | original: trackedIn copying an 80 MB node binary `:12,:20`; changed 10-15 to station-cli slow on a busy machine `:32`; load still a candidate for the others `:38` | `:16` find and fix, or rewrite the cause, or a person closes it; `:20` says 5 green `npm test` runs
- **test-8** | watch `test-8.md:5` | 10-16 | 10-18 `:18`, stamp `:9` | docs-audit, render-cli, tracked `:20`; station-cli `:14` | Windows commit memory exhausted `:16`; unproven for the 3 unexplained failures `:20` | trigger `:8`; explain all 3 and name them in development.md, or confirm they're gone `:22-24`
- **test-14** | watch `test-14.md:5` | 10-21 | 10-21 `:12-14`, stamp `:9` | station-chartroom `:6`; station-cli `:14` | undetermined; check server start vs fetch timing; for station-cli, loosen the threshold or change the measurement `:16,:22` | trigger `:8`; cause written in, fixed, several full runs green `:18`
- **test-19** | blocked `test-19.md:5` | 11-04 | 11-24 `:29`, stamp `:9` | bench-projects `:6`; many more `:14-21` | longest file sets wall time `:14`; over-90 s files left unsplit blamed on load `:21`; `brief` reds tied to worktree path length `:20` | next check `:8,:29`; closes per `:16`
- **audit-10** | watch `audit-10.md:5` | 11-12 | 11-12 `:12`, stamp `:9` | serve (lines 377–411) `:4,:6` | an unlocated race `:4` | trigger `:8`; 20 green runs, with or without a race fix `:13`
- **await-15** | watch `await-15.md:5` | 10-25 | 10-25 `:11`, stamp `:8` | await, named only in prose `:11` (no `link:`) | unknown; the TAP was overwritten `:11` | trigger `:7`; save suite.tap; find and fix, or confirm it won't recur `:11`

**Q2: overlaps**
- **Already one group (整套再紅一次):** flaky-1/3/4 `:6`, flaky-5/6 `:7`, test-1 `:7`. They share a trigger, a full-suite red that disappears on rerun `:7/:8`.
- **Merge A:** flaky-1 + 3 + 4. Their source and close text (`:12`) match, and so does the 10-16 conclusion apart from timings (`:14`). All three can go under test-1, which says it took them in for watching (`test-1.md:35`).
- **Keep as test-1 sub-items:** flaky-5 and flaky-6 have their own suspected causes (`:12`). Both involve a ~500 ms health or HTTP timeout, but in different files.
- **Merge B:** audit-10 + flaky-5 share `tests/serve.test.js` (`:6`), but cover different tests and causes (race vs timeout or port clash). It's a same-file merge only. audit-10's group is `serve 偶發紅` (`:7`).
  - The same file also shows up in `test-1.md:22` (health-timeout "busy" test) and `test-19.md:18` (3 s timing test, 3456 ms).
- **Merge C:** test-14 + test-1 for station-cli only. `test-14.md:14` says test-1 already covers it, while nothing covers chartroom, so that half stays. test-14's group is `全套 suite 再紅` (`:7`).
- **Possible:** await-15 + test-1 share the await file (`test-1.md:38`), but the tests differ: survey/design/build gate tab at :567 vs land handoff (`await-15.md:11`).
- **Mentions only:** inject in `test-1.md:24` is a different test from flaky-3's. station-cli also appears at `test-8.md:14`.
- **Keep apart:** test-8's trigger is the memory-crash signature (`:8`). test-19 is about speed.
- **Superseded:** no entry says another of these 11 replaces it. test-4, outside this list, was merged into test-1 and hadn't recurred since 10-05 (`test-1.md:32`).
- **Retired or not recurring:**
  - trackedIn hasn't been blamed since 09-29 (`test-1.md:32`).
  - The first-scan station-cli assertion was dropped as a candidate on 10-20 (`test-1.md:36`).
  - The 3 s second-run threshold was removed on 10-21 (`:40`). My inference is that test-14's 3377 ms may be that threshold, but test-14 calls it the first scan (`test-14.md:14`).
  - await-15 stayed green for 127 later runs; it gives no end date (`:11`).
  - flaky-1/3/4 didn't reproduce in three runs on 10-16 (`:14`). That isn't a "not since" claim.

**Q3: retry and quarantine**
- **Retry exists:** after a `node --test` run with up to 10 red files, each is rerun alone. If all pass, the run is recorded green with `retried` and `flaky` (`scripts/suite.js:17-21`, `lib/suite.js:378-400`). It's called at `scripts/suite.js:447` and `:690`. The first version was committed 10-22.
- **Limit:** `package.json`'s `npm test` is plain `node --test`, so running it directly gets no retry.
- **Related:** a stall label for mostly-ETIMEDOUT reds (`scripts/suite.js:22-25,148-184`). My grep of `scripts/` and `lib/suite.js` showed no quarantine mechanism.
- **Entry references:** only `test-19.md:19` ("沒有 retried") mentions it among the 11. flaky-1/3/4 `:14` mention suite.js's one-suite-per-machine behaviour, not retry.
- **Effect on triggers (inference):** a red that passes alone now leaves a green record, so "a red that vanishes on rerun" may appear only in `flaky`/`retried`.

**Q4: test-19 duration and wait condition**
- **Latest measurement** (`test-19.md:19`): "整套後連跑三次，9dfbb2640，開跑時機器上另有 node 行程 39、63、86 個：711、841、810 秒；三次都紅". An earlier set was 359, 526 and 502 s (`:18`). The target is under 4 minutes, three green runs in a row, and no file over 90 s (`:16`).
- **Wait condition** (`:8`): "機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次".
- **Last check** (`:29`): on 11-24 it counted 9 node.exe and didn't measure, because it required "9 以下" and treated 9 as not low enough. `:8` says single digits, which would include 9, and `:25` says "9 以下". The boundary needs clarifying.

could not check: I ran no tests, so recurrence and timings come only from the entries. I didn't open the saved TAPs or logs, check most cited test line numbers against current code, or search outside these 11 entries for other references or replacements.