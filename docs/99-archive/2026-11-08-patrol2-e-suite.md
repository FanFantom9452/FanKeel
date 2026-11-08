---
status: current
task: task-20261107T230812
---

# E suite — the longest files after the 11-08 split, and the timing tests that go red under load — Implementation Plan

**Goal:** bring the full suite under 4 minutes of wall clock with three consecutive greens, no test file over 90 s in-suite and ab-build-verify under 60 s in-suite, by measuring first and splitting only what the measurement names.
**Architecture:** Task 1 runs one full suite with a second `lib/filetimes.js` reporter that keeps every file's in-suite milliseconds (suite.json keeps only the ten slowest) and writes the table every later task decides from. Task 2 makes the one timing test known to go red under load (`tests/serve.test.js`'s 3-second exit check) relative to a bare node process measured beside it, the way `tests/timing.js` already does for HTTP. Tasks 3–8 split each file the table puts over 90 s (ab-build-verify over 60 s) by a fixed procedure — shared helpers to a `tests/<stem>-shared.js` module, test names and bodies moved verbatim, test count unchanged — as the 11-08 bench-projects split did with `tests/bench-judge.js`; Task 9 runs three full suites and closes or rewrites test-19.
**Tech Stack:** Node `>=22.13` (`package.json` engines), `node:test` with process-per-file isolation and the default `--test-concurrency` (availableParallelism() − 1 = 63 on this machine); Git Bash for the `.sh` harnesses; no npm dependencies.
**Spec:** ../todo/test-19.md

## Global Constraints

- There is no `CLAUDE.md` in this repository; `CONTRIBUTING.md:3` says that file is where the conventions are written down.
- `package.json` test script, exactly: `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`. test:fast adds `--test-skip-pattern=@slow`. Do not change either; no dependency may be added (package.json has none).
- `tests/subprocess-timeout.js:14`: every `execFileSync`/`spawnSync`/`execSync` with no `timeout` gets `Number(process.env.FANKEEL_TEST_SUBPROCESS_TIMEOUT) || 120000` ms.
- `tests/timing.js:10-11`: the existing load-relative ceiling is `SOLO_CEILING_MS = 200`, `FACTOR = 25`, `ceilingFor = max(200, 25 × control)`. A timing bound made load-relative follows that pattern: a control measured in the same run, not a wider constant.
- `lib/filetimes.js`: a file's time is the sum of its `nesting === 0` test durations; `lib/suite.js:230` `SLOWEST_KEPT = 10` is how many reach suite.json `slowest`. `lib/suite.js:234-237` `reporterFlags` puts `--test-reporter=tap` → stdout and filetimes → a temp file right after `node --test`; a reporter given as a path must be a `file:///` URL (`lib/suite.js:228`: a Windows drive letter reads as a scheme).
- `scripts/suite.js`: a run red in exactly one file is retried alone and recorded green with `retried`; for test-19 a green carrying `retried` is **not** a green. A whole run takes longer than the 10-minute foreground Bash cap can be trusted with: start it in the background and block on `suite.js --session <id> --wait <sha>` (exit 0 green, 1 red, 3 still running — call again).
- Environment for every suite run (memory, 2026-11): `FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe"` (verified present) and `--session <id>` passed, or the run fails or silently runs nothing; `unset CLAUDE_CODE_CHILD_SESSION` before any `claude` or suite probe.
- Concurrency was measured in the last round and gave nothing (test-19 `剩下的`): no task passes `--concurrency`, sets `.fankeel/suite.json` `concurrency`, or changes `--test-concurrency`.
- CONTRIBUTING.md `Tests` row: `node --test`; every exported name needs an importer; a new file must be staged (`git add`) before `tests/source.test.js` can see it (it reads `git ls-files`, `tests/source.test.js:18`).
- `.fankeel/map.md:93`: `tests/` is "node --test, one file per module or behaviour; tmp.js is where every scratch directory comes from" — a split file keeps using `require('./tmp.js')`, never `os.tmpdir()` directly.
- Indentation is per file: `tests/bench-judge.js`, `tests/serve.test.js`, `tests/commit*.test.js`, `tests/sensitive-*.test.js`, `tests/ledger-render.test.js`, `tests/task-render-gate.test.js` use 4 spaces; `tests/ab-build-verify.test.js` uses 2. A moved block keeps its source file's indentation.
- Test names move verbatim. `scripts/slow-tag.js` tags by string literal and test:fast skips `@slow` by name; `scripts/test-audit.js` compares bodies. Its line today: `# test-audit: 0 stale, 8 duplicate` — stale must stay 0 and duplicate must not rise.
- **Never split, move or modify** a file groups A, B or C list: `tests/gate-frame-*.test.js`, `tests/handoff-decision.test.js`, `tests/board-*.test.js`, `tests/chartroom-*.test.js`, `tests/skill-size.test.js`, any path named on a `Modify:` or `Test:` line of `2026-11-08-patrol2-a-gate.md`, `-b-board.md` or `-c-skill.md`, and any test anchored on `skills/fankeel/SKILL.md` — at HEAD 4c0d09a61: `cjk-docs`, `docs-audit`, `fankeel-onboard-doc`, `gate-capitals-text`, `inflight-text`, `plugin-path`, `render`, `route`, `shelf-docs`, `skills-cli`, `skills`, `stages`, `station-view`, `surface-threshold-prose`, `task-release`, `title-docs`, `version` (`.test.js` each); Task 1 re-runs the grep after C lands.
- TODO entries: `scripts/todo.js` is their one writer for `new`/`done`; a body line added by hand keeps the entry's existing dated-line form (`2026-11-08 拆檔：…`). `node scripts/todo-check.js` must pass after any edit.
- Commit style from history: `test: split the reader bench out of bench-projects`, `docs: …`; end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The release bump (`scripts/version.js`, patch for this work) happens at land, on main, not in these tasks.

## Risks

