---
status: design-intent
---

# 等子喚醒改由主控派出 Implementation Plan

**Goal:** A stage agent that would wait on its own subagents hands the batch to the controller as a `fanout:` items file; the controller sends it from await.js's printed lines, waits for all of it, and `await.js --resume` decides between SendMessage and a fresh brain carrying the result paths.
**Architecture:** `scripts/fanout.js write --agents` writes the items as JSON beside the task's handoffs and prints `fanout: <path>`; `lib/handoff.js` gains `fanoutOf`, parsed like `workflowOf`. `scripts/await.js` extends its workflow hand-over (`lineFor`, `resumeLine`, `resumeVerdict`) to that line: one ready Agent call per item, each told to write its result into the task's scratch and return only the path. `agents/fankeel-brain.md` and `lib/children.js` `heldReason` point the stage agent at the new command.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node:test`, no dependencies.
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md)
**Planned at:** 13ff4537a

## Global Constraints

- Node `>=22.13` (`package.json:8`); the package is `private` with no `dependencies` — add none.
- Every `.js` file is CommonJS with `'use strict';` on its first code line and four-space indentation, as `scripts/await.js` and `scripts/fanout.js` are.
- Tests run with `node --test`; the fast suite is `npm run test:fast` (`--test-skip-pattern=@slow`, `package.json:12`). An implementer runs only its own test file.
- The controller rule text in `lib/stages.js` does not grow: `renderMachine`'s build block measures 1355 against the 1400 that `tests/render-machine.test.js:42` asserts. Every instruction to the controller rides on a line `scripts/await.js` prints. `lib/stages.js` and `lib/render.js` are not touched by this group.
- `lib/handoff.js` is required by 117 files (`.fankeel/map.md:102`): add functions and add to `module.exports`, change no existing function. `workflowOf` stays byte-for-byte as it is.
- Existing text assertions that must stay true: `tests/agents.test.js:222` (`end your turn with the single word \`waiting\`` inside `## Return` of `agents/fankeel-brain.md`, on one line), `tests/agents.test.js:223` (`never wait by polling`), `tests/handback.test.js:57` (`single word \`waiting\`` in the refusal), `tests/handback.test.js:96` (refusal opens `fankeel: not yet — 2 agents you dispatched have not returned: `), and every line `tests/await-idle-return.test.js` asserts for a workflow hand-over.
- Shared names exactly as the index's `## 共用介面` gives them: `node scripts/fanout.js write --agents --session <id> --stage <stage> --items <file|->` writes `<task dir>/fanout-<stage>-<n>.json` and prints `fanout: <posix path>`, items `[{ label, prompt, agentType, model }]`; `fanoutOf(file: string): string | null`.
- Paths in printed lines are posix (`replace(/\\/g, '/')`), as every existing await.js line is.

## Risks

- A read-only reader or reviewer has no Write tool, so the result file has to go through Bash — Task 2 — the suffix it prints says "a Bash heredoc", and `lib/guard.js:511-532` (`writesOnlyUnder`, heredoc bodies split out) lets a Bash write land when it stays inside `scratchDir(root, data, session)`; the path printed is built from that same `scratchDir`, so check that `waitFor`'s `scratch` and `resumeVerdict`'s both call `scratchDir(root, data, opts.session)` with the `withCheckout` data.
- An item that needs a field the items shape lacks (`isolation: "worktree"` for a build implementer, `run_in_background`) cannot go through the controller — Task 3 — the brain.md text keeps those as the brain's own dispatch, waited on with `waiting` as before.
- A report carrying both `workflow:` and `fanout:` — Task 2 — `workflowOf` is checked first in `lineFor`, `resumeLine` and `resumeVerdict`, so the workflow hand-over wins and nothing workflow-shaped changes; the existing `tests/await-idle-return.test.js` workflow tests must stay green.
- A group brain's fanout report would otherwise clear its mark and the next await would read `build.md` — Task 2 — `handedOver` in `main` re-marks for `fanoutOf` as it does for `workflowOf`; the group test checks the mark survives.

## Task 1: `fanout.js write --agents` and `fanoutOf`

**Files:**
- Modify: `scripts/fanout.js` — `--agents` flag: `--inflight` not required, items checked by `fanoutScript`'s rules and written as `fanout-<stage>-<n>.json`, prints `fanout: <path>`
- Modify: `lib/handoff.js` — add `fanoutOf` and a private `lastMarked` beside `workflowOf` (after line 835); add `fanoutOf` to `module.exports` (line 1407)
- Read: `lib/workflow-fanout.js` — `fanoutScript(items, opts)` throws `fanout: no items …`, `fanout: no model on …`, `fanout: no prompt or agentType on …`; reused to check the items
- Read: `tests/workflow-fanout.test.js` — `registryRoot()` fixture copied
- Read: `tests/tmp.js` — `tmp(prefix)` returns a fresh directory
- Test: `tests/fanout-agents.test.js`

