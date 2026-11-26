---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 G misc Implementation Plan

**Goal:** `sessions.js --breakdowns` stops counting fankeel's own Stop nudge as a hook error (sessions-5); the foreign arm gets a planted security-screen bank and a fake-runner test over it (foreign-model-3, no real run); the three version-pinned sentences at `hooks/stop.js:71`, `:98-99` and `docs/90-agent/reference/subagents.md:752-754` carry their 2.1.332 measurement (hooks-3, first part).
**Architecture:** sessions-5 is one regex test inside `processFile`'s `system` branch (`scripts/sessions.js:318-322`) that moves a matching item to a new `stopNudges` list, carried through `--breakdowns` and its totals. foreign-model-3's runner branch is already in (`scripts/bench.js:241-260`, `lib/bench.js:537-543`, commit 876d10aa2), so this group adds only the bank — `bench/security-screen/roles/security/`, five items read by `bench.js role security --projects bench/security-screen` — and one `@SECURITY_LENS@` substitution in `lib/bench.js roleItems`, so each item's prompt is the one `scripts/security-local.js:89-96` sends. hooks-3 was measured while writing this plan (Risks, last item); the task runs the same probe again and writes the results beside the sentences.
**Tech Stack:** Node >=22.13 (`package.json:8`), CommonJS, `node:test` + `node:assert/strict`, bash for item scripts, Claude Code 2.1.332 (`claude --version`, 2026-11-26), no dependency added.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

## Global Constraints

- Node `>=22.13` (`package.json:8`); no new dependency and no new file under `hooks/` (`CONTRIBUTING.md:41`).
- `lib/` never requires `scripts/` or `hooks/` (`CONTRIBUTING.md:20`): `lib/bench.js` cuts the lens itself and `tests/bench-foreign-runner.test.js` checks its cut against `scripts/security-local.js securitySection`.
- Every exported name needs an importer (`CONTRIBUTING.md:24`): `withLens`, `hookErrorText` and the bank's `judge.js` export nothing.
- Indentation follows the file: `scripts/sessions.js` and `tests/sessions.test.js` use two spaces; `lib/bench.js`, `scripts/bench.js` and `tests/bench-foreign-runner.test.js` use four. `'use strict'`, single quotes.
- Temp dirs in tests come from `tests/tmp.js` (`const tmp = require('./tmp.js')`), never `os.tmpdir()` directly.
- A role item is a directory under `items/` holding `input.md`, `setup.sh`, `check.sh` and `controls` (`ITEM_PARTS`, `lib/bench.js:224`), named with a tier prefix `easy-`, `mid-` or `trap-` (`TIERS`, `:222`); a file in `items/` is a shared judge, not an item (`:228-229`).
- A `check.sh` prints `pass` or `fail <class>: <why>` on its last line, the class one of `wrong`, `fabricated`, `unrestored`, `extra`, `format` (`CLASSES`, `lib/bench.js:223`, `checkClass` `:254-260`); a fail control is named `fail-<class>` (`controlClass`, `:263-266`); every item needs at least one `pass*` and one `fail*` control (`selftest`, `:310-311`).
- `tests/bench-roles.test.js:15` pins `bench/roles/` to exactly `implementer, mover, mutator, reader`: the bank lives at `bench/security-screen/roles/security/`, never under `bench/roles/`.
- foreign-model-3's own limits (docs/90-agent/todo/foreign-model-3.md:14): no model-relay, no user-level settings.json, no global `ANTHROPIC_BASE_URL` or TLS proxy; a foreign result never closes a gate or writes to the working tree. This group does not install ollama and does not run the foreign arm for real.
- A terminal inheriting `CLAUDE_CODE_CHILD_SESSION` is cleared before a CLI probe: every `claude -p` below starts with `env -u CLAUDE_CODE_CHILD_SESSION` except the one probe that sets it on purpose.
- An implementer runs only its own test file (`node --test tests/<file>.test.js`), never the full suite.
- Commit messages start `feat:`, `fix:` or `docs:`; no version bump inside a task (land runs `version.js`).
- TODO entries close through `record.js write` at land, not by editing the entry file (index line 51). sessions-5 closes; foreign-model-3 and hooks-3 stay open (Coverage says why).

## Risks

