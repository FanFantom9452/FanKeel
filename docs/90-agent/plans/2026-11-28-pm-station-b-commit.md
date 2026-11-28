---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station, group B: requirement ids on commits and evidence — Implementation Plan

**Goal:** `scripts/commit.js` takes `--req R1,R3` and writes a `Fankeel-Req: R1,R3` trailer, the build skill commits one plan task at a time carrying that task's `Covers:` ids, and verify's per-task evidence table gains an `R` column, so group C can join commits and evidence to a spec's `R` bullets.
**Architecture:** `--req` is parsed and checked in `main()` before the commit file is read, so a bad id commits nothing; the ids ride in `taskTrailers` right after `Fankeel-Task`, or alone when no active registry entry gives a task line. The build skill tells whoever commits to pass the brief's `Covers:` ids — `--req` for a one-task file, a per-block `Fankeel-Req:` message line for a build brain's batch file, which `withTrailers` already keeps. The evidence-table header is a written rule in the verify skill and the verifier agent file. Text rules are asserted by text tests.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), `node:test`, no dependencies (package.json has none and none are added).
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md) — R4 (the `commit.js --req` half), R6
**Planned at:** 631993576

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`; no `dependencies` block — only `node:` built-ins.
- `scripts/commit.js` style: `'use strict';`, 4-space indent, single quotes, CommonJS `module.exports`; exit codes are said only in the `require.main === module` block (commit-9): 0 landed, 1 refusal, 2 usage.
- `scripts/land.js:263` and `:306` call `taskTrailers(data, sessionId)` with two arguments — the third parameter must default so their output is byte-identical.
- `tests/commit-trailer.test.js:49` asserts the exact trailer block `Fankeel-Task: …\nFankeel-Session: …` with no `--req`; it must stay green unchanged.
- `tests/verify-kill.test.js:15-16` asserts the phrase `mutations applied N / killed K / survived S` in both `skills/fankeel-verify/SKILL.md` and `agents/fankeel-verifier.md`; `tests/agents.test.js:585` asserts the verifier's `` `<scratch>` being a file in the directory your brief's `scratch:` line `` sentence — leave both sentences intact.
- Interface strings are fixed by the index's `## 共用介面`: trailer `Fankeel-Req: R1,R3` after `Fankeel-Task:`; ids match `^R\d+$`; refusal text exactly `commit: --req <bad> is not R<n>`, exit 1; evidence header exactly `| R | 主張 | 證據 |`, `R` cell `R1`, `R1, R3` or `-`.
- Tests use `tests/tmp.js` for every temp directory (as `tests/commit-trailer.test.js:10`); never the system temp directly.
- A dispatched implementer runs only `node --test tests/commit-req.test.js`; the parent runs `suite.js --fast`.
- `skills/fankeel-build/SKILL.md:678` is pinned by line number (`tests/todo-gap-wording-b.test.js:14`, `tests/todo-skill-wording-a.test.js:14`), and `tests/skills.test.js:913` matches `one bullet per change with the module it landed in` on one line — an edit above :678 keeps the line count and that line intact.
- `lib/stages.js` `COMMIT_RULE` (:847) is pinned whole: `tests/render.test.js:800,805` match it from the words On `commit <file>` through `No gate; wait.`, and `tests/cjk-control.test.js:26` requires a rule ending `what that printed, exactly. No gate; wait.`. Neither test is in this group's `owns`.

## Risks