**Interfaces:**
- Consumes: `fanoutScript(items, { inflight })` from `lib/workflow-fanout.js`; `dirFor(root, data)` from `lib/handoff.js`
- Produces: `fanout.js write --agents --session <id> --stage <stage> --items <file|->` → `{ text: 'fanout: <dir>/fanout-<stage>-<n>.json', code: 0 }`, or `code: 2` with the refusal and nothing written; `fanoutOf(file: string): string | null` exported from `lib/handoff.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/fanout-agents.test.js`, write:

```js
'use strict';

// cache-3 (task-20261118T155556 design): a stage agent that would wait on its
// own subagents hands the batch to the controller as an items file instead;
// fanoutOf reads the `fanout:` line back the way workflowOf reads `workflow:`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/fanout.js');
const { dirFor, fanoutOf, workflowOf } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const READER = 'fankeel:fankeel-reader';
const SID = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const items = (n) => Array.from({ length: n }, (_, i) => ({ label: 'r' + (i + 1), prompt: 'read ' + (i + 1), agentType: READER, model: 'sonnet' }));

function registryRoot() {
    const root = tmp('fankeel-fanout-agents-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const data = { task: 't', stage: 'survey', active: true, started: '2026-11-16T04:57:31.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    return { root, dir: dirFor(registry.resolveRoot(root), data) };
}

test('write --agents puts the items beside the task\'s handoffs as JSON, numbers them, and prints the fanout line', () => {
    const { root, dir } = registryRoot();
    const args = ['write', '--agents', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root];
    const one = main(args, () => JSON.stringify(items(2)));
    const two = main(args, () => JSON.stringify(items(3)));
    assert.deepEqual([one.code, two.code], [0, 0]);
    assert.equal(one.text, 'fanout: ' + dir + '/fanout-survey-1.json');
    assert.equal(two.text, 'fanout: ' + dir + '/fanout-survey-2.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-survey-1.json', 'utf8')), items(2));
    assert.equal(fs.existsSync(dir + '/workflow-survey-1.js'), false, 'no Workflow script is written');
});

test('write --agents refuses bad JSON, no items and an item with no model, writing nothing', () => {
    const { root, dir } = registryRoot();
    const base = ['write', '--agents', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root];
    assert.equal(main(base, () => 'not json').code, 2);
    assert.equal(main(base, () => '[]').code, 2);
    const noModel = main(base, () => JSON.stringify([{ label: 'a', prompt: 'p', agentType: READER }]));
    assert.equal(noModel.code, 2);
    assert.match(noModel.text, /no model/);
    assert.equal(fs.existsSync(dir), false);
});

test('without --agents, --inflight is still required', () => {
    const { root } = registryRoot();
    const out = main(['write', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root], () => JSON.stringify(items(1)));
    assert.equal(out.code, 2);
    assert.match(out.text, /--inflight is required/);
});

test('fanoutOf reads the last fanout line outside a fence, and workflowOf does not take it', () => {
    const file = path.join(tmp('fankeel-fanout-of-'), 'survey.md');
    fs.writeFileSync(file, 'report\n\nfanout: /r/a.json\n\n```\nfanout: /r/quoted.json\n```\n\nfanout: /r/b.json\n');
    assert.equal(fanoutOf(file), '/r/b.json');
    assert.equal(workflowOf(file), null);
    fs.writeFileSync(file, 'report\n\n```\nfanout: /r/quoted.json\n```\n');
    assert.equal(fanoutOf(file), null);
    assert.equal(fanoutOf(file + '.missing'), null);
});
```

2. Run it and watch it fail:

```
node --test tests/fanout-agents.test.js
```

   Expected: the `write --agents` tests fail on `Unknown option '--agents'` (code 2 with the parse error), and `fanoutOf is not a function`.

3. Write the implementation. In `scripts/fanout.js`, replace the whole file with:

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
//   node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> [--root <dir>]
//   node scripts/fanout.js write --agents --session <id> --stage <stage> --items <file|-> [--root <dir>]

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { fanoutScript } = require('../lib/workflow-fanout.js');

const USAGE = 'usage: fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> | fanout.js write --agents --session <id> --stage <stage> --items <file|->';

