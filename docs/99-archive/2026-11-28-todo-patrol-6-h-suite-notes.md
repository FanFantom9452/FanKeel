# H suite — notes for the plan-stage session

Things this group needs, or that suite-11 / suite-12 promise, that lie outside H's `owns` and are not in `## 共用介面`:

1. `docs/README.md` index row for the new page `docs/90-agent/records/2026-11-28-land-test-gaps.md` (CONTRIBUTING.md: a new page gets its index row in the same change). H does not own docs/README.md; Task 3 step 3 reports the docs test line if it goes red. Whoever lands this round adds the row, or the row moves the page into the monthly `records/2026-11.md`.
2. suite-11, not-run-at-base fallback: H's Task 2 only *names* a red the base skipped (on `--baseline` and on a refused `--check`). `lib/suite.js` `againstBase` / `blocker` still count it as fresh, so `task.js land` (scripts/task.js:2161 calls `suite.blocker`) still stops on it when the node_modules link could not be made. Letting land through needs `recordBaseline` to keep `skipped` and `againstBase` to treat a fresh name in it as not fresh — lib/suite.js, no group owns it. With Task 1's link the main case (station-ui/node_modules present in the tree) is red at base and land passes, so this is the rare path.
3. suite-12 goal 1 (category C, 4 of the 5 tasks inventoried): `land.js release` runs `tests/*.test.js` in the shared main folder (land-log `tree: F:\ymlab\fankeel` in every red row). Fix belongs in `scripts/land.js` (run in a clean checkout, or only `git ls-files` tests) and `scripts/residue.js` (list untracked test files as a defect). Not owned by any group this round — needs a TODO.
4. suite-12 goal 2, verify half: verify choosing the @slow tests its change touches (e.g. station-ui → vitest) is the verify skill/agent. Not owned — needs a TODO.
5. suite-12 goal 3: verify opening a TODO naming the commit that turned main red, station showing main's red count. Not owned — needs a TODO.
6. suite-12 goal 4: audit running test-audit.js with sampled mutation. Not owned — needs a TODO; the inventory shows no land block it would have caught.
7. Gap the inventory found that goals 1-4 do not cover: category E (machine load — timing/port tests red under default concurrency, 4 of 10 red steps). flaky-8's stall line needs ETIMEDOUT and misses them. Worth its own TODO.

So suite-12's 完成條件 "1 到 4 各有測試或紀錄證明落地" and "下一個 land 不再因…沒進 git 的檔案而被擋" cannot be met by H alone; suite-12 should stay open (or be split) after this round, with items 3-7 above as its successors.