- `COMMIT_RULE` cannot carry `--req` inside this group: every character of it is pinned (Global Constraints), and the controlled build block from `renderResume` measures 2391 characters at the reference root with all seven `stage.model.*` keys set (`tests/stage-model-key.test.js:71`, cap `< 2400`) — 8 characters of room — Task 2 — the ids ride in the commit file instead (`--req` for one task, a per-block `Fankeel-Req:` line for a batch), so the controller's `node {{COMMIT}} "<file>"` needs no change and `lib/stages.js` is left unedited; the notes file says what editing the rule would need.
- Live neighbour task-20261127T211413 also edits `lib/stages.js` — Task 2 — this plan writes nothing there, so the two cannot conflict; if the plan session still wants `COMMIT_RULE` changed, that edit goes after the neighbour lands and the cap is measured again on top of its text.
- A multi-block commit file (a build brain batches one block per returned task, `agents/fankeel-brain.md:29-31`) gets one `--req` for every block, so `--req` on a batch would stamp each commit with the union — Task 1, Task 2 — Task 1's test `every block of a batch carries the same Fankeel-Req` pins the flag's behaviour, and Task 2's build rule sends a batch's ids as each block's own `Fankeel-Req:` line, pinned by `each block of a batch keeps the Fankeel-Req its message carries`.
- `withTrailers` drops a trailer whose key the message already carries (`scripts/commit.js:341`), so a commit file that already has a `Fankeel-Req:` line keeps its own ids rather than the flag's — Task 1 — the test `a message already carrying Fankeel-Req keeps one` asserts one line; Task 2's build rule relies on this.
- The build skill paragraph Task 2 grows sits above the line-number-pinned :678 — Task 2 — the replacement keeps three lines for three, and its test asserts :678 still holds `todo.js new`.

## Task 1: `commit.js --req` writes the `Fankeel-Req` trailer

**Covers:** R4
**Components:** none

**Files:**
- Modify: `scripts/commit.js` — `reqArg()` parser, `taskTrailers(data, sessionId, reqs = [])`, `main()` reads `--req` and adds the trailer, usage text names the flag
- Read: `scripts/land.js` — calls `taskTrailers` with two arguments at :263 and :306, must not change
- Read: `tests/commit-trailer.test.js` — the repo/registry fixture this test copies
- Read: `tests/tmp.js` — temp directory helper
- Test: `tests/commit-req.test.js`

**Interfaces:**
- Consumes: `registry.writeSession(dir, id, entry)` and `registry.ensureLayout(dir)` (`lib/registry.js`), as `tests/commit-trailer.test.js:31-32` uses them
- Produces: `node scripts/commit.js <commit file> --req R1,R3` (flag before or after the file) appends `Fankeel-Req: R1,R3` right after `Fankeel-Task:`; with no active entry the trailer block is `Fankeel-Req: R1,R3` alone; a bad id exits 1 with `commit: --req <bad> is not R<n>`; `--req` with no value exits 2 with the usage line; `taskTrailers(data, sessionId, reqs = []) → string`

**Dispatch:** implementer, opus