function main(argv, stdin) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
            session: { type: 'string' }, stage: { type: 'string' }, inflight: { type: 'string' }, items: { type: 'string' }, root: { type: 'string' },
            agents: { type: 'boolean' },
        } });
    } catch (e) {
        return { text: 'fanout: ' + e.message + '. ' + USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    if (positionals[0] !== 'write') return { text: 'fanout: ' + USAGE, code: 2 };
    for (const k of values.agents ? ['session', 'stage', 'items'] : ['session', 'stage', 'inflight', 'items']) {
        if (!values[k]) return { text: 'fanout: --' + k + ' is required. ' + USAGE, code: 2 };
    }
    if (!/^[a-z]+$/.test(values.stage)) return { text: 'fanout: --stage is one lower-case word, got ' + values.stage, code: 2 };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd(), session: values.session });
    const mine = registry.readSession(root, values.session);
    const dir = mine ? dirFor(root, mine) : null;
    if (!dir) return { text: 'fanout: no task with a readable start for session ' + values.session + ' under ' + root, code: 2 };
    let items;
    try {
        items = JSON.parse(values.items === '-' ? stdin() : fs.readFileSync(values.items, 'utf8'));
    } catch (e) {
        return { text: 'fanout: --items is not a readable JSON array: ' + e.message, code: 2 };
    }
    if (values.agents) return writeAgents(dir, values.stage, items);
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
        fanoutScript(items, { inflight: 'unlimited' });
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

4. In `lib/handoff.js`, directly after the closing `}` of `workflowOf` (line 835) and before the comment `// The newest report an earlier stage left…`, add:

```js

// cache-3 (task-20261118T155556 design): the items file a stage agent hands
// its controller instead of waiting on its own subagents — the last
// `fanout: <path>` line outside a ``` or ~~~ fence, read exactly as
// workflowOf reads `workflow:` (await-27: a fenced line is quoted evidence).
function fanoutOf(file) {
    return lastMarked(file, /^fanout:[ \t]+(.+?)[ \t]*$/);
}

function lastMarked(file, re) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    let fence = null;
    let found = null;
    for (const line of text.split(/\r?\n/)) {
        const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (f) {
            if (!fence) fence = f[1];
            else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
            continue;
        }
        if (fence) continue;
        const m = re.exec(line);
        if (m) found = m[1];
    }
    return found;
}
```

5. In `lib/handoff.js` line 1407, in `module.exports`, change `readsOf, workflowOf, previousHandoff,` to `readsOf, workflowOf, fanoutOf, previousHandoff,` — nothing else on the line changes.

6. Run it and watch it pass:

```
node --test tests/fanout-agents.test.js tests/workflow-fanout.test.js
```

   Expected: every test passes; `tests/workflow-fanout.test.js` proves the `--inflight` form unchanged.

7. Commit:

```
git add scripts/fanout.js lib/handoff.js tests/fanout-agents.test.js
git commit -m "feat: fanout.js write --agents and fanoutOf (cache-3)"
```

## Task 2: await.js hands a `fanout:` report to the controller and resumes with its results

**Files:**
- Modify: `scripts/await.js` — import `fanoutOf`; `fanoutItems`, `fanoutResults`, `RESULT_SAID`, `fanoutSaid`; `waitFor` carries `scratch` and raises `since` on a fanout report; `lineFor`'s handoff branch prints the Agent calls; `pageLine`, `questionsLine` skip a fanout report; `resumeLine` and `resumeVerdict` carry the result paths; `main` re-marks a group brain on a fanout hand-over
- Read: `lib/handoff.js` — `fanoutOf(file)` (Task 1), `scratchDir(root, data, sessionId)` (line 105), `markFiles` (line 1296, read-only)
- Read: `tests/await-idle-return.test.js` — `session()` fixture copied, and its workflow assertions that must stay green
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/await-agents-fanout.test.js`

**Interfaces:**
- Consumes: `fanoutOf(file: string): string | null` from Task 1; the items file `[{ label, prompt, agentType, model }]` that `fanout.js write --agents` writes
- Produces: printed lines only. On a handoff whose report carries `fanout: <file>`: line 1 `fanout <file> — send the <N> \`agent\` lines below as <N> Agent calls in one response, …`; then `agent <k>/<N>: <JSON {description, subagent_type, model, prompt}>` per item, the prompt ending `Write your whole result to <scratch>/fanout-result-<stage>-<n>-<k>.md (Write, or a Bash heredoc if you have no Write tool) and return only that path.`; then `resume: when every agent above has returned, run \`node <await.js> --resume <agent> --session <id>\` before any SendMessage to <agent> and do what its line says.` `--resume` on such a report: inside five minutes `send <agent> — idle <s>s, inside the 5-minute cache: SendMessage it \`Fanout returned:\` and these paths, one per line, exactly: <p1>, <p2>.`; past them `fresh <agent> — … Do not SendMessage it; dispatch a fresh \`fankeel:fankeel-brain\`, prompt \`<stage>\` plus \`Your last report: <report>. Fanout returned: <p1>, <p2>.\`, then run await as your rules say.`; a result file not on disk adds ` Not written: <path> — its agent returned without writing it: add that agent's returned text after its path.`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/await-agents-fanout.test.js`, write:

```js
'use strict';

