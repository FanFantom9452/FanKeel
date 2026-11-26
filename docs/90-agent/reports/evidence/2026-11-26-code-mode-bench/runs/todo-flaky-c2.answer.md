Paths are relative to F:/ymlab/fankeel. `T/` means docs/90-agent/todo/. "Opened" is the earliest source date written in the entry; `stamp` is a separate field.

**1. Per entry** (status · opened · last dated note · tests · stated cause · close or next check)
- **flaky-1:** watch (T/flaky-1.md:5) · 10-16 (:12) · 10-16 (:14) · reviewcheck (:9) · unknown; reds happened under parallel load (:14), maybe load or a tight time assumption (:12) · save the output at the next red; after the fix, several clean-worktree full runs (:12)
- **flaky-3:** watch (T/flaky-3.md:5) · 10-16 (:12) · 10-16 (:14) · inject (:9) · unknown; not a git timeout (:4); parallel load (:14) · same as flaky-1 (:12,14)
- **flaky-4:** watch (T/flaky-4.md:5) · 10-16 (:12) · 10-16 (:14) · task-worktree (:9) · unknown; no per-test time limit (:4); parallel load (:14) · same as flaky-1 (:12,14)
- **flaky-5:** watch (T/flaky-5.md:5) · 10-16 (:12) · 10-16 (:12) · serve.test.js (:6) · 300–500 ms HTTP timeouts under load, or a clash with the live station on :28888 (:12) · read the saved output; fix, then several full runs with this file green (:12)
- **flaky-6:** watch (T/flaky-6.md:5) · 10-22 (:12) · 10-22 (:12) · station-serve (:6) · 500 ms health probe judged dead, or a swallowed roots.json write error (:12) · read the assertion text; fix it, or no recurrence over several full runs (:12)
- **test-1:** watch (T/test-1.md:5) · 09-29 (:12) · 10-21 (:40) · station-cli (:6), todo-check-folder (:14,20), await.test.js:567 (:38); tune, inject, dirty and serve reds (:22–26) · original: the 80 MB node copy (:12,20); 10-15: a busy machine (:32); load still a candidate (:38) · find and fix, or rewrite the candidate; a person decides if it stays gone (:16); five green `npm test` runs if changed per :20
- **test-8:** watch (T/test-8.md:5) · 10-16 (:12) · 10-18 (:18) · docs-audit:123, render-cli:151, tracked:63 (:14,20); station-cli:248 (:14) · commit-memory exhaustion (:16); unproven for those three (:20) · investigate each if red in a lone full run (:22); close when each cause is named in development.md or none recurs (:24); trigger (:8)
- **test-14:** watch (T/test-14.md:5) · 10-21 (:12) · no later dated note (:14) · station-chartroom:114, station-cli:248 (:14) · undetermined (:4); check server/fetch timing, and the threshold or measurement (:16) · record the cause, fix, several green full runs (:18); trigger (:8)
- **test-19:** blocked (T/test-19.md:5) · 11-03/04 (:12,14) · 11-24 (:29) · bench-projects (:6) and the split and slow files (:17–21) · wall clock equals the longest file (:14); load inflation and later reds (:20–21) · see Q4
- **audit-10:** watch (T/audit-10.md:5) · 11-12 (:12) · 11-12 (:12) · serve.test.js:377–411 (:4) · an unidentified race (:4) · 20 consecutive green runs, after a race fix if one is found (:13)
- **await-15:** watch (T/await-15.md:5) · 10-25 (:11) · 10-25 (:11) · "await test file", no filename; the quoted land-stage gate-tab test (:11) is at tests/await.test.js:551 · unknown, TAP overwritten (:11) · save suite.tap at the next red; fix it, or confirm it won't recur (:11)

