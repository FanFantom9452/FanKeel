> 已指派：index 新增 E2 組（`scripts/ledger.js`、`tests/ledger-task-check.test.js`），在 E 之後做。

# E suite — notes for the plan session

Group E's row owns `lib/suitelock.js`, `scripts/suite.js`, `tests/suitelock-eperm.test.js` and `tests/suite-task-baseline.test.js`. Three parts of entry-6 need files nobody's row owns. All three go together. Suggestion: a new group (say E2 ledger) that owns `scripts/ledger.js` and `tests/ledger-task-check.test.js`, with `depends on: E`. Group E is already at 3 tasks, so it can't take them as a fourth.

## 1. Guard (2): `complete` checks run.n and the start of the range

`scripts/ledger.js:683-697` `taskCheckRefusal` finds the run by head sha and checks only `found.ok === true`. It should also check `found.n === n` and that the start of `found.range` matches the start of `range`. Shas of different lengths should match when one is a prefix of the other, both ways, case-insensitive. Sketch, in place of `if (found && found.ok === true) return null;`:

```
const from = range.split('..')[0].toLowerCase();
const ranFrom = String(found && found.range || '').split('..')[0].toLowerCase();
const sameStart = Boolean(ranFrom) && (ranFrom.startsWith(from) || from.startsWith(ranFrom));
if (found && found.ok === true && found.n === n && sameStart) return null;
```

On a mismatch it should print a line that names the problem, for example `task check: run at <sha8> is for Task <m> over <range>`, followed by the `Run:` line. The test needs a run written with `writeCheck` (`tests/ledger-task-check.test.js:78`) using `n: 2` or a different base. That test should fail when the check is removed.

## 2. Guard (4), the ledger.js half

`scripts/ledger.js:666-674` `taskTier` reads `.fankeel/suite.json` from the working tree, and it treats `found.error` (a file that doesn't parse) as no tier. So `complete` refuses nothing. That breaks the rule "壞掉時兩邊同樣拒絕". Change it to:
- When `found.error` is set, refuse: `fankeel ledger — .fankeel/suite.json does not parse; the task check cannot be judged`. suite.js exits 2 in the same case (`scripts/suite.js` `taskSetup`).
- With `--range`, read the tier from the commit at the start of the range, so a task commit that drops `task` can't skip the check. One way: `git show <from>:.fankeel/suite.json`, the same as `tierAt` in group E's Task 3. A tier at the start but none now still counts as a tier.

## 3. Group E's Task 3 turns an existing test red

`tests/ledger-task-check.test.js:214-236`, `a red check recorded by suite.js --task refuses complete; after it goes green and is rerun, complete succeeds`. At :231 it calls `writeSuite(dir, { task: [{ dir: '.', run: GREEN }] })` without committing and then runs `--task` again. Guard (5) now refuses that with exit 2, because `.fankeel/suite.json` has uncommitted changes. That is the attack entry-6 describes. Rewrite it so the check goes green through code, not through suite.json. Sketch:
- Make the task entry `node -e "process.exit(require('./src/a.js') === 2 ? 0 : 1)"`. It goes red on the range commit (`module.exports = 1`).
- Commit `src/a.js` with `module.exports = 2;` as head2.
- Run `--task <base>..<head2>`, expect 0, then run `complete` with that range.

Until someone makes this change, the full suite is red on that one test after group E lands. Group E's Task 3 says so in its Risks and in its `partial:` return.

## 4. Not checked

- I couldn't confirm whether `skills/fankeel-build/SKILL.md` needs a sentence for the new `task-check baseline: refused — …` line or for `--task` exit-2 refusals. Its tests (`tests/skill-task-check.test.js`) assert only the existing line shapes.
- `lib/agentends.js` `LOCK_MS` and `lib/registry.js` `renameRetrying` are the same kind of thing as suite-9, according to the TODO's source note. They are outside group E and not in the TODO's 要做成 line.
