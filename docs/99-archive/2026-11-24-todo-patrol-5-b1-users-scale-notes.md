# B1 users-scale — notes for the plan session

## B1 owns needs three more test files

After Task 2, `entryProblem` refuses any design.md whose last `## Situation` has no `volume:` line. Three existing test files have fixtures without that line, and they assert that the dispatch is let through, so they go red:

- `tests/situation.test.js:144,146,149,150,151` (`entryProblem(...) === null`)
- `tests/guard-entry-lines.test.js:61,72,74,79,87` (`dispatch(...) === null`)
- `tests/guard-situation.test.js:58` (`dispatch(project(CONFIRMED), MOCKUP) === null`)

No row in the index owns these files. Please add all three to B1's `owns` cell. Each one needs only a one-line fixture edit:

- `tests/situation.test.js`: in `CONFIRMED` (lines 17-30), add `'volume: now 12 · year 40 · payload 30 KB — fixture',` before `'confirmed: 首頁依急迫程度回答三題',`.
- `tests/guard-entry-lines.test.js:44`: in `situation()`, add `'volume: now 12 · year 40 · payload 30 KB — fixture'` before `'confirmed: 對，照這樣'`.
- `tests/guard-situation.test.js:45`: in `CONFIRMED`, add `volume: now 12 · year 40 · payload 30 KB — fixture\n` before `confirmed: 有沒有事卡在我身上\n`.

Once they are in owns, add them to Task 2's Files block as `Modify:` and put these three edits into its Step 7. Until then, the plan's Risks line and Step 7 tell the implementer to stop and report the failing cases.

## The `budget:` line

The plan uses the pinned shape everywhere: one bare line, `budget: <首屏預算的一句話>`, in the last `## Situation`, and the claim form ``**Budget:** `<test file>` ``. `entryProblem` does not check `budget:`; only B2's lint reads it.

## Not changed by B1

The judgement reports that `hooks/gate.js:228` and `direction.md:66` may disagree about away mode. Task 2 Step 6 only reads the two lines and reports any disagreement. Opening the TODO is left to the plan session.