// cache-3 (task-20261118T155556 design): a stage agent that would wait on its
// own subagents hands them over as a `fanout:` items file instead. await.js
// prints one ready Agent call per item, and `--resume` brings every result
// file back — by SendMessage inside the cache, by a fresh brain past it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { main: awaitMain } = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const AGENT = 'a7c3e0';
const STARTED = '2026-11-18T10:00:00.000Z';
const READER = 'fankeel:fankeel-reader';
const PLAN_MARK = { stage: 'plan', at: 1, agentId: AGENT };
const GROUP_MARK = { stage: 'build', at: 1, agentId: AGENT, group: 7 };
const ITEMS = [
    { label: 'r1', prompt: 'read one', agentType: READER, model: 'sonnet' },
    { label: 'r2', prompt: 'read two', agentType: READER, model: 'haiku' },
];

let n = 0;
// As tests/await-idle-return.test.js builds one: `prompt` is line 1 of the
// agent's transcript, and `idleMs` how long ago that transcript last moved.
function session({ stage = 'plan', prompt = stage, mark = PLAN_MARK, idleMs = 1000 } = {}) {
    const slug = 'F--f' + (++n);
    const root = tmp('fankeel-await-fanout-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage, started: STARTED, moves: [[stage, 1]], inflight: mark }));
    const config = tmp('fankeel-await-fanout-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
    fs.writeFileSync(own, JSON.stringify({ type: 'user', message: { content: prompt } }) + '\n');
    const t = (Date.now() - idleMs) / 1000;
    fs.utimesSync(own, t, t);
    const task = path.join(root, '.fankeel', 'build', 'task-20261118T100000').replace(/\\/g, '/');
    fs.mkdirSync(task, { recursive: true });
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task };
}
const marked = (g) => registry.inflights(registry.readSession(g.root, SID)).some((m) => m.agentId === AGENT);

// The items file and a report whose last line hands it over, as
// `fanout.js write --agents` and the brain leave them.
function handOver(g, report, stage) {
    const file = g.task + '/fanout-' + stage + '-1.json';
    fs.writeFileSync(file, JSON.stringify(ITEMS, null, 2) + '\n');
    fs.writeFileSync(path.join(g.task, report), 'reading out\n\nfanout: ' + file + '\n');
    return file;
}
const resultsOf = (g, stage) => [1, 2].map((k) => g.task + '/scratch/fanout-result-' + stage + '-1-' + k + '.md');
function writeResults(files) {
    fs.mkdirSync(path.dirname(files[0]), { recursive: true });
    for (const f of files) fs.writeFileSync(f, 'result\n');
}
const said = (file) => '\n\nWrite your whole result to ' + file + ' (Write, or a Bash heredoc if you have no Write tool) and return only that path.';

test('a fanout hand-over prints one ready Agent call per item and a resume line, and asks no gate', async () => {
    const g = session();
    const file = handOver(g, 'plan.md', 'plan');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    const lines = out.text.split('\n');
    assert.equal(lines.length, 4, out.text);
    assert.equal(lines[0], 'fanout ' + file + ' — send the 2 `agent` lines below as 2 Agent calls in one response, each line\'s JSON as that call\'s input exactly; each agent writes its result to the file its prompt names and returns only that path.');
    const [one, two] = resultsOf(g, 'plan');
    assert.ok(lines[1].startsWith('agent 1/2: '), out.text);
    assert.deepEqual(JSON.parse(lines[1].slice('agent 1/2: '.length)), { description: 'r1', subagent_type: READER, model: 'sonnet', prompt: 'read one' + said(one) });
    assert.ok(lines[2].startsWith('agent 2/2: '), out.text);
    assert.deepEqual(JSON.parse(lines[2].slice('agent 2/2: '.length)), { description: 'r2', subagent_type: READER, model: 'haiku', prompt: 'read two' + said(two) });
    assert.match(lines[3], /^resume: when every agent above has returned, run `node .*\/scripts\/await\.js --resume a7c3e0 --session aaaaaaaa-0000-4000-8000-0000000000c3` before any SendMessage to a7c3e0 and do what its line says\.$/, out.text);
    assert.doesNotMatch(out.text, /\n(no )?questions: /);
    assert.ok(marked(g), 'the brain stays marked until --resume says fresh');
});

test('inside five minutes, --resume says to SendMessage `Fanout returned:` and the result paths, and keeps the mark', async () => {
    const g = session({ idleMs: 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results);
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.text.replace(/idle \d+s/, 'idle Ns'), 'send a7c3e0 — idle Ns, inside the 5-minute cache: SendMessage it `Fanout returned:` and these paths, one per line, exactly: ' + results.join(', ') + '.');
    assert.ok(marked(g));
});

test('past five minutes, --resume prints fresh with the result paths in the new brain\'s prompt and clears the mark', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results);
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.match(out.text, /^fresh a7c3e0 — idle \d+s, past the 5-minute cache: a SendMessage would write its whole context into the cache again\. /, out.text);
    assert.ok(out.text.endsWith(' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `plan` plus `Your last report: ' + g.task + '/plan.md. Fanout returned: '
        + results.join(', ') + '.`, then run await as your rules say.'), out.text);
    assert.ok(!marked(g), 'the idle brain\'s mark is gone, so the controller may dispatch another');
});