1. Write the failing test.

   In `tests/commit-req.test.js`, write:

   ```js
   'use strict';
   // pm-station §1: `--req R1,R3` puts the plan task's requirement ids on its commit.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const commit = require('../scripts/commit.js');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const ID = 'bbbbbbbb-2222-4222-8222-222222222222';
   process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-commit-req-cfg-');
   process.env.CLAUDE_CODE_SESSION_ID = ID;
   process.env.CLAUDE_PID = String(process.pid);

   const STARTED = '2026-11-09T01:02:03.000Z';
   const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

   function repo(active) {
       const dir = tmp('fankeel-commit-req-');
       git(dir, 'init', '-q');
       git(dir, 'config', 'user.email', 'test@example.invalid');
       git(dir, 'config', 'user.name', 'test');
       git(dir, 'config', 'commit.gpgsign', 'false');
       fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
       fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
       git(dir, 'add', 'a.txt', 'b.txt');
       git(dir, 'commit', '-qm', 'base');
       fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
       fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
       if (active !== undefined) {
           registry.ensureLayout(dir);
           registry.writeSession(dir, ID, { task: 't', stage: 'build', route: ['build'], active, claims: [], started: STARTED, updated: STARTED });
       }
       return dir;
   }

   function request(body) {
       const file = path.join(tmp('fankeel-commit-req-file-'), 'build-commit.md');
       fs.writeFileSync(file, body);
       return file;
   }

   const body = (dir, rev = 'HEAD') => git(dir, 'log', '-1', '--format=%B', rev);
   const count = (dir) => Number(git(dir, 'rev-list', '--count', 'HEAD'));

   test('--req puts Fankeel-Req right after Fankeel-Task', () => {
       const dir = repo(true);
       const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R1,R3'], dir);
       assert.equal(r.code, undefined, r.text);
       assert.match(body(dir), /^fix: change a\n\nFankeel-Task: task-20261109T010203\nFankeel-Req: R1,R3\nFankeel-Session: bbbbbbbb-2222-4222-8222-222222222222$/);
   });

   test('--req may come before the commit file', () => {
       const dir = repo(true);
       const r = commit.main(['--req', 'R2', request('a.txt\n\nfix: change a\n')], dir);
       assert.equal(r.code, undefined, r.text);
       assert.match(body(dir), /\nFankeel-Req: R2\n/);
   });

   test('no --req writes no Fankeel-Req', () => {
       const dir = repo(true);
       commit.main([request('a.txt\n\nfix: change a\n')], dir);
       assert.doesNotMatch(body(dir), /Fankeel-Req/);
   });

   test('with no active entry the trailer block is Fankeel-Req alone', () => {
       const dir = repo(undefined);
       commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R4'], dir);
       assert.equal(body(dir), 'fix: change a\n\nFankeel-Req: R4');
   });

   test('a bad id refuses before anything commits', () => {
       const dir = repo(true);
       const file = request('a.txt\n\nfix: change a\n');
       const r = commit.main([file, '--req', 'R1,x2'], dir);
       assert.equal(r.code, 1);
       assert.equal(r.text, 'commit: --req x2 is not R<n>');
       assert.equal(count(dir), 1);
       assert.ok(fs.existsSync(file));
   });

   test('lower-case r1 is not an id', () => {
       const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'r1'], repo(true));
       assert.equal(r.text, 'commit: --req r1 is not R<n>');
       assert.equal(r.code, 1);
   });

   test('--req with no value is the usage line', () => {
       const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req'], repo(true));
       assert.equal(r.code, 2);
       assert.match(r.text, /^commit\.js: usage: commit\.js <commit file> \[--req R1,R3\] \| commit\.js --unlock$/);
   });

   test('a repeated id is written once', () => {
       const dir = repo(true);
       commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R1,R1,R2'], dir);
       assert.match(body(dir), /\nFankeel-Req: R1,R2\n/);
   });

   test('every block of a batch carries the same Fankeel-Req', () => {
       const dir = repo(true);
       const r = commit.main([request('a.txt\n\nfix: change a\n---\nb.txt\n\nfix: change b\n'), '--req', 'R5'], dir);
       assert.equal(r.code, undefined, r.text);
       assert.match(body(dir, 'HEAD'), /\nFankeel-Req: R5\n/);
       assert.match(body(dir, 'HEAD~1'), /\nFankeel-Req: R5\n/);
   });

   test('a message already carrying Fankeel-Req keeps one', () => {
       const dir = repo(true);
       commit.main([request('a.txt\n\nfix: change a\n\nFankeel-Req: R9\n'), '--req', 'R1'], dir);
       const text = body(dir);
       assert.equal(text.match(/^Fankeel-Req:/gm).length, 1);
       assert.match(text, /^Fankeel-Req: R9$/m);
   });

   test('taskTrailers with two arguments is unchanged for land.js', () => {
       assert.equal(commit.taskTrailers({ started: STARTED }, ID), 'Fankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID);
       assert.equal(commit.taskTrailers({ started: STARTED }, ID, ['R1', 'R3']), 'Fankeel-Task: task-20261109T010203\nFankeel-Req: R1,R3\nFankeel-Session: ' + ID);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/commit-req.test.js
   ```

   Expected: the `--req` tests fail (`--req` makes `argv.length !== 1`, so `main` returns the usage line with code 2); `no --req writes no Fankeel-Req` and the two-argument `taskTrailers` assertion pass.