- A, B or C has not landed when E starts, so the measurement misses their new tests — Task 1 — step 1 checks their commits and test files exist and stops if not.
- The in-suite seconds are load inflation, not file length (11-08: bench-role files 46–63 s alone, 290–325 s in-suite), so a split gains less than its share — Tasks 4–7 — each sizes its parts from the in-suite number, not the alone number, and Task 9 re-measures rather than assuming.
- A file over 90 s that none of Tasks 3–7 names (orient, drift, a file that grew) — Task 8 — splits it by the same procedure; a file A, B or C lists is not split and Task 9 writes it into test-19 by name with its seconds.
- One test alone over 90 s in-suite, which no split brings under — Task 8 — moves it to `.fankeel/suite.json`'s nightly tier the way drift's 158 s check.sh selftest already went (e3d54cfdc, guarded by `tests/nightly-tier.test.js`).
- `tests/task-render-gate.test.js` may be in group A's Files once A's plan is written — Task 7 — step 1 greps A's plan and skips the file if it is named.
- Moving a helper changes a test that relied on module-level state built once (a repo made at top level and shared) — Tasks 5–7 — the procedure keeps such state in one part, or rebuilds it per part and says so.

## Task 1: Measure the suite after A, B and C land

**Files:**
- Modify: `.fankeel/build/task-20261107T230812/e-measure.md` — created: the table Tasks 2–9 decide from (git-ignored working file)
- Modify: `docs/90-agent/todo/test-19.md` — one dated line with the measurement
- Read: `lib/filetimes.js` — the per-file reporter this run loads a second time
- Read: `scripts/suite.js` — how `--command`, `--wait` and the record work
- Read: `scripts/slow-tag.js` — `durations(tap)` for per-test milliseconds
- Read: `.fankeel/suite.json` — the nightly tier drift's 158 s test already runs in
- Read: `tests/nightly-tier.test.js` — `MOVED`, the list of tests moved out of npm test

The timing outputs this task writes — `e-filetimes-1.json`, `e-suite-1.json`, `e-run-1.tap`, `e-measure.md` — sit under `.fankeel/build/`, which `.fankeel/.gitignore:3` ignores: none is committed. The numbers reach the repository only through the test-19 line.

**Interfaces:**
- Consumes: groups A, B and C landed on main (index build order)
- Produces: `.fankeel/build/task-20261107T230812/e-measure.md` in this shape, read by Tasks 2–9:
  `wall: <s> s, <pass> pass, <fail> fail[, retried]` / a table `| file | in-suite s | alone s | tests | owner |` with every file over 60 s, owner one of `E`, `A`, `B`, `C`, `skill-anchored` / `ab-build-verify: <s> s in-suite` / one `red: <test name> — <file>:<line> — <message>` line per failing test / one `single: <s> s — <test name> — <file>` line per test whose own duration is over 90 s / `drift: tests/drift.test.js <s> s in-suite; tests/nightly/drift-check.js absent from the run | PRESENT`. Also `e-filetimes-1.json` (`{ <abs file>: ms }`), `e-suite-1.json`, `e-run-1.tap` in the same directory.

**Dispatch:** implementer, opus

This task's own test command is the full suite; that is the measurement.

1. Check A, B and C have landed; stop and report `blocked: <group> not landed` if any line is empty:

```sh
cd F:/ymlab/fankeel
git log --oneline -60 | grep -iE "gate|handoff" | head -3
git log --oneline -60 | grep -iE "board|chartroom" | head -3
git log --oneline -60 | grep -iE "skill" | head -3
ls tests/gate-frame-*.test.js tests/handoff-decision.test.js
```

2. Run the full suite once, with a second filetimes reporter that keeps every file. Start it in the background, then block on `--wait` until it exits 0 or 1:

```sh
cd F:/ymlab/fankeel
export FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe"
unset CLAUDE_CODE_CHILD_SESSION
B=F:/ymlab/fankeel/.fankeel/build/task-20261107T230812
node scripts/suite.js --session "$SID" --command "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js --test-reporter=file:///F:/ymlab/fankeel/lib/filetimes.js --test-reporter-destination=$B/e-filetimes-1.json"
# in the foreground, again until exit is 0 or 1:
node scripts/suite.js --session "$SID" --wait HEAD
```

`$SID` is the build session's id from the brief. Record how many other `node.exe` are running when it starts (`tasklist | grep -c node.exe`) — load from other sessions is not excluded and the number goes in the table's header.

3. Keep the run's files under fixed names:

```sh
B=F:/ymlab/fankeel/.fankeel/build/task-20261107T230812
cp "$B/suite.json" "$B/e-suite-1.json"
# suite.js keeps suite.tap only after a red run and suite-green.tap after a green one
if [ -f "$B/suite.tap" ]; then cp "$B/suite.tap" "$B/e-run-1.tap"; else cp "$B/suite-green.tap" "$B/e-run-1.tap"; fi
```

4. Print the rows over 60 s, the wall clock and ab-build-verify:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs'),path=require('path');const B=process.argv[1];
const per=JSON.parse(fs.readFileSync(B+'/e-filetimes-1.json','utf8'));
const rows=Object.entries(per).map(([f,ms])=>[path.relative(process.cwd(),f).split(path.sep).join('/'),Math.round(ms/1000)]).sort((a,b)=>b[1]-a[1]);
const s=JSON.parse(fs.readFileSync(B+'/e-suite-1.json','utf8'));
console.log('wall: '+Math.round(s.ms/1000)+' s, '+s.pass+' pass, '+s.fail+' fail'+(s.retried?', retried':''));
for(const [f,sec] of rows.filter(r=>r[1]>60)) console.log('| '+f+' | '+sec+' |');
const ab=rows.find(r=>r[0]==='tests/ab-build-verify.test.js');console.log('ab-build-verify: '+(ab?ab[1]:'absent')+' s in-suite');
" "F:/ymlab/fankeel/.fankeel/build/task-20261107T230812"
```

5. For each row over 90 s (and ab-build-verify), time the file alone and count its tests; the alone seconds are the last `# duration_ms`, divided by 1000:

```sh
cd F:/ymlab/fankeel
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/<file>.test.js 2>&1 | grep -E "^# (tests|pass|fail|duration_ms) "
```

6. Fill the owner column. A file is not E's when it matches `tests/gate-frame-*`, `tests/handoff-decision.test.js`, `tests/board-*`, `tests/chartroom-*`, `tests/skill-size.test.js`, is named in a `Modify:`/`Test:` line of the A, B or C plan, or is anchored on the skill:

```sh
cd F:/ymlab/fankeel
grep -lE "skills/fankeel/SKILL\.md|'skills', 'fankeel', 'SKILL\.md'" tests/*.test.js
grep -hoE "^- (Modify|Test): \`[^\`]+\`" docs/90-agent/plans/2026-11-08-patrol2-a-gate.md docs/90-agent/plans/2026-11-08-patrol2-b-board.md docs/90-agent/plans/2026-11-08-patrol2-c-skill.md
```

7. List every failing test of the run (`not ok` points with their `location:`), and every timing-bound assertion as a candidate, for the record only:

```sh
cd F:/ymlab/fankeel
grep -nB2 -A12 "^\s*not ok " .fankeel/build/task-20261107T230812/e-run-1.tap | grep -E "not ok|location:|error:"
grep -nE "took < [0-9]{3,5}|< [0-9]{4}, '|Date\.now\(\) - began" tests/*.test.js
```

7a. The drift test and any single test over 90 s. test-19's `drift 那條 158 秒的測試` (bench/drift's check.sh selftest) already left npm test for the nightly tier in e3d54cfdc; confirm it is still there and absent from this run, and list every test whose own duration is over 90 s:

```sh
cd F:/ymlab/fankeel
grep -n "drift-check" .fankeel/suite.json tests/nightly-tier.test.js
node -e "const per=require(process.argv[1]);const k=Object.keys(per);console.log('drift.test.js', Math.round((per[k.find(f=>f.endsWith('drift.test.js'))]||0)/1000)+' s; nightly drift-check in run: '+k.some(f=>/nightly[\\\\/]drift-check/.test(f)))" F:/ymlab/fankeel/.fankeel/build/task-20261107T230812/e-filetimes-1.json
node -e "const {durations}=require('./scripts/slow-tag.js');for(const t of durations(require('fs').readFileSync(process.argv[1],'utf8')).filter(t=>t.ms>90000))console.log('single: '+Math.round(t.ms/1000)+' s — '+t.name)" .fankeel/build/task-20261107T230812/e-run-1.tap
```

For each `single:` line, find its file with `grep -ln "<name>" tests/*.test.js` and add it to the line.

8. Write `e-measure.md` in the Produces shape, then append one line to `docs/90-agent/todo/test-19.md` after the `2026-11-08 verify` line and before `剩下的：`, in this form (numbers from steps 2–5):

```text
2026-11-08 E 量（A、B、C land 後）：整套一次 <wall> 秒，<pass> 綠 <fail> 紅；超過 90 秒的檔 <file> <s>（單跑 <s>）、…；ab-build-verify 整套裡 <s> 秒；負載下紅的計時測試：<name or 無>。
```

9. `node scripts/todo-check.js` passes; commit `docs: test-19 measurement after the 11-08 patrol` (test-19.md only).

## Task 2: Make serve.test.js's exit-time check relative to a bare node process

**Files:**
- Modify: `tests/serve.test.js:172-195` — the 3-second exit test and a helper above it
- Test: `tests/serve.test.js`
- Read: `tests/timing.js` — the load-relative pattern this follows (`SOLO_CEILING_MS`, `FACTOR`)

**Interfaces:**
- Consumes: Task 1's `red:` lines, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `bareChildMs() → Promise<number>`, local to `tests/serve.test.js`; the test name `a process that probes a station exits on its own within 3 seconds` is unchanged

**Dispatch:** implementer, opus

The test guards that a hook's child exits on its own after `probe` (an idle keep-alive socket would hold it ~5 s, a hang until the 15 s kill). Its 3000 ms bound also counts node's start-up, which under a loaded suite took the total to 3456 ms (test-19, 2026-11-08). The bound becomes: the probing child takes under 3000 ms **more** than a child that does nothing, timed just before it.

1. Write the change. In `tests/serve.test.js`, above the comment that begins `// A hook calls fetchHealth`, add:

```js
// Milliseconds from spawn to close of a node child that does nothing: what
// starting a process costs on this machine right now. Under a loaded suite
// that alone has stretched the 3-second check below past 3000 ms (test-19,
// 2026-11-08), so the check is held to this plus 3000 instead.
function bareChildMs() {
    return new Promise((resolve) => {
        const began = Date.now();
        const child = spawn(process.execPath, ['-e', "process.stdout.write('true')"]);
        child.on('close', () => resolve(Date.now() - began));
    });
}
```

2. In the same test in `tests/serve.test.js`, replace `const began = Date.now();` (the one right after `const script = ...probe(...`) and the final assertion so the body reads:

```js
        const bare = await bareChildMs();
        const began = Date.now();
        const out = await new Promise((resolve) => {
            const child = spawn(process.execPath, ['-e', script, LIB, String(process.pid), mine.url]);
            let text = '';
            child.stdout.setEncoding('utf8');
            child.stdout.on('data', (c) => { text += c; });
            const kill = setTimeout(() => child.kill(), 15000);
            child.on('close', () => { clearTimeout(kill); resolve(text); });
        });
        const took = Date.now() - began;
        assert.equal(out, 'true', 'the child reached the station');
        assert.ok(took - bare < 3000, 'the child exited on its own: ' + took + ' ms, a bare node child ' + bare + ' ms');
```

and change the comment line `// exit time (under 3 s), not a particular cause:` to `// exit time (under 3 s beyond a bare node child's), not a particular cause:`.

3. Run it and watch it pass:

```sh
cd F:/ymlab/fankeel
node --test --require ./tests/subprocess-timeout.js tests/serve.test.js 2>&1 | grep -E "^# (pass|fail) "
```

4. Prove it still catches a child that lingers: temporarily append ` setTimeout(() => {}, 4000);` inside the `script` string after the `.then(...)` call, run step 3's command and see `# fail 1`, then restore the line and see `# fail 0` again (`git diff --stat tests/serve.test.js` shows only the intended change).

5. If Task 1's `red:` lines name another timing test, do not edit it here: put its name and file:line in the task's report for Task 9 to record.

6. Commit `test: serve's exit-time check counts only what probe adds over a bare node child`.

## Task 3: Split ab-build-verify when it runs over 60 s in-suite