test('a result file an agent did not write is named, so its returned text goes in its place', async () => {
    const g = session({ idleMs: 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results.slice(0, 1));
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.ok(out.text.endsWith(results.join(', ') + '. Not written: ' + results[1] + ' — its agent returned without writing it: add that agent\'s returned text after its path.'), out.text);
});

test('a group brain\'s fanout hand-over keeps its mark, tagged with its group', async () => {
    const g = session({ stage: 'build', prompt: 'build group 7', mark: GROUP_MARK });
    const file = handOver(g, 'build-g7.md', 'build');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--agent', AGENT, '--timeout', '2'], g.env);
    assert.ok(out.text.startsWith('group 7, agent a7c3e0: fanout ' + file + ' — '), out.text);
    assert.ok(out.text.includes(said(g.task + '/scratch/fanout-result-build-1-1.md').replace(/\n/g, '\\n')), out.text);
    assert.ok(marked(g), 'a group brain waiting on its fan-out is re-marked, not cleared');
});
```

2. Run it and watch it fail:

```
node --test tests/await-agents-fanout.test.js
```

   Expected: the first test fails because line 1 is `handoff …/plan.md — print this path and ask its gate …` (and a `no questions:` line follows); the `--resume` tests fail on the generic `send`/`fresh` text.

3. Write the implementation. In `scripts/await.js` line 26, in the destructuring that requires lib/handoff.js, change `workflowOf, readGate,` to `workflowOf, fanoutOf, readGate,` — nothing else on the line changes.

4. In `scripts/await.js`, directly after the `const FRESH_AFTER_MS = 5 * 60 * 1000;` line (43), add:

```js

// cache-3 (task-20261118T155556 design): a report carrying `fanout: <file>`
// hands its controller the agents it would otherwise wait on itself, each
// woken past the cache. Every item's agent writes its result to
// `fanout-result-<stage>-<n>-<k>.md` (k from 1, in item order) in the task's
// scratch — the one directory lib/guard.js lets a read-only agent's Bash
// write into — so both ways of resuming carry paths and nothing else.
function fanoutItems(file) {
    try {
        const items = JSON.parse(fs.readFileSync(file, 'utf8'));
        return Array.isArray(items) ? items : [];
    } catch (e) {
        return [];
    }
}

function fanoutResults(scratch, file, count) {
    const stem = path.basename(file).replace(/^fanout-/, '').replace(/\.json$/, '');
    const dir = scratch || path.dirname(file);
    return Array.from({ length: count }, (_, i) => path.join(dir, 'fanout-result-' + stem + '-' + (i + 1) + '.md').replace(/\\/g, '/'));
}

const RESULT_SAID = (file) => '\n\nWrite your whole result to ' + file + ' (Write, or a Bash heredoc if you have no Write tool) and return only that path.';

// One ready Agent call per item, its prompt ending in where the result goes,
// so the controller reads no file and types nothing of its own to send them.
function fanoutSaid(fan, o) {
    const items = fanoutItems(fan);
    if (!items.length) return 'fanout ' + fan + ' — it holds no items that parse: SendMessage agent ' + (o.agentId || '?') + ' that its fanout file could not be read, so it sends them itself.';
    const results = fanoutResults(o.scratch, fan, items.length);
    return 'fanout ' + fan + ' — send the ' + items.length + ' `agent` lines below as ' + items.length + ' Agent calls in one response, each line\'s JSON as that call\'s input exactly;'
        + ' each agent writes its result to the file its prompt names and returns only that path.'
        + items.map((it, i) => '\nagent ' + (i + 1) + '/' + items.length + ': ' + JSON.stringify({
            description: String(it.label), subagent_type: it.agentType, model: it.model, prompt: String(it.prompt) + RESULT_SAID(results[i]),
        })).join('');
}
```

5. In `scripts/await.js` `waitFor`, replace the line

```
    if ((group !== undefined || workflowOf(handoff)) && mark && Number.isFinite(mark.at)) since = Math.max(since, mark.at);
```

   with, in `scripts/await.js`:

```js
    // cache-3: a `fanout:` report is the same case — the brain is waiting on its items' results.
    if ((group !== undefined || workflowOf(handoff) || fanoutOf(handoff)) && mark && Number.isFinite(mark.at)) since = Math.max(since, mark.at);
```

6. In `scripts/await.js` `waitFor`'s returned object, directly after the line `stage: data.stage, session: opts.session, configDir: data.configDir || configDirOf(env),` add:

```js
        // cache-3: where a fanout item's agent writes its result.
        scratch: scratchDir(root, data, opts.session),
```

7. In `scripts/await.js` `lineFor`, inside `if (state === 'handoff') {`, directly after the line that returns the `workflow ` text (`if (script) return tag + 'workflow ' + …;`), add:

```js
        const fan = fanoutOf(o.handoff);
        if (fan) return tag + fanoutSaid(fan, o);
```

8. In `scripts/await.js`, in `pageLine`, change `if (!tab || Number.isInteger(o.group) || workflowOf(o.handoff)) return Promise.resolve('');` to:

```js
    if (!tab || Number.isInteger(o.group) || workflowOf(o.handoff) || fanoutOf(o.handoff)) return Promise.resolve('');
```

   and in `scripts/await.js` `questionsLine`, change `if (Number.isInteger(o.group) || workflowOf(o.handoff)) return Promise.resolve('');` to:

```js
    if (Number.isInteger(o.group) || workflowOf(o.handoff) || fanoutOf(o.handoff)) return Promise.resolve('');
```

9. In `scripts/await.js`, replace the whole `resumeVerdict` function (from `function resumeVerdict(opts, env, now = Date.now()) {` through its closing `}`, lines 340-380) with:

```js
function resumeVerdict(opts, env, now = Date.now()) {
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const data = withCheckout(root, registry.readSession(root, opts.session), registry.launchRoot());
    if (!data) return { text: 'await.js: no session ' + opts.session + ' under ' + root, code: 1 };
    const id = opts.resume;
    const dir = sessionDirOf(transcriptOf(data.configDir || configDirOf(env), opts.session));
    let last = null;
    if (dir) {
        try { last = fs.statSync(path.join(dir, 'subagents', 'agent-' + id + '.jsonl')).mtimeMs; } catch (e) { /* not on disk */ }
    }
    if (last === null) return { text: 'send ' + id + ' — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.' };
    const idle = Math.max(0, Math.round((now - last) / 1000));
    // cache-2: the mark is read before it is cleared, as waitFor reads it: a
    // group brain's report and prompt are its group's, and a close mark that
    // carries a group is not one. markFiles only reads.
    const mark = registry.inflights(data).find((m) => m.agentId === id) || null;
    const { kind, group, handoff: report } = markFiles(root, data, mark, path.join(dir, 'subagents', 'agent-' + id + '.jsonl'));
    const posix = (p) => String(p).replace(/\\/g, '/');
    const scratch = scratchDir(root, data, opts.session);
    // cache-3: a fanout hand-over — every item's agent wrote its result to a
    // file, so either way of resuming carries the paths and nothing else. A
    // workflow line in the same report wins, as it does in lineFor.
    const fan = fs.existsSync(report) && !workflowOf(report) ? fanoutOf(report) : null;
    const results = fan ? fanoutResults(scratch, fan, fanoutItems(fan).length) : [];
    const missing = results.filter((f) => !fs.existsSync(f));
    const gap = missing.length ? ' Not written: ' + missing.join(', ') + ' — its agent returned without writing it: add that agent\'s returned text after its path.' : '';
    if (now - last < FRESH_AFTER_MS) {
        if (fan) return { text: 'send ' + id + ' — idle ' + idle + 's, inside the 5-minute cache: SendMessage it `Fanout returned:` and these paths, one per line, exactly: ' + results.join(', ') + '.' + gap };
        return { text: 'send ' + id + ' — idle ' + idle + 's, inside the 5-minute cache: SendMessage it as your rules say.' };
    }
    const prompt = kind === 'close' ? data.stage + ' close' : group !== undefined ? data.stage + ' group ' + group : data.stage;
    registry.clearInflight(root, opts.session, id);
    // A stalled agent (lineFor) has no gate answer and may have no report yet.
    const answer = answerPath(root, data, data.stage);
    const head = 'fresh ' + id + ' — idle ' + idle + 's, past the 5-minute cache: a SendMessage would write its whole context into the cache again.';
    if (fan) {
        return {
            text: head + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: ' + posix(report)
                + '. Fanout returned: ' + results.join(', ') + '.`, then run await as your rules say.' + gap,
        };
    }
    // cache-2: a workflow hand-over — the run's result goes into a file the
    // controller may write, and the fresh brain reads it as that message.
    if (fs.existsSync(report) && workflowOf(report)) {
        const result = posix(scratch ? path.join(scratch, 'workflow-result-' + id + '.md') : report.replace(/\.md$/, '-workflow-result.md'));
        return {
            text: head + ' Do not SendMessage it; Write `Workflow returned:` and the run\'s result, exactly, to ' + result
                + ', then dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: ' + posix(report)
                + '. Workflow returned: read ' + result + '.`, then run await as your rules say.',
        };
    }
    return {
        text: head + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: '
            + (fs.existsSync(report) ? posix(report) : 'none written yet') + '.'
            + (fs.existsSync(answer) ? ' The user\'s answer is in ' + posix(answer) + '.' : '') + '`, then run await as your rules say.',
    };
}
```

10. In `scripts/await.js` `resumeLine`, directly after the line that returns the workflow `resume:` text (`if (workflowOf(o.handoff)) return '\nresume: when the run returns, …';`), add:

```js
    // cache-3: the items go out from the controller and come back together;
    // the brain is asked the cache question once, after the last one.
    if (fanoutOf(o.handoff)) return '\nresume: when every agent above has returned, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` before any SendMessage to ' + o.agentId + ' and do what its line says.';
```

11. In `scripts/await.js` `main`, change

```
        const handedOver = state === 'handoff' && Number.isInteger(o.group) && Boolean(workflowOf(o.handoff));
```

   to, in `scripts/await.js`:

```js
        const handedOver = state === 'handoff' && Number.isInteger(o.group) && Boolean(workflowOf(o.handoff) || fanoutOf(o.handoff));
```

12. Run it and watch it pass:

```
node --test tests/await-agents-fanout.test.js tests/await-idle-return.test.js
```

   Expected: all pass; `tests/await-idle-return.test.js` proves the workflow, close and gate lines unchanged.

13. Commit:

```
git add scripts/await.js tests/await-agents-fanout.test.js
git commit -m "feat: await.js sends a fanout hand-over and resumes with its result paths (cache-3)"
```

## Task 3: the stage agent hands its waited-on fan-out over instead of waiting

**Files:**
- Modify: `agents/fankeel-brain.md` — `## Return`, the paragraph at lines 212-220: a fan-out to wait on goes through `fanout.js write --agents`; `waiting` stays for an agent already dispatched
- Modify: `lib/children.js` — `heldReason` (line 54) adds where the next fan-out goes
- Read: `tests/agents.test.js` — lines 219-225, the `## Return` assertions that must stay true
- Read: `tests/handback.test.js` — lines 57 and 96, the refusal assertions that must stay true
- Test: `tests/fanout-agents.test.js`

**Interfaces:**
- Consumes: the `fanout.js write --agents` command (Task 1); the `Fanout returned:` message and fresh-brain prompt ending `Fanout returned: <paths>.` that `await.js --resume` prints (Task 2)
- Produces: none — `heldReason(list)` keeps its signature and its opening

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. In `tests/fanout-agents.test.js`, add at the end of the file (after Task 1's tests):

```js

const { heldReason } = require('../lib/children.js');

test('the stage agent hands a fan-out it would wait on to fanout.js --agents; waiting is for one already out', () => {
    const ret = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8').split('\n## Return\n')[1];
    const flat = ret.replace(/\s+/g, ' ');
    assert.match(flat, /`node <plugin>\/scripts\/fanout\.js write --agents --session <id> --stage <stage> --items -`/);
    assert.match(flat, /`Fanout returned:`/);
    assert.match(flat, /`isolation`/);
    assert.match(ret, /end your turn with the single word `waiting`/);
    assert.match(ret, /never wait by polling/);
});

test('the held hand-back still says waiting, and names fanout.js --agents for the next fan-out', () => {
    const r = heldReason([{ agentId: 'c1', subagentType: READER }]);
    assert.match(r, /^fankeel: not yet — 1 agent you dispatched has not returned: `c1` \(fankeel:fankeel-reader\)\./);
    assert.match(r, /single word `waiting`/);
    assert.match(r, /scripts\/fanout\.js write --agents --session <id> --stage <stage> --items -`/);
    assert.match(r, /`fanout:` line/);
});
```

2. Run it and watch it fail:

```
node --test tests/fanout-agents.test.js
```

   Expected: the two new tests fail — brain.md names no `fanout.js write --agents`, and `heldReason` names no `fanout.js`.

3. Write the implementation. In `agents/fankeel-brain.md` `## Return`, replace the two lines