**2. Overlaps and merge groups**
- **A, merge:** flaky-1, 3 and 4. Their source, notes and close condition match (:12,14 in each); only the test and its duration differ.
  - test-1 is their natural parent: it says all three moved into its observation group (T/test-1.md:34).
  - flaky-5 and 6 share the `group`/`timing` trigger (T/flaky-5.md:7–8, T/flaky-6.md:7–8). Their causes are more specific, so I'd keep them out of A.
- **B, serve timing (link them, merge only loosely):** flaky-5 and audit-10 share serve.test.js. flaky-5 names probe and health tests under load (:12); audit-10 names the restart race (:4).
  - flaky-6 shares the 500 ms health-probe theme but uses station-serve.test.js (:12).
  - test-1 has a serve health-timeout red (:22). test-19 has a 3 s serve timing red, 3456 ms under load, green alone (T/test-19.md:18).
- **C, station-cli:** test-1 and test-14. test-14 says test-1's watch already covers station-cli, while nothing covered chartroom (T/test-14.md:14). That leaves chartroom as its distinct part.
  - test-8 also lists station-cli:248, as a first-scan budget failure (T/test-8.md:14).
- **Other shared files:** inject appears in flaky-3 and test-1 (:24), but the named tests differ. The await file appears in test-1 and await-15, also with different tests (await.test.js:567 and :551).
- **Shared symptom (red in the full suite, green alone or on rerun):** flaky-1, 3–6, test-1, test-14, await-15 and test-19's load reds (:20). audit-10 says only "intermittent". test-8's three unexplained failures don't say they passed alone.
- **Kept apart:** test-8 (commit memory) and test-19 (speed). Neither supersedes another entry. I saw no temp-dir cause stated.
- **Superseded within test-1:** the station-cli first-run candidate was fixed and dropped on 10-20 (:36). The 3 s second-run threshold was removed on 10-21 (:40).
  - **My inference:** test-14's 3377 ms threshold red (:14) looks like that removed check, so that half is probably stale. test-14 doesn't say so.
- **No recurrence:** flaky-1, 3 and 4 say 10-16's three quiet runs didn't reproduce it (:14), which isn't "none since". await-15 reports 127 green runs after 10-25 (:11). test-1 says trackedIn hasn't been blamed again since 09-29 (:32). No entry is marked superseded by another.

**3. A retry exists; there's no quarantine in the matches I saw**
- `retryOnce` reruns each red file alone, for up to 10 red files (lib/suite.js:327, 387–399). If all pass, the run is recorded **green**, with `retried` and `flaky` (lib/suite.js:397; scripts/suite.js:18–22).
- It is wired into normal runs (scripts/suite.js:690) and baseline runs (:447). Runs using the declared `daily` tier skip it on the normal path (:687–689).
- It doesn't retry if failures can't each be matched to a file in the tree, or if more than 10 files are red (lib/suite.js:332–341).
- `npm test` calls `node --test` directly, so it gets no retry (package.json:11).
- None of the 11 names `retryOnce`. Only test-19 mentions the field: three red runs with "沒有 retried" (T/test-19.md:19).
- **My inference:** a watch that waits for a red could miss a flake that passed on retry, so check `flaky` in suite.json too.

**4. test-19 duration and wait condition**
- Latest full-run times in the entry: "711、841、810 秒；三次都紅", with 39, 63 and 86 other node processes (T/test-19.md:19; also :4,22).
- Earlier post-split runs took "359、526、502 秒", none fully green (:18).
- Target: from about 7 minutes to under 4, three consecutive greens (:16). It also requires no file over 90 s, and ab-build-verify under 60 s inside the suite (:16).
- Wait: "after: 機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次" (:8).
- **Wording conflict:** :8 asks for a single-digit count. On 11-24 there were 9, yet it was called busy because the count must "降到 9 以下" (:29; also :25). If "9 以下" includes 9, that run qualified.

could not check: I ran no tests and read no saved TAP or suite.json, so I don't know of reds after each last note; I didn't check git history for opening dates; the retry/quarantine search output was truncated in the middle, and my follow-up covered only part of it. I changed no files.