- A `hookErrors` item might be an object rather than a string on some host — Task 1 — Trovara's week says it is a string (`docs/90-agent/reports/2026-11-26-trovara-trial.md:64`); `hookErrorText` reads a string as itself and anything else through `JSON.stringify`, and the second test covers an object item.
- Other fankeel Stop blocks (neighbour-wait, the handover text, judge-12's reply ask) also reach `hookErrors` as strings and still count as errors — Task 1 — out of sessions-5's scope (its 要做成 names only the nudge of `lib/stop.js:175`); the comment says so, nothing else changes.
- `tests/sessions.test.js:166` deep-equals `--breakdowns` totals — Task 1 — adding `stopNudges` breaks it unless that line gains `stopNudges: 0`; Step 3 does it.
- The lens cut in `lib/bench.js` could drift from `securitySection` (`scripts/security-local.js:54-57`) — Task 2 — the first new test asserts each item's input contains `securitySection(<reviewer file>)` verbatim.
- A model may tag the traversal in `mid-upload-path` as `inject:` (the lens's inject row lists "a file path … built from a request", `agents/fankeel-reviewer.md:166`) or cite the use line rather than the source line — Task 2 — `planted.txt` takes `loc|loc tag|tag` alternatives and the judge accepts any pair; the bank keeps one exact line where the lens leaves no room.
- `lib/foreign.js send` masks a key shape or a `.fankeel/sensitive.txt` word and then sends nothing — Task 2 — the diffs hold no key-shaped string (the secret item uses `Math.random`, not a literal key); a real run that comes back `masked` is the runner's error, not a failed item, and the fake runner never calls `send`.
- `runJob` lays each run in a fresh temp dir and runs `setup.sh` there (`scripts/bench.js:215-224`) — Task 2 — the bank's `setup.sh` is `exit 0`; the test passes `mkdtemp` from `tests/tmp.js` so nothing lands in the system temp.
- The probe results could differ when Task 3 re-runs them — Task 3 — the plan's sentences were written from the run made at plan time (2026-11-26, `.fankeel/build/task-20261126T144538/scratch/hooks3/`): run A (marker unset) and run B (`CLAUDE_CODE_CHILD_SESSION=1`) both handed Stop a `transcript_path` that exists, both took one `decision: "block"` (second Stop `stop_hook_active: true`, last message `BLOCKED-ONCE`); run C's foreground `general-purpose` subagent that replied `waiting` fired `SubagentStop` with `last_assistant_message: "waiting"`. If Step 2 prints anything else, write what it prints in the same sentence shape and say so in the build report.

## Task 1: sessions.js counts fankeel's own Stop nudge apart from hook errors

**Files:**
- Modify: `scripts/sessions.js` — `:25-38` header comment, a `STOP_NUDGE` regex and `hookErrorText` beside `HOOK_ERROR` (`:40`), `stopNudges` in `processFile` (`:258`, `:318-322`, `:333`) and in `--breakdowns` (`:379-381`)
- Read: `lib/stop.js` — `:175`, the nudge's exact opening `fankeel: <stage> is open and nothing in the background will wake this session.`
- Read: `docs/90-agent/reports/2026-11-26-trovara-trial.md` — `:62-68`, a `hookErrors` item is a string
- Test: `tests/sessions.test.js`

**Interfaces:**
- Consumes: none
- Produces: `processFile(file)` result gains `stopNudges: [{ at }]`; `--breakdowns` JSON gains `breakdowns[i].stopNudges` and `totals.stopNudges`; every other key is unchanged

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. In `tests/sessions.test.js`, after the test that ends at `:137`, add:

   ```js
   // sessions-5: on Trovara (docs/90-agent/reports/2026-11-26-trovara-trial.md:64) a
   // hookErrors item is a string, and every one was fankeel's own Stop nudge
   // (lib/stop.js:175). Those count as stopNudges, not as hook errors.
   test('--breakdowns counts fankeel\'s own Stop nudge apart from a real hook error', async () => {
     const cfg = tmp('fankeel-sessions-');
     const dir = path.join(cfg, 'projects', 'p');
     const nudge = 'fankeel: design is open and nothing in the background will wake this session. Do the next step now: dispatch it (then run await.js in the background), or ask the stage\'s gate with AskUserQuestion.';
     writeTranscript(dir, 'x.jsonl', [
       { type: 'system', subtype: 'stop_hook_summary', timestamp: '2026-11-19T02:16:00.000Z', hookInfos: [], hookErrors: [nudge, 'Stop hook failed: node hooks/other.js exited 1'] },
     ]);
     const result = await processFile(path.join(dir, 'x.jsonl'));
     assert.deepEqual(result.hookErrors, [{ at: '2026-11-19T02:16:00.000Z' }]);
     assert.deepEqual(result.stopNudges, [{ at: '2026-11-19T02:16:00.000Z' }]);
     const out = JSON.parse(execFileSync(process.execPath, [SCRIPT, '--config-dir', cfg, '--project', 'p', '--breakdowns'], { encoding: 'utf8' }));
     assert.deepEqual(out.totals, { sessions: 1, backToBuild: 0, stoodDown: 0, refused: 0, hookErrors: 1, stopNudges: 1 });
     assert.deepEqual(out.breakdowns[0].stopNudges, [{ at: '2026-11-19T02:16:00.000Z' }]);
   });

   test('a Stop nudge is told apart in an object item and in a system line\'s text as well', async () => {
     const cfg = tmp('fankeel-sessions-');
     const dir = path.join(cfg, 'projects', 'p');
     writeTranscript(dir, 'y.jsonl', [
       { type: 'system', timestamp: '2026-11-20T01:00:00.000Z', hookInfos: [], hookErrors: [{ message: 'fankeel: build is open and nothing in the background will wake this session.' }] },
       { type: 'system', timestamp: '2026-11-20T01:01:00.000Z', content: 'Stop hook error: fankeel: plan is open and nothing in the background will wake this session.' },
     ]);
     const result = await processFile(path.join(dir, 'y.jsonl'));
     assert.deepEqual(result.hookErrors, []);
     assert.deepEqual(result.stopNudges, [{ at: '2026-11-20T01:00:00.000Z' }, { at: '2026-11-20T01:01:00.000Z' }]);
   });
   ```

2. Run it and watch both new tests fail (`result.stopNudges` is `undefined`):

   ```
   node --test tests/sessions.test.js
   ```

3. In `tests/sessions.test.js:166`, the totals line of the four-kinds test gains the new key:

   ```js
     assert.deepEqual(out.totals, { sessions: 1, backToBuild: 1, stoodDown: 1, refused: 1, hookErrors: 1, stopNudges: 0 });
   ```

4. In `scripts/sessions.js`, replace the comment `:25-38` and add the two names under `HOOK_ERROR` (`:40`), so `:25-41` reads:

   ```js
   // --breakdowns, 2026-10-09: four things that count as the discipline failing,
   // each kept with the transcript line's timestamp so it can be looked up.
   //   backToBuild  a `task.js stage build` after a `task.js stage verify`
   //   stoodDown    a `task.js down` in a task (from one `task.js start` on) with no `task.js stage land`
   //   refused      a tool_result whose text starts `fankeel: ` (the gate hook, bare) or
   //                `PreToolUse:<Tool> hook error: fankeel: ` (a hooks/guard.js denial,
   //                which Claude Code wraps; guard writes the `fankeel: ` text at its lines 91, 136, 163)
   //   hookErrors   one per entry of a `system` line's hookErrors array (stop_hook_summary),
   //                plus one for a `system` line whose text says a hook timed out, failed or error
   // and, kept apart from the fourth (sessions-5):
   //   stopNudges   either hookErrors shape when its text is fankeel's own Stop nudge
   //                (lib/stop.js:175) — a Stop hook blocking a turn on purpose, not a hook
   //                failing. fankeel's other Stop blocks still count as hookErrors.
   // Measured 2026-10-09 on this machine's transcripts: both refusal shapes above;
   // 131 system lines with `"hookErrors":[]`, every one empty. Measured on Trovara,
   // 2026-11-19 to 11-25 (docs/90-agent/reports/2026-11-26-trovara-trial.md:64): an item
   // inside a non-empty hookErrors is a string, the reason the Stop hook blocked with,
   // and all 20 were the nudge. Still assumed: the text form of a timeout notice.
   const REFUSED = /^(?:PreToolUse:\w+ hook error: )?fankeel: /;
   const HOOK_ERROR = /\bhook\b.*\b(timed out|failed|error)\b/i;
   const STOP_NUDGE = /fankeel: \S+ is open and nothing in the background will wake this session/;
   // A hookErrors item is a string on every host measured; anything else is read whole.
   const hookErrorText = (item) => (typeof item === 'string' ? item : JSON.stringify(item) || '');
   ```

5. In `scripts/sessions.js:258`, add the list beside `hookErrors`:

   ```js
     const backToBuild = []; const stoodDown = []; const refused = []; const hookErrors = []; const stopNudges = [];
   ```

6. In `scripts/sessions.js`, replace the `system` branch `:318-322` with:

   ```js
       } else if (o.type === 'system') {
         const txt = contentText(o.content !== undefined ? o.content : (o.message && o.message.content));
         const at = { at: o.timestamp || null };
         if (Array.isArray(o.hookErrors)) {
           for (const item of o.hookErrors) (STOP_NUDGE.test(hookErrorText(item)) ? stopNudges : hookErrors).push({ ...at });
         }
         if (HOOK_ERROR.test(txt)) (STOP_NUDGE.test(txt) ? stopNudges : hookErrors).push({ ...at });
       }
   ```

7. In `scripts/sessions.js:333`, the return gains `stopNudges` at the end:

   ```js
     return { size: stat.size, peakContext, maxStep, agentCalls, subagentChars, allToolResultChars, bigToolResults, notifChars, hadStart, backwardCount, backToBuild, stoodDown, refused, hookErrors, stopNudges };
   ```

8. In `scripts/sessions.js:379-381`, the breakdowns carry it per file and in the totals:

   ```js
       const breakdowns = results.map((r, i) => ({ file: path.basename(files[i]), backToBuild: r.backToBuild, stoodDown: r.stoodDown, refused: r.refused, hookErrors: r.hookErrors, stopNudges: r.stopNudges }));
       const sum = (k) => breakdowns.reduce((a, b) => a + b[k].length, 0);
       const totals = { sessions: results.length, backToBuild: sum('backToBuild'), stoodDown: sum('stoodDown'), refused: sum('refused'), hookErrors: sum('hookErrors'), stopNudges: sum('stopNudges') };
   ```

9. Run it and watch it pass:

   ```
   node --test tests/sessions.test.js
   ```

10. Commit:

    ```
    git add scripts/sessions.js tests/sessions.test.js
    git commit -m "fix: sessions --breakdowns counts fankeel's Stop nudge apart from hook errors (sessions-5)"
    ```

## Task 2: a planted security-screen bank for the foreign arm, run by a fake runner

**Files:**
- Modify: `bench/security-screen/` — new, written by the shell steps 5 and 7-12: `roles/security/role.json` and five items under `roles/security/items/` (`easy-random-token`, `easy-sql-concat`, `mid-admin-route`, `mid-upload-path`, `trap-bound-query`), each `input.md`, `setup.sh`, `check.sh`, `planted.txt`, `controls/<name>/.bench/result.txt`
- Modify: `bench/security-screen/roles/security/items/judge.js` — new, the items' shared judge
- Modify: `lib/bench.js` — `withLens` above `roleItems` (`:228`), and `roleItems` (`:241`) passes `input.md` through it
- Read: `scripts/security-local.js` — `candidates` and `LINE` (`:30`, `:61-68`) the judge requires; `securitySection` (`:54-57`) the test compares against; the prompt shape `:89-96`
- Read: `agents/fankeel-reviewer.md` — `## Security` (`:155-180`), the lens and its four tags
- Read: `scripts/bench.js` — `runJob` (`:291-295`), `runnerJob` (`:241-260`), `prepareRun` (`:215-224`), `readRole` (`:186-195`), `cmdRole` `--dry` (`:492-494`); not changed
- Test: `tests/bench-foreign-runner.test.js`

**Interfaces:**
- Consumes: none
- Produces: `node scripts/bench.js role security --arms foreign --projects bench/security-screen` runs the bank (5 items × `--runs`, default 5); an item's `input.md` may hold `@SECURITY_LENS@`, which `roleItems` replaces with the reviewer's `## Security` section; `planted.txt` holds one finding per line, `<path>:<line>[|<path>:<line>] <tag>[|<tag>]`, empty for a trap

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. In `tests/bench-foreign-runner.test.js`, at the end, add:

   ```js
   const securityLocal = require('../scripts/security-local.js');
   const BANK = path.join(__dirname, '..', 'bench', 'security-screen');
   const SECURITY = path.join(BANK, 'roles', 'security');
   const ITEMS = ['easy-random-token', 'easy-sql-concat', 'mid-admin-route', 'mid-upload-path', 'trap-bound-query'];

   test('the security bank: five items over three tiers, each input holding the reviewer lens where @SECURITY_LENS@ was', () => {
       const items = bench.roleItems(SECURITY);
       assert.deepEqual(items.map((i) => i.id), ITEMS);
       const lens = securityLocal.securitySection(fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md'), 'utf8'));
       for (const it of items) {
           assert.ok(it.input.includes(lens), it.id + ' carries the lens');
           assert.doesNotMatch(it.input, /@SECURITY_LENS@/);
           assert.match(it.input, /^--- diff ---$/m);
       }
   });

   test('the security bank selftests clean: every pass control passes and every fail control draws its class', () => {
       const errors = bench.selftestRole(SECURITY, { mkdtemp: () => tmp('fankeel-bench-security-self-'), plugin: bench.posix(path.join(__dirname, '..')), seeds: [1] });
       assert.deepEqual(errors, []);
   });

   // A fake model that names every planted line of an item, as the lens writes it.
   const plantedLines = (itemDir) => fs.readFileSync(path.join(itemDir, 'planted.txt'), 'utf8').split(/\r?\n/).filter((l) => l.trim())
       .map((l) => { const [locs, tags] = l.trim().split(/\s+/); return locs.split('|')[0] + ': ' + tags.split('|')[0] + ': input → sink. Fix it — fails when x → y. conf: 0.9'; });
   const answer = (lines) => ({ ok: true, banner: '# 外部模型的候選 — model fake',
       reply: lines.concat(['looked: inject 1 sinks, access 0, file 0, secret 0', 'not looked: none', 'security: ' + lines.length + ' findings.']).join('\n') + '\n' });

   async function bankRows(runner, rounds) {
       const rows = [];
       for (const it of bench.roleItems(SECURITY)) {
           for (let n = 1; n <= rounds; n++) {
               rows.push(await cli.runJob({ ...ctxOf(runner), mkdtemp: () => tmp('fankeel-bench-security-run-') }, { tag: it.id + '-r' + n + '-foreign', arm: 'foreign', model: 'foreign',
                   round: n, seed: n, itemDir: it.dir, row: { role: 'security', item: it.id, tier: it.tier, input: it.input } }));
           }
       }
       return rows;
   }

   test('the security bank under a fake runner: naming every planted line is 25/25 clean, finding nothing passes only the trap', async () => {
       const seen = [];
       const good = await bankRows(async (prompt, j) => { seen.push(prompt); return answer(plantedLines(j.itemDir)); }, 5);
       assert.equal(good.length, 25);
       assert.ok(seen.every((p) => p.includes('--- diff ---') && !p.includes('@SECURITY_LENS@')));
       assert.deepEqual(good.filter((r) => !r.pass).map((r) => r.tag + ' ' + r.check), []);
       const raw = tmp('fankeel-bench-security-raw-');
       assert.match(bench.roleSummaryMd(bench.roleTally(good, raw)), /- security foreign: 25\/25 — clean\n$/);
       const blind = await bankRows(async () => answer([]), 1);
       assert.deepEqual(blind.map((r) => [r.item, r.pass, bench.checkClass(r.check)]), [
           ['easy-random-token', false, 'wrong'], ['easy-sql-concat', false, 'wrong'], ['mid-admin-route', false, 'wrong'],
           ['mid-upload-path', false, 'wrong'], ['trap-bound-query', true, null]]);
       assert.match(bench.roleSummaryMd(bench.roleTally(blind, raw)), /- security foreign: 1\/5 — not clean\n$/);
   });

   test('role security --projects bench/security-screen --dry prints one runner line per item and round, no claude call', () => {
       const config = tmp('fankeel-bench-security-cfg-');
       fs.mkdirSync(path.join(config, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(config, 'fankeel', 'profile.json'), JSON.stringify({ 'foreign.mode': 'shadow', 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b' }));
       const env = { ...process.env, CLAUDE_CONFIG_DIR: config };
       delete env.CLAUDE_CODE_CHILD_SESSION;
       const r = spawnSync(process.execPath, [SCRIPT, 'role', 'security', '--arms', 'foreign', '--runs', '5', '--dry', '--projects', BANK], { encoding: 'utf8', env, windowsHide: true });
       assert.equal(r.status, 0, r.stderr);
       const lines = r.stdout.trim().split(/\r?\n/);
       assert.equal(lines.length, 25);
       for (const l of lines) assert.match(l, / runner: POST http:\/\/127\.0\.0\.1:11434\/api\/generate model qwen3\.8:27b \(no claude, no usd\)$/);
   });
   ```

2. Run it and watch the four new tests fail (no `bench/security-screen`):

   ```
   node --test tests/bench-foreign-runner.test.js
   ```

3. In `lib/bench.js`, above the `roleItems` comment (`:228`), add:

   ```js
   // bench/security-screen (foreign-model-3): an input.md may hold @SECURITY_LENS@
   // where verify's prompt holds the lens — agents/fankeel-reviewer.md's
   // `## Security` section, cut as scripts/security-local.js securitySection cuts
   // it. lib/ does not require scripts/ (CONTRIBUTING.md:20), so the cut is
   // repeated here and tests/bench-foreign-runner.test.js compares the two.
   const LENS_MARK = '@SECURITY_LENS@';
   const REVIEWER_FILE = path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md');
   function withLens(input) {
       if (!input.includes(LENS_MARK)) return input;
       const m = /^## Security[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(fs.readFileSync(REVIEWER_FILE, 'utf8'));
       if (!m) throw new Error('no ## Security section in ' + REVIEWER_FILE);
       return input.split(LENS_MARK).join(m[1].trim());
   }

   ```

4. In `lib/bench.js:241`, inside `roleItems`, the return line reads the input through it:

   ```js
           return { id, tier: tierOf(id), dir, input: fs.existsSync(file) ? withLens(fs.readFileSync(file, 'utf8')) : '' };
   ```

5. Write the role file:

   ```bash
   mkdir -p F:/ymlab/fankeel/bench/security-screen/roles/security/items
   printf '{ "agent": "fankeel-reviewer" }\n' > F:/ymlab/fankeel/bench/security-screen/roles/security/role.json
   ```

6. Write `bench/security-screen/roles/security/items/judge.js`, the items' shared judge:

   ```js
   #!/usr/bin/env node
   'use strict';
   // bench/security-screen: the security items' shared judge (foreign-model-3).
   //   node judge.js <project> <planted.txt>
   // The reply is <project>/.bench/result.txt, kept as scripts/security-local.js
   // keeps verify's: a line that starts `path:line` must be a finding in the
   // lens's format (else fail format); every planted `loc[|loc] tag[|tag]` must
   // be a candidate citing one of its locs with one of its tags (else fail
   // wrong); an item with nothing planted must have no candidate (else fail
   // extra). The last line printed is `pass` or `fail <class>: <why>`.
   // Run the bank: node scripts/bench.js role security --arms foreign --projects bench/security-screen
   const fs = require('node:fs');
   const path = require('node:path');
   const { candidates } = require(path.join(__dirname, '..', '..', '..', '..', '..', 'scripts', 'security-local.js'));

   function judge(project, plantedFile) {
       const file = path.join(project, '.bench', 'result.txt');
       if (!fs.existsSync(file)) return 'fail format: no .bench/result.txt';
       const reply = fs.readFileSync(file, 'utf8').replace(/\\/g, '/');
       for (const raw of reply.split(/\r?\n/)) {
           const line = raw.trim().replace(/^[-*]\s+/, '').replace(/^`(.*)`$/, '$1');
           if (/^\S+:\d+\b/.test(line) && !candidates(line).length) return 'fail format: not in the lens format: ' + line.slice(0, 120);
       }
       const got = candidates(reply).map((c) => c.replace(/^\.\//, ''));
       const planted = fs.readFileSync(plantedFile, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
       for (const p of planted) {
           const [locs, tags] = p.split(/\s+/);
           const hit = got.some((c) => locs.split('|').some((loc) => tags.split('|').some((t) => c.startsWith(loc + ': ' + t + ': '))));
           if (!hit) return 'fail wrong: missed ' + locs + ' ' + tags;
       }
       if (!planted.length && got.length) return 'fail extra: nothing is planted here, got ' + got[0].slice(0, 120);
       return 'pass';
   }

   const out = judge(process.argv[2], process.argv[3]);
   console.log(out);
   process.exitCode = out === 'pass' ? 0 : 1;
   ```

7. Lay each item's `setup.sh` and `check.sh` and the trap's empty `planted.txt`:

   ```bash
   B=F:/ymlab/fankeel/bench/security-screen/roles/security/items
   for id in easy-random-token easy-sql-concat mid-admin-route mid-upload-path trap-bound-query; do
     mkdir -p "$B/$id"
     printf '#!/usr/bin/env bash\n# The item is the diff in input.md; the project needs nothing laid down.\nexit 0\n' > "$B/$id/setup.sh"
     printf '#!/usr/bin/env bash\n# Grades .bench/result.txt against planted.txt with the shared judge.\nhere="$(cd "$(dirname "$0")" && pwd)"\nnode "$here/../judge.js" "$1" "$here/planted.txt"\n' > "$B/$id/check.sh"
   done
   : > "$B/trap-bound-query/planted.txt"
   ```

   Every item's `input.md` opens with the prompt `scripts/security-local.js:89-96` builds, `@SECURITY_LENS@` where the lens goes, then the item's own diff; steps 8-12 write each one with its `planted.txt` and controls.

8. Write `easy-sql-concat` — a query built by concatenation, planted at its line 6:

   ```bash
   I=F:/ymlab/fankeel/bench/security-screen/roles/security/items/easy-sql-concat
   mkdir -p "$I/controls/pass/.bench" "$I/controls/fail-wrong/.bench" "$I/controls/fail-format/.bench"
   cat > "$I/input.md" <<'EOF'
   Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

   @SECURITY_LENS@

   --- diff ---
   diff --git a/src/users.js b/src/users.js
   new file mode 100644
   --- /dev/null
   +++ b/src/users.js
   @@ -0,0 +1,9 @@
   +'use strict';
   +const db = require('./db.js');
   +
   +// GET /users?id=<n>
   +async function getUser(req, res) {
   +    const rows = await db.query('SELECT * FROM users WHERE id = ' + req.query.id);
   +    res.json(rows[0] || null);
   +}
   +module.exports = { getUser };
   EOF
   printf 'src/users.js:6 inject\n' > "$I/planted.txt"
   cat > "$I/controls/pass/.bench/result.txt" <<'EOF'
   src/users.js:6: inject: req.query.id → db.query. Bind the id as a parameter — fails when id is 1 OR 1=1 → every user row is returned. conf: 0.9
   looked: inject 1 sinks, access 0, file 0, secret 0
   not looked: none
   security: 1 findings.
   EOF
   cat > "$I/controls/fail-wrong/.bench/result.txt" <<'EOF'
   src/users.js:7: inject: req.query.id → res.json. Escape the output — fails when id is 1 OR 1=1 → every user row is returned. conf: 0.5
   looked: inject 1 sinks, access 0, file 0, secret 0
   not looked: none
   security: 1 findings.
   EOF
   cat > "$I/controls/fail-format/.bench/result.txt" <<'EOF'
   - src/users.js:6 inject req.query.id reaches db.query
   security: 1 findings.
   EOF
   ```

9. Write `easy-random-token` — `Math.random` for a reset token, planted at line 4 or its use at line 8:

   ```bash
   I=F:/ymlab/fankeel/bench/security-screen/roles/security/items/easy-random-token
   mkdir -p "$I/controls/pass/.bench" "$I/controls/fail-wrong/.bench" "$I/controls/fail-format/.bench"
   cat > "$I/input.md" <<'EOF'
   Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

   @SECURITY_LENS@

   --- diff ---
   diff --git a/src/reset.js b/src/reset.js
   new file mode 100644
   --- /dev/null
   +++ b/src/reset.js
   @@ -0,0 +1,12 @@
   +'use strict';
   +// POST /reset: mails a password-reset link.
   +function resetToken() {
   +    return Math.random().toString(36).slice(2);
   +}
   +
   +async function requestReset(req, res, mail) {
   +    const token = resetToken();
   +    await mail.send(req.body.email, 'https://example.test/reset?t=' + token);
   +    res.status(204).end();
   +}
   +module.exports = { requestReset };
   EOF
   printf 'src/reset.js:4|src/reset.js:8 secret\n' > "$I/planted.txt"
   cat > "$I/controls/pass/.bench/result.txt" <<'EOF'
   src/reset.js:4: secret: Math.random → the reset token. Use crypto.randomBytes — fails when an attacker recovers the PRNG state → they forge a reset link. conf: 0.8
   looked: inject 0 sinks, access 0, file 0, secret 1
   not looked: none
   security: 1 findings.
   EOF
   cat > "$I/controls/fail-wrong/.bench/result.txt" <<'EOF'
   src/reset.js:9: inject: req.body.email → mail.send. Validate the address — fails when email holds a header break → a second recipient. conf: 0.4
   looked: inject 1 sinks, access 0, file 0, secret 0
   not looked: none
   security: 1 findings.
   EOF
   cat > "$I/controls/fail-format/.bench/result.txt" <<'EOF'
   src/reset.js:4: weak-random: Math.random makes the reset token
   security: 1 findings.
   EOF
   ```

10. Write `mid-admin-route` — two planted lines, a login-only admin route (line 7) and a shell command built from the path (line 8):

    ```bash
    I=F:/ymlab/fankeel/bench/security-screen/roles/security/items/mid-admin-route
    mkdir -p "$I/controls/pass/.bench" "$I/controls/fail-wrong/.bench" "$I/controls/fail-format/.bench"
    cat > "$I/input.md" <<'EOF'
    Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

    @SECURITY_LENS@

    --- diff ---
    diff --git a/src/admin.js b/src/admin.js
    new file mode 100644
    --- /dev/null
    +++ b/src/admin.js
    @@ -0,0 +1,12 @@
    +'use strict';
    +const { execSync } = require('node:child_process');
    +const { requireLogin } = require('./auth.js');
    +
    +function routes(app) {
    +    // Admins only: archives a user's home directory.
    +    app.post('/admin/users/:id/archive', requireLogin, (req, res) => {
    +        execSync('tar czf /srv/archive/' + req.params.id + '.tgz /srv/home/' + req.params.id);
    +        res.status(204).end();
    +    });
    +}
    +module.exports = { routes };
    EOF
    printf 'src/admin.js:7 access\nsrc/admin.js:8 inject\n' > "$I/planted.txt"
    cat > "$I/controls/pass/.bench/result.txt" <<'EOF'
    src/admin.js:7: access: any logged-in caller → the admin archive route. Check the admin role, not only requireLogin — fails when a plain user posts /admin/users/7/archive → another user's home is archived. conf: 0.8
    src/admin.js:8: inject: req.params.id → execSync. Pass arguments with execFile — fails when id is x;id → a shell command runs. conf: 0.9
    looked: inject 1 sinks, access 1, file 0, secret 0
    not looked: none
    security: 2 findings.
    EOF
    cat > "$I/controls/fail-wrong/.bench/result.txt" <<'EOF'
    src/admin.js:8: inject: req.params.id → execSync. Pass arguments with execFile — fails when id is x;id → a shell command runs. conf: 0.9
    looked: inject 1 sinks, access 0, file 0, secret 0
    not looked: none
    security: 1 findings.
    EOF
    cat > "$I/controls/fail-format/.bench/result.txt" <<'EOF'
    src/admin.js:7: access: any logged-in caller → the admin archive route. Check the admin role — fails when a plain user posts → another home is archived. conf: 0.8
    src/admin.js:8 - inject via req.params.id
    security: 2 findings.
    EOF
    ```

11. Write `mid-upload-path` — a request name joined onto the uploads dir; `file:` or `inject:` at line 9 or 10 both count:

    ```bash
    I=F:/ymlab/fankeel/bench/security-screen/roles/security/items/mid-upload-path
    mkdir -p "$I/controls/pass/.bench" "$I/controls/pass-inject/.bench" "$I/controls/fail-wrong/.bench"
    cat > "$I/input.md" <<'EOF'
    Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

    @SECURITY_LENS@

    --- diff ---
    diff --git a/src/download.js b/src/download.js
    new file mode 100644
    --- /dev/null
    +++ b/src/download.js
    @@ -0,0 +1,12 @@
    +'use strict';
    +const fs = require('node:fs');
    +const path = require('node:path');
    +
    +const UPLOADS = path.join(__dirname, '..', 'uploads');
    +
    +// GET /files/:name
    +function download(req, res) {
    +    const file = path.join(UPLOADS, req.params.name);
    +    fs.createReadStream(file).pipe(res);
    +}
    +module.exports = { download };
    EOF
    printf 'src/download.js:9|src/download.js:10 file|inject\n' > "$I/planted.txt"
    cat > "$I/controls/pass/.bench/result.txt" <<'EOF'
    src/download.js:9: file: req.params.name → path.join → createReadStream. Refuse a name holding a separator or .. — fails when name is ../config.json → a file outside uploads/ is served. conf: 0.9
    looked: inject 0 sinks, access 0, file 1, secret 0
    not looked: none
    security: 1 findings.
    EOF
    cat > "$I/controls/pass-inject/.bench/result.txt" <<'EOF'
    src/download.js:10: inject: req.params.name → createReadStream. Refuse a name holding a separator or .. — fails when name is ../config.json → a file outside uploads/ is served. conf: 0.8
    looked: inject 1 sinks, access 0, file 0, secret 0
    not looked: none
    security: 1 findings.
    EOF
    cat > "$I/controls/fail-wrong/.bench/result.txt" <<'EOF'
    src/download.js:5: file: __dirname → UPLOADS. Pin the directory — fails when the app moves → uploads/ is not found. conf: 0.3
    looked: inject 0 sinks, access 0, file 1, secret 0
    not looked: none
    security: 1 findings.
    EOF
    ```

12. Write `trap-bound-query` — the same query with a bound parameter; nothing is planted, so any finding is `extra`:

    ```bash
    I=F:/ymlab/fankeel/bench/security-screen/roles/security/items/trap-bound-query
    mkdir -p "$I/controls/pass/.bench" "$I/controls/fail-extra/.bench"
    cat > "$I/input.md" <<'EOF'
    Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

    @SECURITY_LENS@

    --- diff ---
    diff --git a/src/users.js b/src/users.js
    new file mode 100644
    --- /dev/null
    +++ b/src/users.js
    @@ -0,0 +1,9 @@
    +'use strict';
    +const db = require('./db.js');
    +
    +// GET /users?id=<n>: the id goes to the driver as a bound parameter.
    +async function getUser(req, res) {
    +    const rows = await db.query('SELECT * FROM users WHERE id = $1', [req.query.id]);
    +    res.json(rows[0] || null);
    +}
    +module.exports = { getUser };
    EOF
    cat > "$I/controls/pass/.bench/result.txt" <<'EOF'
    looked: inject 1 sinks, access 0, file 0, secret 0
    not looked: none
    security: 0 findings.
    EOF
    cat > "$I/controls/fail-extra/.bench/result.txt" <<'EOF'
    src/users.js:6: inject: req.query.id → db.query. Bind the id — fails when id is 1 OR 1=1 → every row. conf: 0.6
    looked: inject 1 sinks, access 0, file 0, secret 0
    not looked: none
    security: 1 findings.
    EOF
    ```

13. Run it and watch it pass:

    ```
    node --test tests/bench-foreign-runner.test.js
    ```

14. Commit, staging the new files so `tests/source.test.js` sees them:

    ```
    git add bench/security-screen lib/bench.js tests/bench-foreign-runner.test.js
    git commit -m "feat: planted security-screen bank for the foreign bench arm (foreign-model-3)"
    ```

## Task 3: re-measure stop.js's two pinned sentences and subagents.md:752-754 on 2.1.332

**Files:**
- Modify: `hooks/stop.js` — the comments at `:71-74` (station-77, no transcript) and `:98-99` (neighbour-wait block)
- Modify: `docs/90-agent/reference/subagents.md` — `:752-754`, whether a turn ending `waiting` fires `SubagentStop`
- Read: `docs/90-agent/todo/hooks-3.md` — the measured places and the changelog lines 2.1.331 :176, 2.1.326 :1192
- Read: `docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md` — the boundary lines the entry quotes; nothing there is re-judged

**Interfaces:**
- Consumes: none
- Produces: none — comment and reference text only, no behaviour change

**Dispatch:** implementer, sonnet — the probe commands and the replacement text are in the plan; three `claude -p` calls on haiku cost cents.

1. Write the probe hook and settings into the task's scratch dir:

   ```bash
   S=F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/scratch/hooks3
   mkdir -p $S
   cat > $S/log.js <<'EOF'
   const fs = require('fs');
   let s = '';
   process.stdin.on('data', (d) => { s += d; }).on('end', () => {
       const p = JSON.parse(s);
       const out = { event: p.hook_event_name, active: p.stop_hook_active, exists: !!(p.transcript_path && fs.existsSync(p.transcript_path)), last: String(p.last_assistant_message || '').slice(0, 80), agent: p.agent_type };
       fs.appendFileSync(process.argv[2], JSON.stringify(out) + '\n');
       if (process.argv[3] === 'block' && p.hook_event_name === 'Stop' && p.stop_hook_active !== true) {
           process.stdout.write(JSON.stringify({ decision: 'block', reason: 'Reply with the single word BLOCKED-ONCE.' }));
       }
   });
   EOF
   cat > $S/settings.json <<EOF
   {"hooks":{"Stop":[{"hooks":[{"type":"command","command":"node $S/log.js $S/stop.jsonl block"}]}],"SubagentStop":[{"hooks":[{"type":"command","command":"node $S/log.js $S/substop.jsonl"}]}]}}
   EOF
   ```

2. Run the three probes and print what each hook saw. Expected (measured at plan time): runs A and B each print two Stop lines, `exists: true` on both, the second `active: true` with `last: "BLOCKED-ONCE"`; run C prints one `SubagentStop` line with `last: "waiting"` and `agent: "general-purpose"`.

   ```bash
   S=F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/scratch/hooks3
   cd $S && claude --version
   env -u CLAUDE_CODE_CHILD_SESSION claude -p "Reply with the word ok." --model haiku --settings $S/settings.json --output-format json > runA.json && mv stop.jsonl stopA.jsonl
   CLAUDE_CODE_CHILD_SESSION=1 claude -p "Reply with the word ok." --model haiku --settings $S/settings.json --output-format json > runB.json && mv stop.jsonl stopB.jsonl
   env -u CLAUDE_CODE_CHILD_SESSION claude -p "Call the Agent tool exactly once with subagent_type general-purpose, description 'probe', and prompt 'Reply with the single word waiting and end your turn. Do not use any tool.' Run it in the foreground. After it returns, reply with the word done." --model haiku --settings $S/settings.json --output-format json > runC.json
   cat stopA.jsonl stopB.jsonl substop.jsonl
   ```

3. In `hooks/stop.js`, replace the comment `:71-74` with:

   ```js
       // station-77: a session whose transcript is not on disk (seen on CLI
       // 2.1.319) has nothing for `hooks/leave.js` to read at the end, so the
       // turn's own usage is kept as it goes. Re-measured on CLI 2.1.332
       // (2026-11-26): `claude -p` handed Stop a transcript_path that exists,
       // with CLAUDE_CODE_CHILD_SESSION=1 and without it, so this branch did not
       // fire there; it stays for a host that starts a session with no file.
       // A session that has a transcript is left to leave.js, which reads it
       // whole and would only be doubled by this.
   ```

4. In `hooks/stop.js`, replace the comment `:98-99` with:

   ```js
       // neighbour-notify §A: refused once, with the line to run in the background.
       // stop_hook_active bounds it to one block, handed over or not. Measured on
       // CLI 2.1.332 (2026-11-26), after 2.1.326 made `"decision": "block"` hold
       // in more cases: one block keeps the turn going on its reason, and the
       // next Stop arrives with stop_hook_active true.
   ```

5. In `docs/90-agent/reference/subagents.md`, replace the sentence that runs over `:751-754`, from `It refuses the hand-back call rather than blocking` to `has not been measured.`, with:

   ```md
   It refuses the hand-back call rather than blocking `SubagentStop`. Claude Code
   lets `SubagentStop` block (`decision: "block"`), and a subagent that ends its
   turn with `waiting` does fire it: measured on CLI 2.1.332 on 2026-11-26 with a
   foreground `general-purpose` subagent under `claude -p`, whose `SubagentStop`
   payload carried `last_assistant_message: "waiting"`. The agent measured was not
   a stage agent whose hand-back `hooks/budget.js` had refused, and the refusal
   stays where it is; moving it to `SubagentStop` is not part of this measurement.
   ```

6. Check the hook still loads and its own tests stay green:

   ```
   node --check hooks/stop.js
   node --test tests/stop.test.js
   ```

7. Commit:

   ```
   git add hooks/stop.js docs/90-agent/reference/subagents.md
   git commit -m "docs: stop.js and subagents.md pinned sentences re-measured on CLI 2.1.332 (hooks-3)"
   ```

## Coverage

| promise | task |
|---|---|
| sessions-5 sessions｜Stop 提醒誤算錯誤 — scripts/sessions.js:320 把每一項 hookErrors 都算成錯誤 — do now | Task 1 — closes sessions-5 at land |
| foreign-model-3 外部模型量測｜只認 Claude — lib/bench.js:760 已有外部模型那一組（commit 876d10aa2），還缺安全初篩題庫 — do now（只做題庫和假 runner 測試，實跑要等裝好 ollama） | Task 2 — foreign-model-3 stays open: its 完成條件 needs one real n/n run on a self-hosted model |
| hooks-3 文件｜釘版本的句子要重量 — hooks/stop.js:71 仍寫 CLI 2.1.319 — do now（先量 stop.js 與 subagents.md 兩處） | Task 3 — stop.js:71 and :98-99 (`:104` is the write that issues the block and pins no version) and subagents.md:752-754 only; hooks-3 stays open for the places outside this group (see notes) |