```
Return once, when the stage is done or blocked, and
never while an agent you dispatched has not returned — end the turn with `waiting` until it has.
On a verify stage the adversary and the render review are such agents: the gate is written after both returned, each with
```

   with, in `agents/fankeel-brain.md`:

```md
Return once, when the stage is done or blocked, and
never while an agent you dispatched has not returned — end the turn with `waiting` until it has.
A fan-out you would wait on is not yours to send: each child that returns
wakes you, often past the five-minute cache, and that wake writes your whole
context into the cache again. Pipe its items, a JSON array of
`{ label, prompt, agentType, model }`, to
`node <plugin>/scripts/fanout.js write --agents --session <id> --stage <stage> --items -`,
put the `fanout: <path>` line it prints last in your report, write the report
and return its path. The controller sends every item at once, each agent
writing its result to a file, and brings the paths back in one message —
`Fanout returned:` and one path per line — or dispatches a fresh you whose
prompt ends `Fanout returned: <paths>.` Read those files: they are the
results, and the stage goes on from there. With `workflow: on` in your brief,
the `--inflight` form it names goes first. An agent the items cannot
describe — one that needs `isolation` or `run_in_background` — you still send
yourself, and wait on as below.
On a verify stage the adversary and the render review are such a fan-out: the gate is written after both returned, each with
```

   Nothing else in the section changes; the line `agent you dispatched, end your turn with the single word \`waiting\` — no tool` stays as it is.