**Files:**
- Modify: `tests/ab-build-verify.test.js` — loses the pin-check test and the helpers only it uses
- Test: `tests/ab-build-verify-pin.test.js`
- Read: `docs/90-agent/reports/evidence/2026-09-26-ab-profile-pin/pin.sh` — what the worktree needs (it runs `$wt/scripts/task.js`)

**Interfaces:**
- Consumes: Task 1's `ab-build-verify: <s> s in-suite`, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `tests/ab-build-verify-pin.test.js` when split (test names unchanged; the two files hold the same 2 tests the one file held)

**Dispatch:** implementer, opus

Decision rule: if Task 1's line is 60 s or under, change nothing and close the task with `ledger.js complete 3 "<s> s in-suite, under 60; no change"`. Over 60 s, do steps 1–5.

1. Count before: `node --test --require ./tests/subprocess-timeout.js tests/ab-build-verify.test.js 2>&1 | grep -E "^# (tests|pass) "` — expect `# tests 2`.

2. Write `tests/ab-build-verify-pin.test.js`, moving `PIN`, `REPO`, `run` and the `@slow` test verbatim (2-space indentation, as in the source):

```js
'use strict';
// test-19: the pin-check test of tests/ab-build-verify.test.js in a file of its
// own — its git worktree of the whole repository is most of that file's time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const AB = path.join(__dirname, '..', 'docs', '90-agent', 'reports', 'evidence', '2026-10-09-build-verify-ab', 'ab.sh');
const PIN = path.join(__dirname, '..', 'docs', '90-agent', 'reports', 'evidence', '2026-09-26-ab-profile-pin', 'pin.sh');
const REPO = path.join(__dirname, '..');

function run(args, env) {
  try {
    execFileSync('bash', args, { env: Object.assign({}, process.env, env), stdio: 'pipe' });
    return 0;
  } catch (e) {
    return e.status;
  }
}

test('pin-check passes only for the exact stage.agents value pinned in a worktree @slow', () => {
  const wt = path.join(tmp('fankeel-ab-pin-'), 'wt');
  execFileSync('git', ['worktree', 'add', '--detach', wt, 'HEAD'], { cwd: REPO, stdio: 'pipe' });
  try {
    fs.mkdirSync(path.join(wt, '.fankeel', 'sessions'), { recursive: true });
    execFileSync('bash', [PIN, wt, 'build,verify'], { stdio: 'pipe' });
    assert.equal(run([AB, 'pin-check', wt, 'build,verify']), 0);
    assert.notEqual(run([AB, 'pin-check', wt, 'build,verify,land']), 0, 'a longer value is not the pin');
    assert.notEqual(run([AB, 'pin-check', wt, 'build']), 0, 'a prefix of the pin is not the pin');
  } finally {
    execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: REPO, stdio: 'pipe' });
  }
});
```

3. In `tests/ab-build-verify.test.js`, delete from `const PIN = ` to the end of the file (the `PIN`, `REPO`, `run` definitions and the pin-check test). Keep `AB` and the DRY test unchanged.

4. Run both and watch them pass; the counts add to 2:

```sh
cd F:/ymlab/fankeel
git add tests/ab-build-verify-pin.test.js
node --test --require ./tests/subprocess-timeout.js tests/ab-build-verify.test.js tests/ab-build-verify-pin.test.js 2>&1 | grep -E "^# (tests|pass|fail|duration_ms) "
node --test --require ./tests/subprocess-timeout.js tests/source.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

5. If `tests/ab-build-verify-pin.test.js` alone takes over 20 s (`# duration_ms`), the full checkout is the cost: change its `worktree add` to `['worktree', 'add', '--detach', '--no-checkout', wt, 'HEAD']` and, right after it, `execFileSync('git', ['-C', wt, 'checkout', 'HEAD', '--', 'scripts', 'lib', 'hooks', 'package.json', '.fankeel/profile.json'], { stdio: 'pipe' });`. Run step 4 again; if `task.js` in the worktree fails on a missing module, add the directory it names to that list. Then prove the test still bites: temporarily change `'build,verify'` in the `PIN` call to `'build'`, see `# fail 1`, restore.

6. Commit `test: split ab-build-verify's pin-check into a file of its own`.

## Task 4: Shard the bench role item loops

**Files:**
- Modify: `tests/bench-judge.js` — gains `roleShard(role, part, parts)`
- Test: `tests/bench-role-mover.test.js`
- Test: `tests/bench-role-implementer.test.js`
- Test: `tests/bench-role-mutator.test.js`
- Test: `tests/bench-role-reader.test.js`
- Test: `tests/bench-role-*-[0-9]*.test.js` — the new shard files, `tests/bench-role-<role>-<k>.test.js`
- Read: `lib/bench.js` — `roleItems`, `selftestRole`, `posix`
- Read: `tests/tmp.js` — `selfOpts`

**Interfaces:**
- Consumes: Task 1's table rows for the four `tests/bench-role-<role>.test.js`, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `roleShard(role: string, part: number, parts: number) → void`, exported from `tests/bench-judge.js`, registering the item selftests whose index `i` has `i % parts === part - 1`

**Dispatch:** implementer, opus

Each role file is a loop of 12 item selftests (`bench.roleItems`, 12 per role today) plus one hand-written judge test — 13 tests, 46–63 s alone and 290–325 s in-suite on 11-08. Decision rule per role: if Task 1 puts its file at 90 s or under, leave it. Otherwise `parts = min(12, ceil(in-suite s / 60))`; the role file keeps shard 1 and the judge test, and files `-2` … `-<parts>` hold the rest.

1. Count before, per role being sharded: `node --test --require ./tests/subprocess-timeout.js tests/bench-role-<role>.test.js 2>&1 | grep -E "^# (tests|pass) "` — expect `# tests 13`.

2. Write the shard helper. In `tests/bench-judge.js`, after `function repo`, add, and add `roleShard` to `module.exports`:

```js
// test-19: one shard of a role's item selftests. Registers the item whose
// index i has i % parts === part - 1, so a role's shards 1..parts together
// run every item once — the loop each tests/bench-role-<role>.test.js held.
function roleShard(role, part, parts) {
    const test = require('node:test');
    const assert = require('node:assert/strict');
    const bench = require('../lib/bench.js');
    const tmp = require('./tmp.js');
    const dir = path.join(ROLES, role);
    bench.roleItems(dir).forEach((item, i) => {
        if (i % parts !== part - 1) return;
        test('roles/' + role + '/' + item.id + ': every control judged right, each fail control on its own class', () => {
            assert.deepEqual(bench.selftestRole(dir, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
        });
    });
}
```

3. In each sharded `tests/bench-role-<role>.test.js`, replace the `for (const item of bench.roleItems(ROLE)) { … }` loop and the comment above it with one line, and drop any require the file no longer uses:

```text
require('./bench-judge.js').roleShard('<role>', 1, <parts>);
```

4. Write each shard file `tests/bench-role-<role>-<k>.test.js`, k = 2..parts, exactly this (role and numbers filled):

```text
'use strict';
// test-19: shard <k> of <parts> of the <role> role's item selftests (tests/bench-judge.js roleShard).
require('./bench-judge.js').roleShard('<role>', <k>, <parts>);
```

5. Run and watch them pass; per role the shard files plus the role file add to `# tests 13`:

```sh
cd F:/ymlab/fankeel
git add tests/bench-judge.js tests/bench-role-*.test.js
node --test --require ./tests/subprocess-timeout.js tests/bench-role-<role>.test.js tests/bench-role-<role>-*.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
node --test --require ./tests/subprocess-timeout.js tests/bench-roles.test.js tests/bench-projects.test.js tests/source.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

6. Prove each item runs exactly once across a role's shards — 12 distinct names, none twice:

```sh
cd F:/ymlab/fankeel
node --test --require ./tests/subprocess-timeout.js tests/bench-role-<role>.test.js tests/bench-role-<role>-*.test.js 2>&1 | grep -oE "^ok [0-9]+ - roles/<role>/[^:]+" | sed 's/.* - //' | sort | uniq -c | awk '{n++; if ($1 != 1) bad++} END {print n " items, " bad+0 " not once"}'
```

Expect `12 items, 0 not once`. Then temporarily change one shard file's `<k>` to `1`, run it again and see `not once` above 0, and restore.

7. Commit `test: shard the bench role item selftests across files`.

## Task 5: Split commit and commit-worktree by topic

**Files:**
- Modify: `tests/commit-shared.js` — created when commit.test.js is split
- Modify: `tests/commit-worktree-shared.js` — created when commit-worktree.test.js is split
- Test: `tests/commit.test.js`
- Test: `tests/commit-worktree.test.js`
- Test: `tests/commit-*.test.js` — the new parts, never one of the existing `commit-format`, `commit-lock`, `commit-mode` names
- Read: `scripts/slow-tag.js` — `durations(tap)` for per-test milliseconds

**Interfaces:**
- Consumes: Task 1's rows for `tests/commit.test.js` and `tests/commit-worktree.test.js`, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `tests/commit-shared.js` / `tests/commit-worktree-shared.js` exporting only names a part imports

**Dispatch:** implementer, opus

Decision rule per file: 90 s or under in Task 1's table, or named in an A/B/C plan, leave it. Otherwise split into `parts = min(<its test count>, ceil(in-suite s / 60))` files by the procedure below. On 11-08 commit.test.js (23 tests) was 285 s and commit-worktree.test.js (13 tests) 295 s in-suite.

1. Before: `node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js 2>&1 | grep -E "^# (tests|pass) "` and `node scripts/test-audit.js | tail -1`; note both.

2. Per-test milliseconds from Task 1's TAP, for the names this file spells:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs');const {durations}=require('./scripts/slow-tag.js');
const src=fs.readFileSync(process.argv[2],'utf8');
for(const t of durations(fs.readFileSync(process.argv[1],'utf8'))) if(src.includes(\"'\"+t.name+\"'\")||src.includes('\"'+t.name+'\"')||src.includes('\`'+t.name+'\`')) console.log(Math.round(t.ms/1000)+' s  '+t.name);
" .fankeel/build/task-20261107T230812/e-run-1.tap tests/<stem>.test.js
```

3. Cut the file's top-level `test(` calls into `parts` contiguous runs, in file order, each run's seconds within 20% of `in-suite / parts`, and a cut placed where the subject changes (the function or verb the names lead with). The first run stays in `tests/<stem>.test.js`; each other run goes to `tests/<stem>-<topic>.test.js`, `<topic>` one word from that run's subject, checked against `ls tests` so no existing name is reused.

4. Every top-level function or const that tests in two or more of the resulting files use moves verbatim to `tests/<stem>-shared.js`, which ends `module.exports = { <those names> };`; a helper only one file uses stays in that file. Module-level state built once (a repo made at top level) stays with the one part that uses it, or is rebuilt per part — say which in the report.

5. Each new part opens with `'use strict';`, the line `// test-19: <subject> tests of tests/<stem>.test.js in a file of their own.`, then only the requires it uses (`require('./tmp.js')`, `require('./<stem>-shared.js')`, …). Test names and bodies move verbatim, `@slow` included.

6. After — the same counts, every part green alone, the audit unchanged:

```sh
cd F:/ymlab/fankeel
git add tests/<stem>*.test.js tests/<stem>-shared.js
node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js tests/<stem>-<topic>.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
node --test --require ./tests/subprocess-timeout.js tests/source.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

The `# tests` sum equals step 1's; test-audit says `0 stale` and no more duplicates than step 1.

7. `grep -rn "<stem>.test.js:[0-9]" docs skills lib scripts tests` — a `file:line` reference into a test that moved is listed in the report (not edited here).

8. Commit `test: split commit and commit-worktree by topic` (one commit for both files).

## Task 6: Split sensitive-path and sensitive-add by topic

**Files:**
- Modify: `tests/sensitive-path-shared.js` — created when sensitive-path.test.js is split
- Modify: `tests/sensitive-add-shared.js` — created when sensitive-add.test.js is split
- Test: `tests/sensitive-path.test.js`
- Test: `tests/sensitive-add.test.js`
- Test: `tests/sensitive-path-*.test.js` — new parts
- Test: `tests/sensitive-add-*.test.js` — new parts
- Read: `scripts/slow-tag.js` — `durations(tap)`