3. Write the parser.

   In `scripts/commit.js`, directly above `function main(argv, cwd, opts = {})`, add:

   ```js
   // pm-station §1: `--req R1,R3` names the plan task's requirement ids, which ride on every block's
   // commit as `Fankeel-Req: R1,R3` (lib/thread.js reads them back). Checked before the commit file is
   // read, so a bad id commits nothing. { rest, reqs } once parsed; { bad } for an id that is not
   // R<n>; { usage: true } for a flag with no value.
   function reqArg(argv) {
       const at = argv.indexOf('--req');
       if (at < 0) return { rest: argv, reqs: [] };
       const value = argv[at + 1];
       if (value === undefined || value.startsWith('--')) return { usage: true };
       const reqs = value.split(',').map((s) => s.trim()).filter(Boolean);
       if (!reqs.length) return { bad: value };
       const bad = reqs.find((r) => !/^R\d+$/.test(r));
       if (bad !== undefined) return { bad };
       return { rest: argv.slice(0, at).concat(argv.slice(at + 2)), reqs: [...new Set(reqs)] };
   }

   ```

4. Write the trailer and the wiring.

   In `scripts/commit.js`, replace the whole `taskTrailers` function (the block under the `commit-6` comment) with:

   ```js
   function taskTrailers(data, sessionId, reqs = []) {
       const stamp = String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
       const lines = /^\d{8}T\d{6}$/.test(stamp) ? ['Fankeel-Task: task-' + stamp] : [];
       if (reqs.length) lines.push('Fankeel-Req: ' + reqs.join(','));
       return lines.concat('Fankeel-Session: ' + sessionId).join('\n');
   }
   ```

   In `scripts/commit.js`, replace the first three lines of `main()`'s body:

   ```js
       if (argv.length === 1 && argv[0] === '--unlock') return unlockMain(cwd, opts);
       if (argv.length !== 1) return { text: 'commit.js: usage: commit.js <commit file> | commit.js --unlock', code: 2 };
   ```

   In `scripts/commit.js`, put this in their place:

   ```js
       if (argv.length === 1 && argv[0] === '--unlock') return unlockMain(cwd, opts);
       const usage = { text: 'commit.js: usage: commit.js <commit file> [--req R1,R3] | commit.js --unlock', code: 2 };
       const req = reqArg(argv);
       if (req.usage) return usage;
       if (req.bad !== undefined) return { text: 'commit: --req ' + req.bad + ' is not R<n>', code: 1 };
       argv = req.rest;
       if (argv.length !== 1) return usage;
   ```

   In `scripts/commit.js`, in `main()`, replace the block that adds the task trailers:

   ```js
       const entry = sessionId ? registry.readSession(home, sessionId) : null;
       if (entry && entry.active === true) {
           const trailers = taskTrailers(entry, sessionId);
           for (const b of parsed.blocks) b.message = withTrailers(b.message, trailers);
       }
   ```

   In `scripts/commit.js`, put this in its place:

   ```js
       const entry = sessionId ? registry.readSession(home, sessionId) : null;
       // No active entry: no task or session line, but the ids the caller named still ride.
       const active = Boolean(entry && entry.active === true);
       if (active || req.reqs.length) {
           const trailers = active ? taskTrailers(entry, sessionId, req.reqs) : 'Fankeel-Req: ' + req.reqs.join(',');
           for (const b of parsed.blocks) b.message = withTrailers(b.message, trailers);
       }
   ```

   In `scripts/commit.js`, in the head comment, directly after the line `// that is not a path, for git to refuse.`, add:

   ```js
   // `--req R1,R3` (before or after the file) adds `Fankeel-Req: R1,R3` to every block's
   // message, right after `Fankeel-Task`; an id that is not R<n> refuses the run, exit 1.
   ```

5. Run it and watch it pass.

   ```
   node --test tests/commit-req.test.js tests/commit-trailer.test.js
   ```

   Expected: every test passes, 0 failures; `commit-trailer.test.js` unchanged and green.

6. Commit `scripts/commit.js` and `tests/commit-req.test.js` as `feat: commit.js --req writes a Fankeel-Req trailer`.

## Task 2: the verify and build skills carry the requirement ids