4. In `lib/children.js`, directly after `const NAME = /^[\w.-]+$/;` (line 25), add:

```js
// cache-3: the command a next fan-out goes through instead of this wait.
const FANOUT = path.join(__dirname, '..', 'scripts', 'fanout.js').replace(/\\/g, '/');
```

5. In `lib/children.js`, replace the whole `heldReason` function and its comment (lines 52-60) with:

```js
// The refusal, worded as the wait agents/fankeel-brain.md already describes:
// end the turn with `waiting`, and the harness wakes the agent per child.
// cache-3: each of those wakes can come past the five-minute cache, so it
// also names the way a next fan-out goes instead — through the controller.
function heldReason(list) {
    const one = list.length === 1;
    const named = list.map((c) => '`' + c.agentId + '`' + (c.subagentType ? ' (' + c.subagentType + ')' : '')).join(', ');
    return 'fankeel: not yet — ' + list.length + (one ? ' agent' : ' agents') + ' you dispatched ' + (one ? 'has' : 'have')
        + ' not returned: ' + named + '. End your turn with the single word `waiting`; the harness wakes you when each returns.'
        + ' Hand back once every one has, its result in your report.'
        + ' A fan-out you would wait on next goes as `node ' + FANOUT + ' write --agents --session <id> --stage <stage> --items -`'
        + ' with its `fanout:` line last in your report: the controller sends it and brings every result back at once.';
}
```