**Interfaces:**
- Consumes: Task 1's rows for `tests/sensitive-path.test.js` and `tests/sensitive-add.test.js`, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `tests/sensitive-path-shared.js` / `tests/sensitive-add-shared.js` exporting only names a part imports

**Dispatch:** implementer, opus

Decision rule per file: 90 s or under in Task 1's table, or named in an A/B/C plan, leave it. Otherwise `parts = min(<its test count>, ceil(in-suite s / 60))`. On 11-08 sensitive-path.test.js (12 tests) was 233 s and sensitive-add.test.js (11 tests) 201 s in-suite. The two files already carry the same helpers (`git`, `repo`, `hook`, `loose`, `verdict`, `denied`, `withSub`); each file's shared module takes its own copy — merging the two copies is not this task.

1. Before: `node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js 2>&1 | grep -E "^# (tests|pass) "` and `node scripts/test-audit.js | tail -1`; note both.

2. Per-test milliseconds from Task 1's TAP, for the names this file spells:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs');const {durations}=require('./scripts/slow-tag.js');
const src=fs.readFileSync(process.argv[2],'utf8');
for(const t of durations(fs.readFileSync(process.argv[1],'utf8'))) if(src.includes(\"'\"+t.name+\"'\")||src.includes('\"'+t.name+'\"')||src.includes('\`'+t.name+'\`')) console.log(Math.round(t.ms/1000)+' s  '+t.name);
" .fankeel/build/task-20261107T230812/e-run-1.tap tests/<stem>.test.js
```

3. Cut the file's top-level `test(` calls into `parts` contiguous runs, in file order, each run's seconds within 20% of `in-suite / parts`, a cut placed where the subject changes. The first run stays in `tests/<stem>.test.js`; each other run goes to `tests/<stem>-<topic>.test.js`, `<topic>` one word from the run's subject, checked against `ls tests` (`sensitive-lens`, `sensitive-redact`, `sensitive-timeout` exist).

4. Every top-level function or const that tests in two or more resulting files use moves verbatim to `tests/<stem>-shared.js`, ending `module.exports = { <those names> };`; a helper one file uses stays there. Module-level state built once stays with its one user or is rebuilt per part — say which.

5. Each new part opens with `'use strict';`, `// test-19: <subject> tests of tests/<stem>.test.js in a file of their own.`, then only the requires it uses. Test names and bodies move verbatim, `@slow` included.

6. After — the same counts, every part green alone, the audit unchanged:

```sh
cd F:/ymlab/fankeel
git add tests/<stem>*.test.js tests/<stem>-shared.js
node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js tests/<stem>-<topic>.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
node --test --require ./tests/subprocess-timeout.js tests/source.test.js tests/sensitive.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

7. `grep -rn "<stem>.test.js:[0-9]" docs skills lib scripts tests` — list a moved `file:line` reference in the report, do not edit it.

8. Commit `test: split sensitive-path and sensitive-add by topic`.

## Task 7: Split ledger-render and task-render-gate by topic

**Files:**
- Modify: `tests/ledger-render-shared.js` — created when ledger-render.test.js is split
- Modify: `tests/task-render-gate-shared.js` — created when task-render-gate.test.js is split
- Test: `tests/ledger-render.test.js`
- Test: `tests/task-render-gate.test.js`
- Test: `tests/ledger-render-*.test.js` — new parts
- Test: `tests/task-render-gate-*.test.js` — new parts
- Read: `scripts/slow-tag.js` — `durations(tap)`

**Interfaces:**
- Consumes: Task 1's rows for `tests/ledger-render.test.js` and `tests/task-render-gate.test.js`, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `tests/ledger-render-shared.js` / `tests/task-render-gate-shared.js` exporting only names a part imports

**Dispatch:** implementer, opus

Decision rule per file: 90 s or under in Task 1's table, or named in an A/B/C plan, leave it — check `grep -n "task-render-gate\|ledger-render" docs/90-agent/plans/2026-11-08-patrol2-a-gate.md docs/90-agent/plans/2026-11-08-patrol2-b-board.md docs/90-agent/plans/2026-11-08-patrol2-c-skill.md` first, since group A changes the gate. Otherwise `parts = min(<its test count>, ceil(in-suite s / 60))`. On 11-08 ledger-render.test.js (17 tests) was 237 s and task-render-gate.test.js (15 tests) 191 s in-suite.

1. Before: `node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js 2>&1 | grep -E "^# (tests|pass) "` and `node scripts/test-audit.js | tail -1`; note both.

2. Per-test milliseconds from Task 1's TAP, for the names this file spells:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs');const {durations}=require('./scripts/slow-tag.js');
const src=fs.readFileSync(process.argv[2],'utf8');
for(const t of durations(fs.readFileSync(process.argv[1],'utf8'))) if(src.includes(\"'\"+t.name+\"'\")||src.includes('\"'+t.name+'\"')||src.includes('\`'+t.name+'\`')) console.log(Math.round(t.ms/1000)+' s  '+t.name);
" .fankeel/build/task-20261107T230812/e-run-1.tap tests/<stem>.test.js
```

3. Cut the file's top-level `test(` calls into `parts` contiguous runs, in file order, each run's seconds within 20% of `in-suite / parts`, a cut where the subject changes (in ledger-render: `renderShips`, `complete`, `fix`, the `render.json` cases). The first run stays in `tests/<stem>.test.js`; each other run goes to `tests/<stem>-<topic>.test.js`, `<topic>` one word, checked against `ls tests`.

4. Every top-level function or const that tests in two or more resulting files use moves verbatim to `tests/<stem>-shared.js`, ending `module.exports = { <those names> };`; a helper one file uses stays there. Module-level state built once stays with its one user or is rebuilt per part — say which.

5. Each new part opens with `'use strict';`, `// test-19: <subject> tests of tests/<stem>.test.js in a file of their own.`, then only the requires it uses. Test names and bodies move verbatim, `@slow` included.

6. After — the same counts, every part green alone, the audit unchanged:

```sh
cd F:/ymlab/fankeel
git add tests/<stem>*.test.js tests/<stem>-shared.js
node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js tests/<stem>-<topic>.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
node --test --require ./tests/subprocess-timeout.js tests/source.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

7. `grep -rn "<stem>.test.js:[0-9]" docs skills lib scripts tests` — list a moved `file:line` reference in the report, do not edit it.

8. Commit `test: split ledger-render and task-render-gate by topic`.

## Task 8: Split every other E-owned file over 90 s; move a single test over 90 s to the nightly tier

**Files:**
- Modify: `tests/<stem>-shared.js` — created per file this task splits, `<stem>` from Task 1's table
- Modify: `.fankeel/suite.json` — the nightly `run` gains a moved file, only when a `single:` line is E's
- Test: `tests/<stem>.test.js` — each E-owned file Task 1 puts over 90 s that Tasks 3–7 do not name (on 11-02: orient 181 s, drift 162 s)
- Test: `tests/<stem>-*.test.js` — its new parts
- Test: `tests/nightly-tier.test.js` — `MOVED` gains one row per moved test
- Test: `tests/nightly/*.js` — the moved test's nightly file
- Read: `scripts/slow-tag.js` — `durations(tap)`
- Read: `tests/nightly/drift-check.js` — the shape a moved test's file takes

**Interfaces:**
- Consumes: Task 1's table rows with owner `E` and its `single:` lines, from `.fankeel/build/task-20261107T230812/e-measure.md` (Task 1 writes it; this task starts after Task 1 completes)
- Produces: `tests/<stem>-shared.js` per split stem; `MOVED` rows in `tests/nightly-tier.test.js`

**Dispatch:** implementer, opus

Decision rule, applied to every row of Task 1's table over 90 s:

- owner `A`, `B`, `C` or `skill-anchored` — not touched here; Task 9 writes it into test-19 by name with its seconds.
- one of the files Tasks 3–7 own (`ab-build-verify`, `bench-role-*`, `commit`, `commit-worktree`, `sensitive-path`, `sensitive-add`, `ledger-render`, `task-render-gate`) — theirs, skip.
- any other file — split by steps 1–7 below, `parts = min(<its test count>, ceil(in-suite s / 60))`.
- a `single:` line (one test over 90 s on its own, which no split can bring under) in an E-owned file — move that test to the nightly tier by steps 8–11, as e3d54cfdc moved drift's 158 s check.sh selftest. The full run then holds one test fewer and the nightly tier one more; npm test plus nightly together hold the same count. Tagging it `@slow` instead would keep it in the full run, where it would still hold a file over 90 s, so `@slow` alone does not meet the criterion.

If more than three files need splitting, split the three longest here and name the rest in the report; the build adds one task per further three, with this task's text.

1. Before: `node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js 2>&1 | grep -E "^# (tests|pass) "` and `node scripts/test-audit.js | tail -1`; note both.

2. Per-test milliseconds from Task 1's TAP, for the names this file spells:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs');const {durations}=require('./scripts/slow-tag.js');
const src=fs.readFileSync(process.argv[2],'utf8');
for(const t of durations(fs.readFileSync(process.argv[1],'utf8'))) if(src.includes(\"'\"+t.name+\"'\")||src.includes('\"'+t.name+'\"')||src.includes('\`'+t.name+'\`')) console.log(Math.round(t.ms/1000)+' s  '+t.name);
" .fankeel/build/task-20261107T230812/e-run-1.tap tests/<stem>.test.js
```

3. Cut the file's top-level `test(` calls into `parts` contiguous runs, in file order, each run's seconds within 20% of `in-suite / parts`, a cut where the subject changes. The first run stays in `tests/<stem>.test.js`; each other run goes to `tests/<stem>-<topic>.test.js`, `<topic>` one word, checked against `ls tests` so no existing name is reused.

4. Every top-level function or const that tests in two or more resulting files use moves verbatim to `tests/<stem>-shared.js`, ending `module.exports = { <those names> };`; a helper one file uses stays there. Module-level state built once stays with its one user or is rebuilt per part — say which.

5. Each new part opens with `'use strict';`, `// test-19: <subject> tests of tests/<stem>.test.js in a file of their own.`, then only the requires it uses. Test names and bodies move verbatim, `@slow` included.

6. After — the same counts, every part green alone, the audit unchanged:

```sh
cd F:/ymlab/fankeel
git add tests/<stem>*.test.js tests/<stem>-shared.js
node --test --require ./tests/subprocess-timeout.js tests/<stem>.test.js tests/<stem>-<topic>.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
node --test --require ./tests/subprocess-timeout.js tests/source.test.js 2>&1 | grep -E "^# (pass|fail) "
node scripts/test-audit.js | tail -1
```

7. `grep -rn "<stem>.test.js:[0-9]" docs skills lib scripts tests` — list a moved `file:line` reference in the report, do not edit it. Commit `test: split <stem> by topic` per file.

8. Moving a single test: write `tests/nightly/<stem>-<word>.js` — a name with no `.test.`, `-test.`, `_test.` or leading `test-`/`test.`, which `tests/nightly-tier.test.js` asserts — with the test moved verbatim (name and `@slow` unchanged) and requires one directory deeper, in this shape (from `tests/nightly/drift-check.js`):

```text
'use strict';
// test-19: <what the test runs>, about <s> s under the whole suite and one
// test that cannot be split, runs in .fankeel/suite.json's nightly tier, out of npm test
// (tests/nightly-tier.test.js). Alone: node --test tests/nightly/<stem>-<word>.js
const test = require('node:test');
const assert = require('node:assert/strict');
const tmp = require('../tmp.js');
```

and delete the test from `tests/<stem>.test.js`, with any helper only it used.

9. In `.fankeel/suite.json`, append ` tests/nightly/<stem>-<word>.js` to the end of the one `nightly` entry's `run` string, after `tests/nightly/ab-build-verify-run.js` — the tier stays one entry (`tests/nightly-tier.test.js` asserts `decl.nightly.length === 1` and `decl.daily` empty).

10. In `tests/nightly-tier.test.js`, add to `MOVED`:

```text
    ['tests/nightly/<stem>-<word>.js', 'tests/<stem>.test.js', '<the test name, verbatim>'],
```

11. Run and watch them pass, then commit `test: <name> moves to the nightly tier`:

```sh
cd F:/ymlab/fankeel
git add tests/nightly/<stem>-<word>.js
node --test --require ./tests/subprocess-timeout.js tests/nightly-tier.test.js tests/nightly/<stem>-<word>.js tests/<stem>.test.js 2>&1 | grep -E "^# (tests|pass|fail) "
```

`# tests` equals step 1's count for `tests/<stem>.test.js` plus the 2 tests of `tests/nightly-tier.test.js`.

## Task 9: Three consecutive full runs, then close or rewrite test-19

**Files:**
- Modify: `docs/90-agent/todo/test-19.md` — the result line, and `剩下的` rewritten or the entry closed
- Read: `scripts/todo.js` — `done <id> --sha <sha>`

The timing outputs this task writes — `e-suite-2.json` … `-4.json`, `e-filetimes-2.json` … `-4.json` — sit under the git-ignored `.fankeel/build/`; none is committed.

**Interfaces:**
- Consumes: what Tasks 2–8 produce — `bareChildMs() → Promise<number>`, `tests/ab-build-verify-pin.test.js`, `roleShard(role: string, part: number, parts: number) → void`, `tests/commit-shared.js`, `tests/sensitive-path-shared.js`, `tests/ledger-render-shared.js`, `tests/<stem>-shared.js` per split stem, `MOVED` rows in `tests/nightly-tier.test.js` — all committed; Task 1's numbers in `.fankeel/build/task-20261107T230812/e-measure.md`; Task 2's report of any other red timing test
- Produces: `e-suite-2.json` … `e-suite-4.json` and `e-filetimes-2.json` … `-4.json` beside Task 1's

**Dispatch:** implementer, opus

This task's own test command is the full suite, three times.

1. Run the full suite three times in a row, each exactly as Task 1 step 2 with `-<k>` for k = 2, 3, 4 in the filetimes destination, copying `suite.json` to `e-suite-<k>.json` after each:

```sh
cd F:/ymlab/fankeel
export FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe"
unset CLAUDE_CODE_CHILD_SESSION
B=F:/ymlab/fankeel/.fankeel/build/task-20261107T230812
node scripts/suite.js --session "$SID" --command "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js --test-reporter=file:///F:/ymlab/fankeel/lib/filetimes.js --test-reporter-destination=$B/e-filetimes-$K.json"
node scripts/suite.js --session "$SID" --wait HEAD
cp "$B/suite.json" "$B/e-suite-$K.json"
```

2. Judge each run against the four completion conditions:

```sh
cd F:/ymlab/fankeel
node -e "
const fs=require('fs'),path=require('path');const B=process.argv[1];
for(const k of [2,3,4]){
 const s=JSON.parse(fs.readFileSync(B+'/e-suite-'+k+'.json','utf8'));
 const per=Object.entries(JSON.parse(fs.readFileSync(B+'/e-filetimes-'+k+'.json','utf8'))).map(([f,ms])=>[path.relative(process.cwd(),f).split(path.sep).join('/'),Math.round(ms/1000)]).sort((a,b)=>b[1]-a[1]);
 const ab=per.find(r=>r[0]==='tests/ab-build-verify.test.js');
 const green=s.ok===true&&!s.retried;
 console.log('run '+k+': wall '+Math.round(s.ms/1000)+' s'+(green?' green':' NOT green'+(s.retried?' (retried)':''))+'; longest '+per[0][0]+' '+per[0][1]+' s; over 90: '+per.filter(r=>r[1]>90).map(r=>r[0]+' '+r[1]).join(', ')+'; ab-build-verify '+(ab?ab[1]:'absent')+' s');
}" "F:/ymlab/fankeel/.fankeel/build/task-20261107T230812"
```

Done means all three runs: green and not retried, wall under 240 s, no file over 90 s, ab-build-verify under 60 s (or, after Task 3's split, `ab-build-verify` and `ab-build-verify-pin` each under 60 s).

3. Append one dated line to `docs/90-agent/todo/test-19.md`, after Task 1's line:

```text
2026-11-08 E 拆檔後整套連跑三次：<w2>、<w3>、<w4> 秒；<綠/紅與原因>；最長檔 <file> <s> 秒；超過 90 秒：<files or 無>；ab-build-verify <s> 秒。
```

4. Every file over 90 s in any of the three runs that A, B or C lists (owner from Task 1's table, or the same grep as Task 1 step 6) goes into the result line by name with its seconds and owner — `<file> <s> 秒（<A|B|C> 的檔，E 不拆）` — since E never splits those.

5. If every condition held in all three runs, close the entry: `node scripts/todo.js done test-19 --sha <HEAD sha>`. Otherwise rewrite the `剩下的：` paragraph to what is still short — the wall clock, which file is now longest and whose (E, or a file A/B/C owns, by name and seconds), which test went red under load — keeping the sentence `並行數上輪量過沒有收穫，不再做。`.

6. `node scripts/todo-check.js` passes; commit `docs: test-19 after the E suite splits`.

## Coverage

| promise | task |
|---|---|
| 剩下的：牆鐘還在 6 到 9 分鐘，沒達到 4 分鐘以下 | Task 1 (measured), Tasks 4–8 (splits), Task 9 (three runs judged against 240 s) |
| 連續三次全綠還沒有 | Task 2 (the serve timing red), Task 9 |
| ab-build-verify 在整套裡的秒數沒量 | Task 1 (measured), Task 3 (split when over 60 s) |
| 下一步要找拆檔後新的最長檔 | Task 1, then Tasks 4–8 by its table |
| 以及負載下的計時測試 | Task 1 (red lines), Task 2 |
| 要做 (2)：drift 那條 158 秒的測試考慮改成只在 land 跑 | Task 1 step 7a (confirms e3d54cfdc already moved it to the nightly tier, out of npm test), Task 8 steps 8–11 (any other single test over 90 s goes the same way) |
| 並行數上輪量過沒有收穫，不再做 | struck — measured in the last round with no gain; no task tunes concurrency (Global Constraints) |
| 完成條件：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠 | Task 9 |
| 沒有單一測試檔超過 90 秒 | Tasks 3–8 (every E-owned file split, a lone long test to nightly), Task 9 (A/B/C files named in test-19 with seconds) |
| ab-build-verify 在整套裡不再超過 60 秒 | Task 3, Task 9 |
