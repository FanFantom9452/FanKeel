---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# Workflow fan-out command length Implementation Plan

**Goal:** measure where a long `fanout.js write` Bash command dies, then let a fan-out go in parts under that length, and name the length when a cut input does arrive.
**Architecture:** The failure happens in the Bash tool before scripts/fanout.js runs, so no check in the writer can catch it. Task 1 measures the cut and puts it in lib/workflow-fanout.js as `MEASURED_MAX` and `PART_MAX`. Task 2 gives scripts/fanout.js an `add` verb that appends items to a pending file beside the handoffs, and a `write --pending` that writes the script from that file. A stdin that arrives cut gets a message naming the length. Task 2 also puts one sentence naming `add` and `--pending` in lib/children.js's `heldReason`, and Task 3 puts it in agents/fankeel-judge.md, agents/fankeel-brain.md and skills/fankeel-design/mockup.md; lib/render.js:721 is group C's, by the 共用介面 row `fanout.js add`.
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test`, `node:util` `parseArgs`; Git for Windows bash (`/usr/bin/bash`, as the failing calls name it).
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## What the transcripts already show

The plan writer read this session's transcripts
(`C:/Users/user/.claude/projects/F--ymlab-fankeel/bcdd05f8-6660-4e15-9002-a6b3fb8e316d/subagents/*.jsonl`).
Every Bash call to `fanout.js write ... --items - <<'EOF'` and what it returned:

| command chars | single quotes | result |
|---|---|---|
| 216 | 0 | ran (`workflow-survey-1.js`) |
| 3,188 | 2 | ran (`workflow-ask-4.js`) |
| 6,753 | 0 | ran (`workflow-ask-1.js`) |
| 6,969 | 2 | ran (`workflow-ask-2.js`) |
| 7,129 | 2 | ran (`workflow-ask-3.js`) |
| 13,478 | 47 | `/usr/bin/bash: -c: line 26: unexpected EOF while looking for matching` |
| 17,375 | 39 | same, line 32 |
| 17,796 | 34 | same, line 7 |
| 17,886 | 2 | same, line 2 |
| 21,358 | 2 | same, line 2 |
| 22,072 | 3 | same, line 2 |
| 41,628 | 6 | `ENAMETOOLONG: name too long, uv_spawn` |

So the cut sits between 7,129 and 13,478 characters. It is length, not
quoting: 17,886 and 21,358 carry only the heredoc's own two quotes. Above
32,767 (the Windows command-line limit) the spawn itself fails. The written
scripts run to 9,678 bytes (`workflow-ask-1.js`), and 19,453 bytes for one
written from a file, so the script length is not what fails.

## Global Constraints

- `'use strict';` first in every file; 4-space indent; single quotes in JS (scripts/fanout.js, lib/workflow-fanout.js as they stand).
- No dependencies: package.json has none and none are added. Node built-ins only, `node:`-prefixed.
- Tests: `node:test` with `node:assert/strict`. Scratch directories come from `tests/tmp.js` (`require('./tmp.js')(prefix)`), never `os.tmpdir()` directly.
- Paths a script prints are forward-slashed (`.replace(/\\/g, '/')`, scripts/fanout.js:56).
- Exit codes: 0 done, 2 refused with one `fanout: ...` line (scripts/fanout.js:36-67).
- The existing messages stay word for word. tests/workflow-fanout.test.js:67-69 matches `/no model[^\n]*r2/`, `/inflight/`, `/no items/`; tests/fanout-agents.test.js:56 matches `/--inflight is required/`; :48 matches `/no model/`.
- Run only your own test file: `node --test tests/fanout-length.test.js tests/workflow-fanout.test.js tests/fanout-agents.test.js`. The parent runs `node scripts/suite.js --fast` before committing the group.
- Agents run the released copy (`F:/ymlab/fankeel-dist/scripts/fanout.js` in every failing call), so the change reaches them only after land's release step.
- Commit style: `feat: <what>` / `fix: <what>` (git log of scripts/fanout.js).

## Risks

- The Bash tool may cut at a different length than a raw `bash -c` spawn, because the harness wraps the command (snapshot, `eval`) — Task 1 — the Bash-tool calls in Step 3 set `MEASURED_MAX`. The `spawnSync` probe only shows which layer cuts.
- Single quotes may cost more than one character under the harness's quoting (the failures at 13,478–17,796 carry 34–47 quotes) — Task 1 — Step 4 runs a quote-heavy call just under the found cut.
- Until a rule line names `add`, agents keep sending one long heredoc and Task 2 goes unused. Four of the five lines are E's — Tasks 2 and 3 — and `partsRule` in each test pins them to `PART_MAX`; lib/render.js:721 `fanoutCommand` is group C's, which takes the sentence by the 共用介面 row `fanout.js add`.
- The new sentence could push an injected text past a size test — Task 3 — its Step 4 runs tests/prose-brief.test.js and tests/brief-build-rules.test.js; none of the four files is printed into a brief.
- Pulling the validation out of `fanoutScript` could change which message a doubly-bad input gets — Task 1 — Step 6 runs tests/workflow-fanout.test.js unchanged.

## Task 1: Measure the cut and name it in lib/workflow-fanout.js

**Files:**
- Modify: `lib/workflow-fanout.js` — `MEASURED_MAX`, `PART_MAX`, `tooLongHint`, `checkItems` pulled out of `fanoutScript`
- Test: `tests/fanout-length.test.js`

**Interfaces:**
- Consumes: none
- Produces: from `lib/workflow-fanout.js`: `MEASURED_MAX: number` (the longest Bash-tool command measured to run, in characters), `PART_MAX: number` (the longest items text one `add` call should carry), `tooLongHint(chars: number) → string`, `checkItems(items: unknown) → void` (throws `Error` with the same words `fanoutScript` threw)

**Components:** none

**Dispatch:** implementer, opus — the cut is read off live Bash-tool calls, and whether raw bash and the tool agree has to be judged before the constants are set, not transcribed.

1. Write the failing test. Create `tests/fanout-length.test.js` with:

In `tests/fanout-length.test.js`, the whole file for now:

```js
'use strict';

// fanout-length (2026-11-29 todo-patrol §6): a fan-out piped to
// scripts/fanout.js as one Bash heredoc dies in the shell, before the script
// runs, once the command passes a length. lib/workflow-fanout.js names that
// length; scripts/fanout.js takes the items in parts under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const { MEASURED_MAX, PART_MAX, tooLongHint, checkItems } = require('../lib/workflow-fanout.js');

test('PART_MAX leaves at least 400 characters of command line under the measured cut', () => {
    assert.ok(Number.isInteger(MEASURED_MAX) && MEASURED_MAX > 0, 'MEASURED_MAX ' + MEASURED_MAX);
    assert.ok(Number.isInteger(PART_MAX) && PART_MAX + 400 <= MEASURED_MAX, PART_MAX + ' + 400 > ' + MEASURED_MAX);
});

test('the hint names the cut, what was read, and the two commands that get around it', () => {
    const h = tooLongHint(13478);
    assert.match(h, new RegExp('over ' + MEASURED_MAX + ' characters'));
    assert.match(h, /read 13478/);
    assert.match(h, new RegExp('at most ' + PART_MAX + ' characters'));
    assert.match(h, /`fanout\.js add`/);
    assert.match(h, /`fanout\.js write --pending`/);
});

test('checkItems refuses what fanoutScript refuses, in the same words', () => {
    assert.throws(() => checkItems([]), /no items/);
    assert.throws(() => checkItems('x'), /no items/);
    assert.throws(() => checkItems([{ label: 'a', prompt: 'p', agentType: 'x' }]), /no model[^\n]*a/);
    assert.throws(() => checkItems([{ label: 'b', model: 'sonnet' }]), /no prompt or agentType on b/);
    assert.doesNotThrow(() => checkItems([{ label: 'c', prompt: 'p', agentType: 'x', model: 'sonnet' }]));
});

// The probe: the longest `bash -c` heredoc command that still reaches node
// whole. Off unless FANKEEL_PROBE_BASH names a bash; it prints its numbers.
function probeCommand(n) {
    const node = process.execPath.replace(/\\/g, '/');
    const head = '"' + node + '" -e "let s=0;process.stdin.on(\'data\',(d)=>{s+=d.length}).on(\'end\',()=>process.stdout.write(String(s)))" <<\'EOF\'\n';
    const tail = 'EOF\n';
    const room = Math.max(0, n - head.length - tail.length);
    const whole = Math.floor(room / 100);
    const rest = room % 100;
    const body = ('x'.repeat(99) + '\n').repeat(whole) + (rest ? 'x'.repeat(rest - 1) + '\n' : '');
    return { cmd: head + body + tail, body: body.length };
}

test('probe: the longest bash -c heredoc command that reaches node whole', { skip: !process.env.FANKEEL_PROBE_BASH }, () => {
    const bash = process.env.FANKEEL_PROBE_BASH;
    const runs = (n) => {
        const c = probeCommand(n);
        const r = spawnSync(bash, ['-c', c.cmd], { encoding: 'utf8' });
        return r.status === 0 && r.stdout.trim() === String(c.body);
    };
    assert.ok(runs(2000), 'a 2,000-character command must run under ' + bash);
    let lo = 2000;
    let hi = 30000;
    if (runs(hi)) {
        console.log('probe: ' + bash + ' ran ' + hi + ' characters whole');
        return;
    }
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (runs(mid)) lo = mid;
        else hi = mid;
    }
    console.log('probe: ' + bash + ' runs ' + lo + ' characters, fails at ' + hi);
});
```

2. Run it and watch it fail:

```
node --test tests/fanout-length.test.js
```

Expected: the first three tests fail. `MEASURED_MAX` is `undefined`, and `checkItems is not a function`.

3. Measure the raw-bash cut with the probe, under both bash files Git for Windows ships:

```
FANKEEL_PROBE_BASH="C:/Program Files/Git/usr/bin/bash.exe" node --test --test-name-pattern=probe tests/fanout-length.test.js
FANKEEL_PROBE_BASH="C:/Program Files/Git/bin/bash.exe" node --test --test-name-pattern=probe tests/fanout-length.test.js
```

Write down both `probe:` lines. `ran 30000 characters whole` means raw bash does not cut, and the cut is the Bash tool's own wrapping.

4. Measure through the Bash tool itself; this number sets `MEASURED_MAX`. Each call is one Bash tool call, typed out, in this shape. The first line is the counter; then K lines of exactly 99 `x`; then `EOF`:

```
node -e "let s=0;process.stdin.on('data',(d)=>{s+=d.length}).on('end',()=>process.stdout.write(String(s)))" <<'EOF'
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
EOF
```

The command length is about 105 + 100·K. A call that runs prints the body length (100·K). One that is cut prints `unexpected EOF while looking for matching`. Start at K = 74 (about 7,500), then K = 82 (8,300), then halve the gap between the last pass and the first failure until it is under 100 characters. Then run one call 200 characters under the last pass, with every tenth `x` replaced by `'`. If it fails, each single quote costs more than one character. Write `quotes: <n> extra each` from the pass/fail pair at the shorter length that runs.

5. Write the minimal implementation. Replace `lib/workflow-fanout.js` with the version below. Set `MEASURED_MAX` to the longest command length that ran in Step 4. If that is not 8,191, change the literal, and the measurement lines in the comment, to what you measured. `PART_MAX` stays 6000 unless `MEASURED_MAX` is under 6,400; then it is `MEASURED_MAX - 400`, rounded down to a hundred. If Step 4 found quotes cost extra, the hint's last clause gives that count.

In `lib/workflow-fanout.js`, the whole file:

```js
'use strict';

// dispatch.workflow (docs/99-archive/2026-11-16-dispatch-workflow-design.md §3,
// which named it lib/fanout.js before that name turned out to be the git-walk
// worker lib/tracked.js spawns): the reader fan-out a stage agent or a judge
// would have sent as Agent calls, written as the text of a Workflow script for
// the session holding the Workflow tool to open by `scriptPath`, the shape
// lib/plantasks.js's `workflowScript` gives a build group. The host takes no
// concurrency per call (its own cap is min(16, CPU - 2)), so the script cuts
// the items into batches of `inflight` and awaits each batch whole.

// fanout-length (2026-11-29 todo-patrol §6): the items reach scripts/fanout.js
// as one Bash heredoc, and the Bash tool cuts a long command before the script
// runs. In task-20261129T020731 every `fanout.js write` call up to 7,129
// characters ran, six from 13,478 to 22,072 died with "unexpected EOF while
// looking for matching", and one of 41,628 with ENAMETOOLONG (Windows' 32,767
// limit). Measured 2026-11-29 through the Bash tool: 8,191 ran, 8,192 cut;
// raw `bash -c` from node: see the probe in tests/fanout-length.test.js.
// PART_MAX leaves room under the cut for the command line in front of the
// items, so each `fanout.js add` call stays whole.
const MEASURED_MAX = 8191;
const PART_MAX = 6000;

function tooLongHint(chars) {
    return 'a Bash command over ' + MEASURED_MAX + ' characters is cut before fanout.js reads it (this one read ' + chars
        + '); send the items in parts of at most ' + PART_MAX + ' characters with `fanout.js add`, then `fanout.js write --pending`';
}

// The body of every generated script: a function here so a test can run it
// under a stub `agent`, carried into the script by `toString()`, so it closes
// over nothing. Plain Promise.all, because `agent` is the one host global this
// repository has run a script with. A failed or empty agent is `result: null`,
// never dropped, and `log`, where the host has one, names which.
async function fanRun(ITEMS, SIZE, agent, log) {
    const out = [];
    for (let at = 0; at < ITEMS.length; at += SIZE) {
        const batch = ITEMS.slice(at, at + SIZE);
        const got = await Promise.all(batch.map(async (it) => {
            const opts = Object.assign({ label: it.label, phase: it.phase, agentType: it.agentType, model: it.model }, it.effort ? { effort: it.effort } : {});
            try {
                const r = await agent(it.prompt, opts);
                return r == null ? null : r;
            } catch (e) {
                return null;
            }
        }));
        batch.forEach((it, i) => out.push({ label: it.label, result: got[i] }));
    }
    const lost = out.filter((r) => r.result === null).map((r) => r.label);
    if (lost.length && log) log('no result from: ' + lost.join(', '));
    return out;
}

const labelOf = (it, i) => (it && typeof it.label === 'string' && it.label) || '#' + (i + 1);

// The rules every fan-out item meets, whichever form it is written in: an
// array, every item a prompt, an agentType and a model.
function checkItems(items) {
    if (!Array.isArray(items) || !items.length) throw new Error('fanout: no items — give a JSON array of { label, prompt, agentType, model }');
    const unnamed = items.map((it, i) => (it && it.model ? null : labelOf(it, i))).filter(Boolean);
    if (unnamed.length) throw new Error('fanout: no model on ' + unnamed.join(', ') + ': a Workflow agent that names none inherits the session\'s');
    const bare = items.map((it, i) => (typeof it.prompt === 'string' && it.prompt && typeof it.agentType === 'string' && it.agentType ? null : labelOf(it, i))).filter(Boolean);
    if (bare.length) throw new Error('fanout: no prompt or agentType on ' + bare.join(', '));
}

// `items` is `[{ label, prompt, agentType, model, effort? }]`. Every item names
// its model for the reason workflowScript refuses a task without one: a
// Workflow agent that names none inherits the main session's. The meta line
// is JSON because the host reads it as a pure literal.
function fanoutScript(items, opts) {
    const o = opts || {};
    checkItems(items);
    const size = o.inflight === 'unlimited' || o.inflight === Infinity ? Infinity : Number(o.inflight);
    if (size !== Infinity && !(Number.isInteger(size) && size >= 1)) throw new Error('fanout: inflight is a whole number from 1, or unlimited, got ' + o.inflight);
    const phase = o.phase || 'Read';
    const list = items.map((it, i) => Object.assign({ label: labelOf(it, i), prompt: it.prompt, agentType: it.agentType, model: String(it.model), phase }, it.effort ? { effort: String(it.effort) } : {}));
    const meta = { name: o.name || 'fankeel-fanout', description: o.description || 'fan-out of ' + list.length + ' agents', phases: [{ title: phase }] };
    return [
        'export const meta = ' + JSON.stringify(meta) + ';',
        '',
        'const ITEMS = ' + JSON.stringify(list, null, 2) + ';',
        'const SIZE = ' + (size === Infinity ? 'Infinity' : String(size)) + ';',
        '',
        'return await (' + fanRun.toString() + ')(ITEMS, SIZE, agent, typeof log === \'function\' ? log : null);',
        '',
    ].join('\n');
}

module.exports = { fanoutScript, fanRun, checkItems, tooLongHint, MEASURED_MAX, PART_MAX };
```

6. Run it and watch it pass, the old fan-out tests with it:

```
node --test tests/fanout-length.test.js tests/workflow-fanout.test.js tests/fanout-agents.test.js
```

Expected: every test passes; the probe is skipped.

7. Commit, with the Step 3 and Step 4 numbers in the body:

```
git add lib/workflow-fanout.js tests/fanout-length.test.js
git commit -m "feat: measured fan-out command cut, MEASURED_MAX and PART_MAX" -m "raw bash: <the two probe lines>. Bash tool: <last pass> ran, <first fail> cut; quotes: <n> extra each."
```

## Task 2: fanout.js takes the items in parts

**Files:**
- Modify: `scripts/fanout.js` — `add` verb, `write --pending`, cut-stdin message naming the length
- Read: `lib/workflow-fanout.js` — `checkItems`, `tooLongHint`, `PART_MAX` (Task 1)
- Read: `lib/handoff.js` — `dirFor`
- Read: `lib/registry.js` — `resolveRoot`, `rootFor`, `readSession`
- Modify: `lib/children.js` — `heldReason` (:58, its return at :65) gains the parts sentence; `PART_MAX` required from lib/workflow-fanout.js
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/fanout-length.test.js`

**Interfaces:**
- Consumes: `checkItems(items: unknown) → void`, `tooLongHint(chars: number) → string`, `PART_MAX: number` from `lib/workflow-fanout.js` (Task 1)
- Produces: `node scripts/fanout.js add --session <id> --stage <stage> --items <file|-> [--root <dir>]` appends one item or an array to `<task dir>/fanout-<stage>-pending.json` and prints `pending: <path> — <n> items`. `node scripts/fanout.js write [--agents] --session <id> --stage <stage> [--inflight <n|unlimited>] --pending` writes the script (or the `--agents` JSON) from that file, prints the same `workflow:` / `fanout:` line as `--items` does, and leaves the pending file `[]`. `main(argv: string[], stdin: () => string) → { text: string, code: 0 | 2 }` keeps its shape. `heldReason(list) → string` keeps its signature; its text ends with the parts sentence, which Task 3 copies word for word: ``Past <PART_MAX> characters of items, a Bash command is cut before fanout.js reads it: send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part, then the same `write` with `--pending` in place of `--items -`.``

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to the end of the test file:

In `tests/fanout-length.test.js`, after the probe test, add:

```js
const fs = require('node:fs');
const path = require('node:path');
const { main } = require('../scripts/fanout.js');
const { dirFor } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const READER = 'fankeel:fankeel-reader';
const SID = 'aaaaaaaa-0000-4000-8000-0000000000e6';
const item = (n) => ({ label: 'r' + n, prompt: 'read ' + n, agentType: READER, model: 'sonnet' });

function registryRoot() {
    const root = tmp('fankeel-fanout-length-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const data = { task: 't', stage: 'ask', active: true, started: '2026-11-29T02:07:31.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    return { root, dir: dirFor(registry.resolveRoot(root), data) };
}

test('add appends in parts, and write --pending writes every item in order and empties the list', () => {
    const { root, dir } = registryRoot();
    const add = ['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root];
    const one = main(add, () => JSON.stringify([item(1), item(2)]));
    const two = main(add, () => JSON.stringify(item(3)));
    assert.deepEqual([one.code, two.code], [0, 0]);
    const pending = dir + '/fanout-ask-pending.json';
    assert.equal(one.text, 'pending: ' + pending + ' — 2 items');
    assert.equal(two.text, 'pending: ' + pending + ' — 3 items');
    const out = main(['write', '--session', SID, '--stage', 'ask', '--inflight', '19', '--pending', '--root', root], () => '');
    assert.equal(out.code, 0);
    assert.equal(out.text, 'workflow: ' + dir + '/workflow-ask-1.js');
    const script = fs.readFileSync(dir + '/workflow-ask-1.js', 'utf8');
    const at = ['r1', 'r2', 'r3'].map((l) => script.indexOf('"label": "' + l + '"'));
    assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2], 'labels in order: ' + at.join(', '));
    assert.deepEqual(JSON.parse(fs.readFileSync(pending, 'utf8')), []);
});

test('write --agents --pending writes the items file from the parts', () => {
    const { root, dir } = registryRoot();
    main(['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root], () => JSON.stringify([item(1), item(2)]));
    const out = main(['write', '--agents', '--session', SID, '--stage', 'ask', '--pending', '--root', root], () => '');
    assert.equal(out.code, 0);
    assert.equal(out.text, 'fanout: ' + dir + '/fanout-ask-1.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-ask-1.json', 'utf8')), [item(1), item(2)]);
});

test('add refuses an item with no model and leaves the pending list as it was', () => {
    const { root, dir } = registryRoot();
    const add = ['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root];
    main(add, () => JSON.stringify(item(1)));
    const bad = main(add, () => JSON.stringify({ label: 'x', prompt: 'p', agentType: READER }));
    assert.equal(bad.code, 2);
    assert.match(bad.text, /no model[^\n]*x/);
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-ask-pending.json', 'utf8')), [item(1)]);
});

test('write --pending with nothing added, and --items with --pending, are refused', () => {
    const { root } = registryRoot();
    const base = ['write', '--session', SID, '--stage', 'ask', '--inflight', '3', '--root', root];
    const none = main(base.concat(['--pending']), () => '');
    assert.equal(none.code, 2);
    assert.match(none.text, /nothing pending for stage ask/);
    const both = main(base.concat(['--pending', '--items', '-']), () => '[]');
    assert.equal(both.code, 2);
    assert.match(both.text, /--items and --pending are one or the other/);
    const addPending = main(['add', '--session', SID, '--stage', 'ask', '--pending', '--root', root], () => '');
    assert.equal(addPending.code, 2);
});

test('a stdin cut mid-JSON names the length it read and the way around the cut', () => {
    const { root } = registryRoot();
    const cut = JSON.stringify([item(1), item(2)]).slice(0, 40);
    const out = main(['write', '--session', SID, '--stage', 'ask', '--inflight', '3', '--items', '-', '--root', root], () => cut);
    assert.equal(out.code, 2);
    assert.match(out.text, /^fanout: --items is not a readable JSON array: /);
    assert.match(out.text, /this one read 40\)/);
    assert.match(out.text, /`fanout\.js add`/);
});
```

In `tests/fanout-length.test.js`, after the cut-stdin test, add:

```js
// lib/children.js's held hand-back names the fan-out command, so it also
// sends a long list in parts. tests/fanout-rules.test.js pins the same
// sentence in the agent and skill files (Task 3).
const { heldReason } = require('../lib/children.js');

const partsRule = (n) => 'Past ' + n + ' characters of items, a Bash command is cut before fanout.js reads it:'
    + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
    + ' then the same `write` with `--pending` in place of `--items -`.';

test('the held hand-back sends a fan-out past PART_MAX in parts', () => {
    const r = heldReason([{ agentId: 'c1', subagentType: READER }]);
    assert.ok(r.includes(partsRule(PART_MAX)), r);
});
```

2. Run it and watch it fail:

```
node --test tests/fanout-length.test.js
```

Expected: the six new tests fail. `add` prints the usage line, `--pending` is an unknown option, and the held hand-back lacks the parts sentence.

3. Write the minimal implementation. Replace `scripts/fanout.js` with the version below.

In `scripts/fanout.js`, the whole file:

```js
#!/usr/bin/env node
'use strict';

// dispatch.workflow (docs/99-archive/2026-11-16-dispatch-workflow-design.md §3):
// a stage agent or a judge holds no Workflow tool, so it pipes the fan-out it
// would have sent as Agent calls here. This writes the script beside the
// task's handoffs and prints the line its report carries; scripts/await.js
// reads that line back (`workflowOf`, lib/handoff.js) for the controller.
//
// cache-3 (task-20261118T155556 design): `--agents` writes the items alone,
// as JSON, for a stage agent that would otherwise wait on its own subagents
// and be woken once per child. Its report carries `fanout: <path>`
// (`fanoutOf`, lib/handoff.js); scripts/await.js prints one Agent call per
// item for the controller and brings every result back at once.
//
// fanout-length (2026-11-29 todo-patrol §6): a Bash command over MEASURED_MAX
// (lib/workflow-fanout.js) is cut before this script runs, so a long list goes
// in parts. Each `add` appends to fanout-<stage>-pending.json beside the
// handoffs; `write --pending` takes the whole list from there and empties it.
//
//   node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> (--items <file|-> | --pending) [--root <dir>]
//   node scripts/fanout.js write --agents --session <id> --stage <stage> (--items <file|-> | --pending) [--root <dir>]
//   node scripts/fanout.js add --session <id> --stage <stage> --items <file|-> [--root <dir>]

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { fanoutScript, checkItems, tooLongHint } = require('../lib/workflow-fanout.js');

const USAGE = 'usage: fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> | fanout.js write --agents --session <id> --stage <stage> --items <file|-> | fanout.js add --session <id> --stage <stage> --items <file|-> (then write --pending in place of --items)';

function main(argv, stdin) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
            session: { type: 'string' }, stage: { type: 'string' }, inflight: { type: 'string' }, items: { type: 'string' }, root: { type: 'string' },
            agents: { type: 'boolean' }, pending: { type: 'boolean' },
        } });
    } catch (e) {
        return { text: 'fanout: ' + e.message + '. ' + USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    const verb = positionals[0];
    if (verb !== 'write' && verb !== 'add') return { text: 'fanout: ' + USAGE, code: 2 };
    if (verb === 'add' && values.pending) return { text: 'fanout: add takes --items, not --pending. ' + USAGE, code: 2 };
    if (values.items && values.pending) return { text: 'fanout: --items and --pending are one or the other. ' + USAGE, code: 2 };
    const need = verb === 'add' || values.agents ? ['session', 'stage'] : ['session', 'stage', 'inflight'];
    if (!values.pending) need.push('items');
    for (const k of need) {
        if (!values[k]) return { text: 'fanout: --' + k + ' is required. ' + USAGE, code: 2 };
    }
    if (!/^[a-z]+$/.test(values.stage)) return { text: 'fanout: --stage is one lower-case word, got ' + values.stage, code: 2 };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd(), session: values.session });
    const mine = registry.readSession(root, values.session);
    const dir = mine ? dirFor(root, mine) : null;
    if (!dir) return { text: 'fanout: no task with a readable start for session ' + values.session + ' under ' + root, code: 2 };
    const pendingFile = path.join(dir, 'fanout-' + values.stage + '-pending.json').replace(/\\/g, '/');
    let items;
    if (values.pending) {
        const got = readPending(pendingFile);
        if (got.error) return { text: got.error, code: 2 };
        if (!got.items.length) return { text: 'fanout: nothing pending for stage ' + values.stage + ' — add the items first with fanout.js add', code: 2 };
        items = got.items;
    } else {
        const got = readItems(values.items, stdin);
        if (got.error) return { text: got.error, code: 2 };
        items = got.items;
    }
    if (verb === 'add') return addPending(dir, pendingFile, items);
    const out = values.agents ? writeAgents(dir, values.stage, items) : writeScript(dir, values, items);
    if (out.code === 0 && values.pending) fs.writeFileSync(pendingFile, '[]\n');
    return out;
}

// The items as JSON, from a file or stdin. A stdin that does not parse may be
// one the Bash tool cut, so its message names the length it read.
function readItems(from, stdin) {
    let raw;
    try {
        raw = from === '-' ? stdin() : fs.readFileSync(from, 'utf8');
    } catch (e) {
        return { error: 'fanout: --items is not a readable JSON array: ' + e.message };
    }
    try {
        return { items: JSON.parse(raw) };
    } catch (e) {
        return { error: 'fanout: --items is not a readable JSON array: ' + e.message + (from === '-' ? '; ' + tooLongHint(raw.length) : '') };
    }
}

// The list `add` has built so far: none yet is an empty list, a file that
// does not parse is refused rather than written over.
function readPending(file) {
    let raw;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return { items: [] };
        return { error: 'fanout: cannot read ' + file + ': ' + e.message };
    }
    try {
        const got = JSON.parse(raw);
        if (Array.isArray(got)) return { items: got };
    } catch (e) {
        // falls through to the refusal below
    }
    return { error: 'fanout: ' + file + ' is not a JSON array — write it as [] to start over' };
}

// One item or an array of them, checked by the same rules the script form
// applies, appended to the stage's pending list.
function addPending(dir, file, items) {
    const part = Array.isArray(items) ? items : [items];
    try {
        checkItems(part);
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    const got = readPending(file);
    if (got.error) return { text: got.error, code: 2 };
    const all = got.items.concat(part);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
    return { text: 'pending: ' + file + ' — ' + all.length + ' items', code: 0 };
}

function writeScript(dir, values, items) {
    const inflight = values.inflight === 'unlimited' ? 'unlimited' : Number(values.inflight);
    const fileOf = (n) => path.join(dir, 'workflow-' + values.stage + '-' + n + '.js').replace(/\\/g, '/');
    let n = 1;
    while (fs.existsSync(fileOf(n))) n++;
    let script;
    try {
        script = fanoutScript(items, {
            name: 'fankeel-' + values.stage + '-fanout-' + n,
            description: values.stage + ' fan-out: ' + (Array.isArray(items) ? items.length : 0) + ' agents',
            inflight,
        });
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fileOf(n), script);
    return { text: 'workflow: ' + fileOf(n), code: 0 };
}

// The items as given, checked by the rules the script form applies — an
// array, every item a prompt, an agentType and a model — and numbered the
// same way, so two hand-overs in one stage never share a file.
function writeAgents(dir, stage, items) {
    try {
        checkItems(items);
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    const fileOf = (n) => path.join(dir, 'fanout-' + stage + '-' + n + '.json').replace(/\\/g, '/');
    let n = 1;
    while (fs.existsSync(fileOf(n))) n++;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fileOf(n), JSON.stringify(items, null, 2) + '\n');
    return { text: 'fanout: ' + fileOf(n), code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2), () => fs.readFileSync(0, 'utf8'));
    process.stdout.write(r.text + '\n');
    process.exit(r.code);
}

module.exports = { main };
```

In `lib/children.js`, after `const { sessionDirOf } = require('./usage.js');` (line 19), add the line below; lib/workflow-fanout.js requires nothing, so it makes no cycle:

```js
const { PART_MAX } = require('./workflow-fanout.js');
```

In `lib/children.js`, in `heldReason`, this last line of the return (line 65) is what is there now:

```js
        + ' with its `fanout:` line last in your report: the controller sends it and brings every result back at once.';
```

In `lib/children.js`, replace it with:

```js
        + ' with its `fanout:` line last in your report: the controller sends it and brings every result back at once.'
        + ' Past ' + PART_MAX + ' characters of items, a Bash command is cut before fanout.js reads it:'
        + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
        + ' then the same `write` with `--pending` in place of `--items -`.';
```

4. Run it and watch it pass:

```
node --test tests/fanout-length.test.js tests/workflow-fanout.test.js tests/fanout-agents.test.js tests/handback.test.js
```

Expected: every test passes. tests/fanout-agents.test.js:56 still sees `--inflight is required`, because `need` keeps the order session, stage, inflight, items. tests/fanout-agents.test.js:85 and tests/handback.test.js:96 still match `heldReason`, whose earlier sentences stay.

5. Check the real command end to end through the Bash tool. Two `add` calls, each under `PART_MAX`, then one `write --pending`. Use the session id your brief names:

```
node scripts/fanout.js add --session <id> --stage probe --items - <<'EOF'
[{"label":"a","prompt":"say a","agentType":"fankeel:fankeel-reader","model":"haiku"}]
EOF
node scripts/fanout.js add --session <id> --stage probe --items - <<'EOF'
{"label":"b","prompt":"say b","agentType":"fankeel:fankeel-reader","model":"haiku"}
EOF
node scripts/fanout.js write --session <id> --stage probe --inflight 2 --pending
```

Expected: `pending: <dir>/fanout-probe-pending.json — 1 items`, then `— 2 items`, then `workflow: <dir>/workflow-probe-1.js`. The files sit under `.fankeel/build/`, which land removes.

6. Commit:

```
git add scripts/fanout.js lib/children.js tests/fanout-length.test.js
git commit -m "feat: fanout.js add and write --pending, cut stdin names the length"
```

## Task 3: The three rule files send a long fan-out in parts

**Files:**
- Modify: `agents/fankeel-judge.md` — the `workflow: on` paragraph of `## Reading` step 1 (line 59)
- Modify: `agents/fankeel-brain.md` — the fan-out paragraph of `## Return` (line 221)
- Modify: `skills/fankeel-design/mockup.md` — the `dispatch.workflow: true` paragraph (line 56)
- Read: `lib/workflow-fanout.js` — `PART_MAX` (Task 1)
- Test: `tests/fanout-rules.test.js` (new; not yet in E's owns, see the notes file)

**Interfaces:**
- Consumes: `PART_MAX: number` from `lib/workflow-fanout.js` (Task 1); `fanout.js add --session <id> --stage <stage> --items -` and `write … --pending` (Task 2); the parts sentence `heldReason` carries (Task 2)
- Produces: none — three prose lines, each the parts sentence of Task 2 word for word with whitespace folded

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries every edit word for word; transcription plus tests.

1. Write the failing test.

In `tests/fanout-rules.test.js`, the whole file:

```js
'use strict';

// fanout-length (2026-11-29 todo-patrol §6): the files that teach an agent
// the fan-out command each carry one sentence that sends a long list in
// parts, so the agent never pipes one heredoc the Bash tool cuts. The number
// is PART_MAX, so a changed constant fails here until the prose says the same.
// lib/children.js's heldReason is pinned in tests/fanout-length.test.js;
// lib/render.js:721 (`fanoutCommand`) is group C's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { PART_MAX } = require('../lib/workflow-fanout.js');

const partsRule = (n) => 'Past ' + n + ' characters of items, a Bash command is cut before fanout.js reads it:'
    + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
    + ' then the same `write` with `--pending` in place of `--items -`.';
const flatOf = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

for (const rel of ['agents/fankeel-judge.md', 'agents/fankeel-brain.md', 'skills/fankeel-design/mockup.md']) {
    test(rel + ' sends a fan-out past PART_MAX in parts', () => {
        assert.ok(flatOf(rel).includes(partsRule(PART_MAX)), rel + ' lacks: ' + partsRule(PART_MAX));
    });
}
```

2. Run it and watch it fail:

```
node --test tests/fanout-rules.test.js
```

Expected: the three tests fail, each naming the sentence its file lacks.

3. Write the edits. Where Task 1 left `PART_MAX` at something other than 6000, write that number in place of `6000` in all three files.

In `agents/fankeel-judge.md`, these three lines (58–60) are what is there now:

```markdown
   heredoc to the command that brief line names (`node <plugin>/scripts/fanout.js
   write … --items -`), and return the one line it prints, `workflow: <path>`,
   and nothing else. The controller runs the script and messages you once,
```

In `agents/fankeel-judge.md`, replace them with:

```markdown
   heredoc to the command that brief line names (`node <plugin>/scripts/fanout.js
   write … --items -`), and return the one line it prints, `workflow: <path>`,
   and nothing else. Past 6000 characters of items, a Bash command is cut
   before fanout.js reads it: send them in parts, `fanout.js add --session <id>
   --stage <stage> --items -` once per part, then the same `write` with
   `--pending` in place of `--items -`. The controller runs the script and messages you once,
```

In `agents/fankeel-brain.md`, these two lines (222–223) are what is there now:

```markdown
put the `fanout: <path>` line it prints last in your report, write the report
and return its path. The controller sends every item at once, each agent
```

In `agents/fankeel-brain.md`, replace them with:

```markdown
put the `fanout: <path>` line it prints last in your report, write the report
and return its path. Past 6000 characters of items, a Bash command is cut
before fanout.js reads it: send them in parts, `fanout.js add --session <id>
--stage <stage> --items -` once per part, then the same `write` with
`--pending` in place of `--items -`. The controller sends every item at once, each agent
```

In `skills/fankeel-design/mockup.md`, these two lines (56–57) are what is there now:

```markdown
write --session <id> --stage design --inflight <dispatch.inflight> --items -`, then `Workflow({ scriptPath })`. Otherwise
the Agent dispatch stands.
```

In `skills/fankeel-design/mockup.md`, replace them with:

```markdown
write --session <id> --stage design --inflight <dispatch.inflight> --items -`, then `Workflow({ scriptPath })`.
Past 6000 characters of items, a Bash command is cut before fanout.js reads
it: send them in parts, `fanout.js add --session <id> --stage <stage>
--items -` once per part, then the same `write` with `--pending` in place of
`--items -`. Otherwise the Agent dispatch stands.
```

4. Run it and watch it pass, with every test that reads these three files:

```
node --test tests/fanout-rules.test.js tests/fanout-agents.test.js tests/agents.test.js tests/skills.test.js tests/design-guide.test.js tests/design-rules.test.js tests/design-rules-contrary.test.js tests/prose-brief.test.js tests/brief-build-rules.test.js
```

Expected: every test passes. tests/fanout-agents.test.js:74 still finds the `write --agents … --items -` command, which stays. tests/prose-brief.test.js:101 (brain brief under 10,000) and tests/brief-build-rules.test.js:67 (bare build brief at most 9000) do not move, because no brief prints these files. If one fails on size, shorten the sentence in all four places (these three, `heldReason`) and in both `partsRule` copies together; do not raise the limit.

5. Commit:

```
git add agents/fankeel-judge.md agents/fankeel-brain.md skills/fankeel-design/mockup.md tests/fanout-rules.test.js
git commit -m "feat: fan-out rule lines send items past PART_MAX in parts"
```

## Coverage

| promise | task |
|---|---|
| A fan-out whose script runs past about 8,000 characters fails to write (inject-cut-or-segment.md:188; the judge did not verify it). | Task 1. The transcripts put the cut between 7,129 and 13,478 characters of Bash command, before fanout.js runs; Step 4 measures it |
| Measure the real limit first, with scripts/fanout.js and lib/workflow-fanout.js. | Task 1 |
| Then make the writer split the script, or refuse it with a message naming the length, so a fan-out never fails silently. | Task 2. The input goes in parts (`add`, `write --pending`), and a cut stdin is refused with `tooLongHint`, which names the length. Task 2 puts the sentence naming `add` and `--pending` in lib/children.js's `heldReason`, Task 3 in agents/fankeel-judge.md, agents/fankeel-brain.md and skills/fankeel-design/mockup.md; lib/render.js:721 is group C's |
| entries closed — every entry in §6–§12 is closed by `record.js write` at land, or names why it stays open | struck — §6 names no TODO entry; inject-cut-or-segment.md:189 says one was never opened, so land has nothing to close for this group |