6. Run it and watch it pass:

```
node --test tests/fanout-agents.test.js tests/agents.test.js tests/handback.test.js
```

   Expected: all pass.

7. Commit:

```
git add agents/fankeel-brain.md lib/children.js tests/fanout-agents.test.js
git commit -m "docs: stage agent hands its waited-on fan-out to the controller (cache-3)"
```

## Coverage

| promise | task |
|---|---|
| scripts/fanout.js — 加 `--agents`：只寫 items JSON（不寫 Workflow script），印 `fanout: <path>` | Task 1 |
| lib/handoff.js — 加 `fanoutOf(report)`，與 `workflowOf` 並列（117 個檔 require 它，只加不改） | Task 1 |
| scripts/await.js — 報告帶 `fanout:` 時印派出行：每個 item 一個 Agent、同一回應送出、各自把結果寫進 `fanout-result-<id>.md` 只回路徑；`--resume` 的 workflow 分支同樣接 fanout | Task 2 (`<id>` is `<stage>-<n>-<k>`: the controller has no agent id before it dispatches) |
| agents/fankeel-brain.md — `waiting` 一節改成：要等的 fan-out 一律走 `fanout.js --agents` 交回；`waiting` 只留給已經派出的 | Task 3 |
| lib/children.js — `heldReason` 的拒絕文字指向 `fanout.js --agents` | Task 3 |
| tests/await-agents-fanout.test.js — 新測試 | Task 2 |
| proves it done: 一份帶 `fanout:` 的報告，await.js 印出派出行；子 agent 都結束且 brain 閒置超過 5 分鐘時，`--resume` 印 `fresh` 並帶結果檔路徑 | Task 2 |
| 主控規則文字不進 `lib/stages.js`（build 區塊 1355/1400），指示放在 await.js 印的行裡 | Task 2 (Global Constraints) |
| cache-3 完成條件：`conversation.js --rewrites` 在改後的 session 上，等子 agent 造成的重寫為 0 | struck — read on a real session after land; no task can run it before |
| unverified: 主控用 Agent 派出的子 agent 只回路徑時，主對話實際多吃多少 token | struck — measured after land with the 完成條件 above |
