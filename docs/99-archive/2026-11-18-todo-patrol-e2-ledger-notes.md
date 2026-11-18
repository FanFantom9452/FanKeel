# E2 ledger — notes for the plan session

## 1. A 共用介面 row the index lint asks for

Index lint gives three findings that cross between E and E2:

- `group E2: scripts/suite.js from group E is not in 共用介面`. E2 Task 1 lists `scripts/suite.js` under `Read:`. Its rewritten end-to-end test runs E's `--task` from the CLI and relies on guard (5): HEAD must be at the range's end, and `.fankeel/suite.json` and the entry dirs must have no uncommitted changes.
- `group E: scripts/ledger.js from group E2 …` and `group E: tests/ledger-task-check.test.js from group E2 …`. These come from E's own `Read:` lines. E's plan has to fix them, or the same row covers them.

Proposed row for the index's `## 共用介面`:

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `scripts/suite.js --task` 的防護 (5) | E | E2 | `node scripts/suite.js --task <base>..<sha> --plan <p> --n <n> --root <r>` exits 2 with `suite: HEAD in <tree> is <sha8>, not <sha8> — …` when HEAD is not `<sha>`. It exits 2 with `suite: uncommitted changes under what the check reads: <paths> — …` when `.fankeel/suite.json` or a task entry's dir has uncommitted changes. The plan's own ledger dir is excluded when the root is inside the tree. Otherwise it runs as before: pass 0, red 1. |

E2 uses nothing else from E. It calls no function from `scripts/suite.js`.

## 2. How the two sides of guard (4) differ

- E's `--task` refuses any range that changes the task tier (exit 2). E2's `complete` does not refuse this. It only makes sure a tier at the range's start still counts. A range that drops the tier reaches `complete` with no run recorded, so `complete` refuses it with `no run at <sha8>`. Together the two block the attack.
- A broken suite.json: E's `taskSetup` runs `suite.declared`, which gives `suite: .fankeel/suite.json does not parse` (exit 2). E2's `complete` gives `fankeel ledger — .fankeel/suite.json does not parse; the task check cannot be judged` (exit 1). Both refuse. The exit codes follow each script's own convention.

## 3. Not checked

- I didn't run the rewritten end-to-end test. It needs E's `scripts/suite.js` changes, which haven't landed. E2 Task 1's first Risk tells the implementer to check this before starting.
- I didn't check whether any test outside `tests/` runs `complete` in a repo with a broken suite.json. I searched only `tests/*{ledger,brief,task-check}*`.