**Covers:** R4, R6
**Components:** none

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — `## One verifier per task, where a ledger exists`: the evidence file's table header and the `R` cell rule; the brief carries the task's `Covers:` line
- Modify: `agents/fankeel-verifier.md` — `## Job`: the header and the `R` cell rule
- Modify: `skills/fankeel-build/SKILL.md` — step 4's commit-message paragraph (the one opening The message is the skeleton `land` uses, lines 318-320), replaced three lines for three
- Read: `lib/stages.js` — `COMMIT_RULE` at :847, left as it is (## Risks)
- Read: `agents/fankeel-brain.md` — :29-31, a build brain's commit file is one block per returned task
- Read: `scripts/commit.js` — `withTrailers` at :340-346 keeps a trailer the message already carries
- Read: `tests/verify-kill.test.js` — the kill-rate phrase both files must keep
- Read: `tests/agents.test.js` — the verifier's `scratch:` sentence it asserts at :585
- Test: `tests/commit-req.test.js` — three more tests, appended

**Interfaces:**
- Consumes: `ledger.js brief` Covers line from group A — the brief prints `Covers: R1, R3` (or `Covers: none`) under its title; `commit.js --req` from Task 1
- Produces: the verifier's evidence file table header `| R | 主張 | 證據 |`; the `R` cell holds `R1` or `R1, R3` or `-`; the build skill rule — one commit per plan task with `--req <the Covers ids>`, a batch file's blocks each ending their message with that task's `Fankeel-Req: R1,R3` line, `Covers: none` getting neither

**Dispatch:** implementer, opus

1. Write the failing tests.

   In `tests/commit-req.test.js`, append at the end of the file:

   ```js
   // pm-station §1: verify's per-task evidence rows carry the R ids lib/thread.js joins on.
   test('the verify skill and the verifier write the same R | 主張 | 證據 header', () => {
       const ROOT = path.join(__dirname, '..');
       const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');
       for (const rel of ['skills/fankeel-verify/SKILL.md', 'agents/fankeel-verifier.md']) {
           const text = flat(rel);
           assert.ok(text.includes('`| R | 主張 | 證據 |`'), rel + ': header');
           assert.ok(text.includes('`R1` or `R1, R3`'), rel + ': id cell');
           assert.ok(text.includes('`-` marks a row that proves no single `R`'), rel + ': dash cell');
       }
       assert.ok(flat('skills/fankeel-verify/SKILL.md').includes("the task's `Covers:` line"), 'brief carries Covers');
   });

   // pm-station R4: a build brain's batch file names each task's ids in that block's own message.
   test('each block of a batch keeps the Fankeel-Req its message carries', () => {
       const dir = repo(true);
       const r = commit.main([request('a.txt\n\nfix: change a\n\nFankeel-Req: R1\n---\nb.txt\n\nfix: change b\n\nFankeel-Req: R2,R3\n')], dir);
       assert.equal(r.code, undefined, r.text);
       assert.match(body(dir, 'HEAD~1'), /^fix: change a\n\nFankeel-Req: R1\nFankeel-Task: task-20261109T010203\nFankeel-Session: /);
       assert.match(body(dir, 'HEAD'), /^fix: change b\n\nFankeel-Req: R2,R3\nFankeel-Task: task-20261109T010203\nFankeel-Session: /);
   });

   test('the build skill commits one task at a time with its Covers ids', () => {
       const lines = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').split(/\r?\n/);
       const text = lines.join(' ').replace(/\s+/g, ' ');
       assert.ok(text.includes("One commit per plan task, so its requirement ids never merge with another's"), 'one commit per task');
       assert.ok(text.includes('`node <plugin>/scripts/commit.js <commit file> --req R1,R3`'), 'the --req command');
       assert.ok(text.includes('`Covers: none` gets no `--req`'), 'none gets no flag');
       assert.ok(text.includes("that task's own `Fankeel-Req: R1,R3` line"), 'batch blocks carry their own line');
       assert.ok(lines[677].includes('todo.js new'), 'skills/fankeel-build/SKILL.md:678 moved');
   });
   ```

2. Run them and watch two fail.

   ```
   node --test tests/commit-req.test.js
   ```

   Expected: the verify test fails on `skills/fankeel-verify/SKILL.md: header` and the build skill test on `one commit per task`; `each block of a batch keeps the Fankeel-Req its message carries` already passes on Task 1's code (it pins `withTrailers`, which the build rule relies on); Task 1's tests still pass.

3. Write the skill rule.

   In `skills/fankeel-verify/SKILL.md`, under `## One verifier per task, where a ledger exists`, replace the paragraph:

   ```md
   Give each one its range, the task's text from the plan, and the path to
   `.fankeel/map.md`. Never a paste of the session's history, and never the diff:
   a returned diff puts the whole change back in this context, which is the cost
   dispatching exists to avoid.
   ```

   In `skills/fankeel-verify/SKILL.md`, put this in its place:

   ```md
   Give each one its range, the task's text from the plan — the task's `Covers:` line
   with it, as `ledger.js brief` prints it — and the path to
   `.fankeel/map.md`. Never a paste of the session's history, and never the diff:
   a returned diff puts the whole change back in this context, which is the cost
   dispatching exists to avoid.

   **The evidence file is one table headed `| R | 主張 | 證據 |`.** The `R` cell
   holds the requirement ids the row proves, from the task's `Covers:` line:
   `R1` or `R1, R3`, comma separated. `-` marks a row that proves no single `R`
   (a suite run, a cross-cutting check). The station's requirement thread
   (`lib/thread.js`) joins evidence to the spec's `R` bullets by this cell, so a
   row proving `R2` that says `-` leaves `R2` showing `缺` for evidence.
   ```

4. Write the agent rule.

   In `agents/fankeel-verifier.md`, under `## Job`, after the paragraph that ends `It is not for source, and not for a second
   file of your own choosing.`, add a new paragraph:

   ```md
   The rows are one table headed `| R | 主張 | 證據 |`. The `R` cell holds the
   ids from the task's `Covers:` line that the row proves — `R1` or `R1, R3`,
   comma separated — and `-` marks a row that proves no single `R` (a suite
   run, a cross-cutting check). A brief with `Covers: none` gets `-` on every
   row.
   ```

5. Write the build rule.

   In `skills/fankeel-build/SKILL.md`, step 4, replace these three lines:

   ```md
      The message is the skeleton `land` uses: `type: what changed` under 60
      characters, one bullet per change with the module it landed in, and one
      paragraph only for what a bullet cannot hold.
   ```

   In `skills/fankeel-build/SKILL.md`, put these three lines in their place (the third is one long line; keep it one line, so `:678` does not move):

   ```md
      The message is the skeleton `land` uses: `type: what changed` under 60
      characters, one bullet per change with the module it landed in, and one
      paragraph only for what a bullet cannot hold. **One commit per plan task, so its requirement ids never merge with another's:** `ledger.js brief` prints the task's `Covers:` line under its title, and when it names ids the commit carries them — `node <plugin>/scripts/commit.js <commit file> --req R1,R3`, the ids as that line gives them, one commit file per task; `Covers: none` gets no `--req`. A build brain's commit file holds one block per returned task, and one `--req` would stamp every block with all of them, so it passes no `--req` and ends each block's message with that task's own `Fankeel-Req: R1,R3` line instead; commit.js keeps a trailer the message already carries and adds `Fankeel-Task` after it.
   ```

6. Run them and watch them pass.

   ```
   node --test tests/commit-req.test.js tests/verify-kill.test.js tests/agents.test.js tests/todo-gap-wording-b.test.js tests/todo-skill-wording-a.test.js tests/skills.test.js
   ```

   Expected: every test passes, 0 failures.

7. Commit `skills/fankeel-verify/SKILL.md`, `agents/fankeel-verifier.md`, `skills/fankeel-build/SKILL.md` and `tests/commit-req.test.js` as `docs: verify and build carry the R ids`.

## Coverage

| R | promise | task |
|---|---|---|
| R4 | `ledger.js brief` prints the task's `Covers:` ids; `scripts/commit.js` takes `--req R1,R3` and writes a `Fankeel-Req: R1,R3` trailer beside `Fankeel-Task`. A commit with no `--req` gets no trailer. | Task 1 |
| R6 | Verify's per-task evidence rows (skills/fankeel-verify/SKILL.md) gain an `R` column holding one or more ids, comma separated; `-` marks a row that proves no single `R` (a suite run, a cross-cutting check). | Task 2 |

R4's `ledger.js brief` half is group A's; Task 2's build rule wires R4's ids from that brief line into every build commit.
