---
status: design-intent
last_verified: 2026-11-18
---

# G pane — remote press, one sweep per session, no `login` Implementation Plan

**Goal:** the Pane's remote chip on the overview's first row runs Remote Control when pressed, the donuts sweep only the first time they are drawn, and the dead `login` field leaves the limits row and `sightOf`.
**Architecture:** all three live in the engine module `hooks/pane.ts` (state, `pressed()`, the desktop `ui.render`) and one helper in `lib/live.js`. The drawing is group F's: `askSvg` draws the chip with an `Act` of `{ press: 'remote' }`, and `paneParts` leaves `DN_CSS` out when handed `swept: true`. This group only keeps the state and acts on the press.
**Tech Stack:** Node >=22.13 (`package.json:8`) loading `hooks/*.ts` by type stripping; the Claude Code engine module API (`$.command.run`, `$.clock.after`, `$.ui.invalidate`, `$.ui.log`); `node:test`.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

Index: [2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md). Depends on F (`hooks/pane-svg.ts`); notes (all resolved by the index): [2026-11-18-station-rework-g-pane-notes.md](2026-11-18-station-rework-g-pane-notes.md).

## Global Constraints

- No runtime dependencies: `package.json` has no `dependencies` block; nothing is added.
- Node >=22.13 (`package.json:8`). `hooks/*.ts` runs through Node's type stripping (the tests `import()` the `.ts` file directly, `tests/pane-spend-donut.test.js:7`): erasable syntax only — no `enum`, no parameter properties, no `namespace`.
- `hooks/pane.ts` is an engine module: a function taking `$` is declared at module level, never inside `register` — "the engine refuses a module that hands $ to a closure" (`hooks/pane.ts:940`).
- A failure inside the Pane is said once through `logOnce` (`hooks/pane.ts:86`) to the debug log and never thrown; every key it uses is a field of `Logged` (`hooks/pane.ts:78`) and of the literal at `hooks/pane.ts:995`.
- `hooks/pane.ts` style: two-space indent, no semicolons, single quotes. `lib/*.js`: `'use strict'`, four-space indent, semicolons (`lib/live.js`). New tests follow `tests/pane-spend-donut.test.js`: `'use strict'`, four spaces, `node:test` + `node:assert/strict`.
- `lib/` never reaches into `scripts/` or `hooks/` (`.fankeel/map.md`, tree row `lib/`).
- An implementer runs only its own test file: `node --test tests/<file>.test.js`. The parent runs `node scripts/suite.js --fast` before committing.
- Names from group F are taken exactly as the index's `## 共用介面` gives them: `paneParts(input, rows, more)` with `more.swept?: boolean` and `more.remoteOpening?: boolean` (the `paneParts` `more.swept` `more.remoteOpening` row), `Act` `{ press: 'remote' }` (its own row), and `askSvg`'s chip with hit id `hit-remote`.

## Risks

- `tests/limits-account.test.js:65-72` and `tests/live.test.js:310-332` assert `login` — Tasks 1-2 — both are G's: Task 1 rewrites the one in `limits-account` (step 5), Task 2 the one in `live` (step 4), each in the commit with the code it follows.
- `$.command.run({ command: 'remote-control' })` is unproven on Claude Desktop: the only earlier use (`e1be543a3` hooks/await-title.ts, deleted in `0c6a9df80`) learned that it rejects inside a hook the turn waits on and queues until idle otherwise — Task 3 — the press is in `ui.message`, not a turn hook; a rejection is logged once and the chip leaves 開啟中…; verify presses it on Desktop by hand.
- Group F not landed, or `Act` without `'remote'`, or `paneParts` ignoring `more.swept` / `more.remoteOpening` — Task 3 — first step greps `hooks/pane-svg.ts` for all three; if any is missing, stop and report: both tests need F's drawing.
- The design says the press opens Remote Control "未連上時"; the mockup's connected chip says "按一下開 Remote Control 看連線" — Task 3 — runs the command in every state, connected included, as the mockup draws it.
- The terminal (non-desktop) Pane keeps its text remote mark from `hooks/pane-status.ts` (not owned here) with no Button — Task 3 — out of scope: F10 is the Desktop overview.

## Task 1: entry-7 — the limits row writes no `login`

**Files:**
- Modify: `hooks/pane.ts` — `accountsFor` becomes `rowAccount` returning the account alone; `recordLimits` writes no `login`
- Modify: `tests/limits-account.test.js` — the test at :65 asserts no `login` instead of `row.login`
- Read: `hooks/pane-limits.ts` — `limitRow`, `appendRow`, `accountOf`, unchanged
- Test: `tests/live-login-gone.test.js`

**Interfaces:**
- Consumes: none
- Produces: the limits row `{ ...limitRow.row, account? }` with no `login` key

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

Steps:

1. Write the failing test. Create `tests/live-login-gone.test.js`:

In `tests/live-login-gone.test.js`:

```js
'use strict';
// entry-7 (docs/90-agent/todo/entry-7.md), option (b): the limits row's `login` and
// sightOf().login had no reader (lib/quota.js parses `account` alone, registry.touch
// records `account` alone); both are gone, and the row's account is what it was.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const L = [
    { kind: 'five_hour', percentUsed: 12, resetsAt: '2026-11-18T10:00:00.000Z' },
    { kind: 'seven_day', percentUsed: 40, resetsAt: '2026-11-24T19:00:00.000Z' },
];
const entry = { task: 'T', stage: 'build', active: true };
const claude = (id) => JSON.stringify({ oauthAccount: { accountUuid: id } });
async function pane() {
    globalThis.h = globalThis.h || ((tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() }));
    return import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane.ts')).href);
}
function engine(store, env) {
    return {
        env: { get: async (k) => (k in env ? env[k] : '') },
        clock: { now: async () => NOW },
        fs: { exists: async (p) => p in store, read: async (p) => store[p], write: async (p, t) => { store[p] = t; } },
        ui: { log() {} },
    };
}
const rowOf = (store, id) => JSON.parse(store['R/.fankeel/build/limits/' + id + '.jsonl'].trim());
const named = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('a .claude.json sign-in other than the env account: the row has the env account and no login', async () => {
    const { recordLimits } = await pane();
    const store = { 'H/.claude.json': claude('acc-1111') };
    await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-9999' }), 'R', 'gone-a', entry, L, {});
    const row = rowOf(store, 'gone-a');
    assert.equal(row.account, 'acc-9999');
    assert.equal('login' in row, false);
});

test('no env account: the .claude.json sign-in is the row account, as before', async () => {
    const { recordLimits } = await pane();
    const store = { 'H/.claude.json': claude('acc-1111') };
    await recordLimits(engine(store, { HOME: 'H' }), 'R', 'gone-b', entry, L, {});
    const row = rowOf(store, 'gone-b');
    assert.equal(row.account, 'acc-1111');
    assert.equal('login' in row, false);
});

test('the login field is named nowhere in hooks/pane.ts (entry-7 done condition)', () => {
    assert.doesNotMatch(named('hooks/pane.ts'), /\blogin\b/);
});
```

2. Run it and watch it fail:

```
node --test tests/live-login-gone.test.js
```

Expected: the first and third tests fail (`row.login` present, the word in `hooks/pane.ts`).

3. Write the implementation. In `hooks/pane.ts`, replace lines 191-204 (the comment and `accountsFor`) with:

In `hooks/pane.ts`, at the `accountsFor` block:

```ts
// account-record design §1: the account is CLAUDE_CODE_ACCOUNT_UUID when the engine has it
// (Claude Desktop sets it), else the .claude.json sign-in accountFor reads; null when neither reads.
async function rowAccount($: EngineInterface, entry: Entry): Promise<string | null> {
  let env = ''
  try {
    env = String((await $.env.get('CLAUDE_CODE_ACCOUNT_UUID')) || '')
  } catch (err) {
    env = ''
  }
  return env || (await accountFor($, entry)) || null
}
```

4. In `hooks/pane.ts` `recordLimits`, replace lines 217-218 with:

In `hooks/pane.ts`, inside `recordLimits`:

```ts
    const account = await rowAccount($, entry)
    await $.fs.write(file, appendRow(text, { ...next.row, ...(account ? { account } : {}) }))
```

5. In `tests/limits-account.test.js`, replace the test at lines 65-72 with:

In `tests/limits-account.test.js`, the test at :65:

```js
test('CLAUDE_CODE_ACCOUNT_UUID is the row account, and a different .claude.json sign-in writes nothing more', async () => {
    const { recordLimits } = await pane();
    const store = { 'H/.claude.json': claude('acc-1111') };
    await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-9999' }), 'R', 'acct-d', live, L, {});
    const row = rowOf(store, 'acct-d');
    assert.equal(row.account, 'acc-9999');
    assert.equal('login' in row, false);
});
```

The tests at :74 and :83 stay as they are: their `'login' in row` is still false.

6. Run them and watch them pass:

```
node --test tests/live-login-gone.test.js tests/limits-account.test.js
```

7. Commit: `pane: entry-7 the limits row writes no login`.

## Task 2: entry-7 — `sightOf` hands no `login`

**Files:**
- Modify: `lib/live.js` — `sightOf` returns no `login` lookup; its comment says so
- Modify: `tests/live.test.js` — the test at :310 drops its four `sightOf().login()` lines
- Modify: `tests/live-login-gone.test.js` — two tests appended: `sightOf`'s keys, and no `login` in `lib/live.js`
- Read: `lib/registry.js` — `touch` reads `sight.account` alone (:539-560)

**Interfaces:**
- Consumes: none
- Produces: `lib/live.js` `sightOf(transcript) → { pid: number, key: string, transcript: string, account: () => string | null }` (no `login`)

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

Steps:

1. Write the failing tests. Append to `tests/live-login-gone.test.js`:

In `tests/live-login-gone.test.js`, at the end:

```js
test('sightOf hands touch pid, key, transcript and account, and nothing named login', () => {
    const live = require('../lib/live.js');
    const sight = live.sightOf('t.jsonl');
    assert.deepEqual(Object.keys(sight).sort(), ['account', 'key', 'pid', 'transcript']);
    assert.equal(typeof sight.account, 'function');
    assert.equal(sight.transcript, 't.jsonl');
});

test('the login field is named nowhere in lib/live.js (entry-7 done condition)', () => {
    assert.doesNotMatch(named('lib/live.js'), /\blogin\b/);
});
```

2. Run it and watch the two new tests fail:

```
node --test tests/live-login-gone.test.js
```

3. Write the implementation. In `lib/live.js`, replace lines 267-284 (the comment and `sightOf`) with:

In `lib/live.js`, at `sightOf`:

```js
// What a hook hands `registry.touch` as `sight`: its own pid, the `.key` file
// name beside it, and `account`, a lookup of the account it runs on
// (currentAccount), which touch records.
function sightOf(transcript) {
    const pid = Number(process.env.CLAUDE_PID);
    return {
        pid,
        key: keyOf(liveConfigDir(), pid),
        transcript: typeof transcript === 'string' ? transcript : '',
        account: currentAccount,
    };
}
```

`accountOf` stays: `currentAccount` (`lib/live.js:264`) and the export list use it.

4. In `tests/live.test.js`, replace the test at lines 310-333 with:

In `tests/live.test.js`, the test at :310:

```js
test('sightOf: CLAUDE_CODE_ACCOUNT_UUID is the account, else the config dir sign-in', () => {
  const keys = ['CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CODE_ACCOUNT_UUID'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = tmp('fankeel-sight-env-');
  fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: 'acct-cli' } }));
  try {
    delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
    assert.equal(live.sightOf().account(), 'acct-env');
    delete process.env.CLAUDE_CODE_ACCOUNT_UUID;
    assert.equal(live.sightOf().account(), 'acct-cli');
    fs.rmSync(path.join(dir, '.claude.json'));
    process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
    assert.equal(live.sightOf().account(), 'acct-env', 'no .claude.json still leaves the env account');
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
});
```

5. Run them and watch them pass:

```
node --test tests/live-login-gone.test.js tests/live.test.js
```

6. Commit: `live: entry-7 sightOf hands no login`.

## Task 3: remote chip press and one donut sweep per session

**Files:**
- Modify: `hooks/pane.ts` — `Logged.remoteRun`; `State.remoteOpening`, `remoteSeq`, `swept`; `pressRemote`/`endRemote`; `pressed()` routes `press: 'remote'`; the desktop render hands `paneParts` `swept` and `remoteOpening` and marks `swept` after the first drawing that carried the sweep
- Read: `hooks/pane-svg.ts` — `Act` with `{ press: 'remote' }`, `paneParts(input, rows, more)` with `more.swept` and `more.remoteOpening`, `askSvg`, `DN_CSS`, `SWEEP` (group F)
- Read: `tests/pane-spend-donut.test.js` — the `rig` the two tests copy (:103-150)
- Test: `tests/pane-remote-press.test.js`
- Test: `tests/pane-donut-once.test.js`

**Interfaces:**
- Consumes: `hooks/pane-svg.ts` `paneParts(input: StatusInput, rows: Row[], more: { …; swept?: boolean; remoteOpening?: boolean }) → Part[]` — `swept: true` draws donuts without `DN_CSS`, `remoteOpening: true` draws the chip `opening` (index row `paneParts` `more.swept` `more.remoteOpening`); `Act` `{ press: 'remote' }` (index row `Act` `{ press: 'remote' }`) on the chip `askSvg` lays in the overview's first row, hit id `hit-remote`
- Produces: `hooks/pane.ts` state `swept: boolean` (the index's "G 在 hooks/pane.ts 的 state 記住已播過"); a press on the chip calls `$.command.run({ command: 'remote-control' })`

**Flows:** F10

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

Steps:

1. Check F has landed:

```
grep -n "press: 'remote'\|swept\|remoteOpening" hooks/pane-svg.ts
```

All three must print. If any is missing, stop and report it: neither test can pass without F's drawing.

2. Write the failing tests. Create `tests/pane-remote-press.test.js`:

In `tests/pane-remote-press.test.js`:

```js
'use strict';
// design §4 / F10 (task-20261118T051205): the remote chip on the overview's first row
// (hooks/pane-svg.ts askSvg) is a press — Act { press: 'remote' } runs Claude Code's
// /remote-control through $.command.run, connected or not, one run at a time.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000e7';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const live = { task: 'remote task', stage: 'build', class: 'bounded', active: true, guard: 'deny', route: ['plan', 'build', 'land'], started: '2026-11-18T05:00:00.000Z', claims: ['a.js'], configDir: CFG };
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const flush = () => new Promise((r) => setImmediate(r));

// tests/pane-spend-donut.test.js rig, cut to one session and a command.run that records.
async function rig(t, run) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live) };
    const ticks = [];
    const runs = [];
    const logs = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['desktop'], surface: async () => 'desktop', model: async () => undefined },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => ({ name: p.slice(dir.length + 1), ...stat(p) })),
        },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: () => ({ cancel() {} }) },
        command: { register: async () => ({}), run: async (c) => { runs.push(c); return run ? run(c, runs) : {}; } },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log: (text) => { logs.push(String(text)); }, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    t.mock.method(Date, 'now', () => Date.parse('2026-11-18T06:00:00.000Z'));
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    // The chip: the target, in whichever hit layer F lays it, whose name speaks of the remote.
    const chip = async () => {
        const tree = await hooks['ui.render']($, DESK);
        for (const n of nodes(tree)) {
            if (n.tag !== 'Client') continue;
            const at = n.props.props.targets.findIndex((x) => /遠端|remote/i.test(x.name));
            if (at >= 0) return { id: n.props.props.id, at };
        }
        return null;
    };
    return { $, send, chip, runs, logs };
}

test('the overview draws the remote chip as a target, and a press runs /remote-control once', async (t) => {
    const { send, chip, runs } = await rig(t);
    const c = await chip();
    assert.ok(c, 'a hit target named for the remote on the overview');
    await send(c);
    assert.deepEqual(runs, [{ command: 'remote-control' }]);
});

test('a press while the first run is still open runs nothing more; once it settles a press runs again', async (t) => {
    let release = () => {};
    const { send, chip, runs } = await rig(t, (c, all) => (all.length === 1 ? new Promise((r) => { release = r; }) : {}));
    const c = await chip();
    const first = send(c);
    await flush();
    assert.equal(runs.length, 1);
    await send(c);
    assert.equal(runs.length, 1, 'the second press is dropped while the first runs');
    release({});
    await first;
    await send(c);
    assert.equal(runs.length, 2, 'settled: the next press runs');
});

test('a run the host refuses is said once in the debug log, and the next press runs again', async (t) => {
    const { send, chip, runs, logs } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2);
    assert.equal(logs.filter((l) => /Remote Control not opened/.test(l)).length, 1);
});

test('a host with no command.run: logged, nothing thrown', async (t) => {
    const { $, send, chip, logs } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.ok(logs.some((l) => /Remote Control not opened/.test(l)));
});
```

3. Create `tests/pane-donut-once.test.js`:

In `tests/pane-donut-once.test.js`:

```js
'use strict';
// design §4 (task-20261118T051205): a donut's sweep (hooks/pane-svg.ts DN_CSS) plays the first
// time one is drawn in a session; hooks/pane.ts remembers it (state.swept) and hands paneParts
// `swept: true` after, so a redraw four times a second does not replay it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000d1';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const MAIN = CFG + '/projects/slug/' + ID + '.jsonl';
const WF = CFG + '/projects/slug/' + ID + '/subagents/workflows/run1/agent-w1.jsonl';
const live = { task: 'donut task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: CFG };
const said = (rid, write) => JSON.stringify({ type: 'assistant', requestId: rid, message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } });
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const TERM = { surface: 'terminal', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const svgs = (tree) => nodes(tree).filter((n) => n.tag === 'Svg').map((n) => String(n.props.source)).join('\n');

// tests/pane-spend-donut.test.js rig: a main transcript and a workflow agent, so the spend tab draws its donut.
async function rig(t) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live), [MAIN]: said('m1', 100000), [WF]: said('w1', 200000) };
    const mtimes = { [WF]: Date.parse(live.started) + 3000 };
    const ticks = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['terminal'], surface: async () => 'terminal', model: async () => undefined },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => {
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))].map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => ({ name: n, ...stat(dir + '/' + n) })), ...dirs];
            },
        },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: () => ({ cancel() {} }) },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    t.mock.method(Date, 'now', () => Date.parse('2026-11-14T00:00:00.000Z'));
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const render = (e = DESK) => hooks['ui.render']($, e);
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    // The spend tab, found by its pill's name in the tab bar the last render laid.
    const toSpend = async () => {
        const tree = await render();
        const bar = nodes(tree).find((n) => n.tag === 'Client' && n.props.props.id === 'tabs');
        const at = bar.props.props.targets.findIndex((x) => /花費|spend/i.test(x.name));
        assert.ok(at >= 0, 'a spend pill in the tab bar');
        await send({ id: 'tabs', at });
    };
    return { render, toSpend };
}

const skipOff = async (t) => {
    const { SWEEP } = await load('pane-svg');
    if (!SWEEP) t.skip('SWEEP is off (hooks/pane-svg.ts): no drawing carries the sweep');
    return !SWEEP;
};

test('the first drawing with a donut carries the sweep; every later one draws the donut without it', async (t) => {
    if (await skipOff(t)) return;
    const { render, toSpend } = await rig(t);
    const drawn = [svgs(await render())];
    await toSpend();
    drawn.push(svgs(await render()), svgs(await render()));
    const first = drawn.findIndex((s) => s.includes('dn-arc'));
    assert.ok(first >= 0, 'a donut was drawn');
    assert.ok(drawn[first].includes('dn-sweep'), 'the first donut sweeps');
    for (const s of drawn.slice(first + 1)) assert.ok(!s.includes('dn-sweep'), 'no replay');
    assert.ok(drawn[drawn.length - 1].includes('dn-arc'), 'the donut is still drawn');
});

test('a terminal drawing does not count as the sweep played', async (t) => {
    if (await skipOff(t)) return;
    const { render, toSpend } = await rig(t);
    await render(TERM);
    await toSpend();
    assert.ok(svgs(await render()).includes('dn-sweep'), 'the first desktop donut still sweeps');
});

test('a new session sweeps again: the flag is memory only', async (t) => {
    if (await skipOff(t)) return;
    const a = await rig(t);
    await a.toSpend();
    await a.render();
    const b = await rig(t);
    await b.toSpend();
    assert.ok(svgs(await b.render()).includes('dn-sweep'));
});
```

4. Run both and watch them fail:

```
node --test tests/pane-remote-press.test.js tests/pane-donut-once.test.js
```

Expected: the remote tests fail with `runs` empty (no `pressed()` branch); the first donut test fails on "no replay".

5. Write the implementation. In `hooks/pane.ts`, add `remoteRun` to `Logged` (line 78) — the type becomes:

In `hooks/pane.ts`, line 78:

```ts
type Logged = { context: string; plan: string; open: string; registry: string; neighbour: string; gate: string; live: string; remote: string; remoteRun: string; paneSvg: string; paneClient: string; agents: string; station: string; todo: string; model: string; shells: string; lang: string; limits: string; paneFile: string; main: string }
```

6. In `hooks/pane.ts`, after `endOpening` (line 751), add:

In `hooks/pane.ts`, below `endOpening`:

```ts
// design §4 / F10: the remote chip on the overview's first row (hooks/pane-svg.ts askSvg, Act { press: 'remote' }).
// A press runs Claude Code's /remote-control through $.command.run, connected or not: connected, it shows the link.
// The chip says 開啟中… (askSvg remote 'opening') until the run settles or OPENING_MS passes; a press meanwhile is dropped.
const REMOTE_COMMAND = 'remote-control'
async function pressRemote($: EngineInterface, state: State): Promise<void> {
  if (state.remoteOpening) return
  state.remoteSeq += 1
  const n = state.remoteSeq
  state.remoteOpening = n
  $.ui.invalidate('ui.render')
  try {
    $.clock.after(OPENING_MS, () => endRemote($, state, n))
  } catch {
    // A timer the host would not set: the finally below still ends it.
  }
  try {
    await $.command.run({ command: REMOTE_COMMAND })
    state.logged.remoteRun = ''
  } catch (err) {
    // Rejected inside a hook the turn waits on, or no command.run on this host.
    logOnce($, state.logged, 'remoteRun', `fankeel pane: Remote Control not opened, ${String(err)}`)
  } finally {
    endRemote($, state, n)
  }
}

// Ends press `n`'s 開啟中… on the remote chip, unless a later press is the one showing.
function endRemote($: EngineInterface, state: State, n: number): void {
  if (state.remoteOpening !== n) return
  state.remoteOpening = 0
  $.ui.invalidate('ui.render')
}
```

7. In `hooks/pane.ts` `pressed()` (line 641), route the new act; the function's first lines become:

In `hooks/pane.ts`, `pressed()`:

```ts
// A press on a drawn target (hooks/pane-svg.ts Act): a tab, a fold, an agent's fold (F5), the language, the remote chip (F10), or the station at `to`.
async function pressed($: EngineInterface, state: State, act: Act): Promise<void> {
  if (act.press === 'lang') return pressLang($, state)
  if (act.press === 'remote') return pressRemote($, state)
```

8. In `hooks/pane.ts` `type State`, after `spendSel: string | null` (line 923), add:

In `hooks/pane.ts`, `type State`:

```ts
  // The remote chip's press still running (askSvg remote 'opening'): that press's number, 0 for none; `remoteSeq`
  // numbers the presses as `openSeq` does. Memory only.
  remoteOpening: number
  remoteSeq: number
  // Whether a desktop drawing has carried the donuts' sweep (hooks/pane-svg.ts DN_CSS): after it, paneParts draws
  // them without (design §4). Memory only, so a new session sweeps once again.
  swept: boolean
```

9. In `hooks/pane.ts` `register`, the state literal's last line (line 997) becomes:

In `hooks/pane.ts`, the `state` literal in `register`:

```ts
    spendSel: null, remoteOpening: 0, remoteSeq: 0, swept: false,
```

and the `logged` literal on line 995 gains `remoteRun: ''` after `remote: ''`:

In `hooks/pane.ts`, the `logged` literal in `register`:

```ts
    logged: { context: '', plan: '', open: '', registry: '', neighbour: '', gate: '', live: '', remote: '', remoteRun: '', paneSvg: '', paneClient: '', agents: '', station: '', todo: '', model: '', shells: '', lang: '', limits: '', paneFile: '', main: '' },
```

10. In `hooks/pane.ts` desktop `ui.render`, replace lines 1159-1163 (`const parts = paneParts(...)...})`) with:

In `hooks/pane.ts`, the desktop branch of `ui.render`:

```ts
        const drawn = paneParts(input, status, { client: bar, spend: seen.spend, mark: state.mark, gate, context: seen.context, limits: seen.limits, spendSel: state.spendSel, swept: state.swept, remoteOpening: state.remoteOpening > 0 })
        // design §4: the first drawing whose donut carried the sweep is the one that plays it; later ones leave it out.
        if (!state.swept && drawn.some((part) => 'source' in part && part.source.includes('dn-sweep'))) state.swept = true
        const parts = drawn.flatMap((part) => {
          if ('rows' in part) return part.rows.map(line)
          if (part.hits && part.id && part.cells) return [layer(part.id, part.source, part.alt, part.cells, part.hits)]
          return [h(Svg, { source: part.source, alt: part.alt })]
        })
```

11. Run both and watch them pass:

```
node --test tests/pane-remote-press.test.js tests/pane-donut-once.test.js
```

Then `node --test tests/pane-spend-donut.test.js tests/pane-svg.test.js tests/pane.test.js` must stay green (the spend press rig shares the state literal).

12. Commit: `pane: remote chip runs /remote-control; donuts sweep once a session`.

## Coverage

| promise | task |
|---|---|
| 遠端 chip 移到 overview 第一列，可點：`press: 'remote'`，未連上時 `$.command.run` 開 Remote Control。 | Task 3 (the press and its run; the chip's place and drawing are group F's `askSvg`) |
| 圓盤 `DN_CSS` 只在第一次畫時帶（`hooks/pane.ts` state 記住已播過的圓盤）。 | Task 3 (`state.swept`, `paneParts` `swept`) |
| F10 guest 看遠端並打開 — 遠端 chip 在 overview 第一列；`data-action="remote"` | Task 3 (press side; F draws the chip) |
| survey entry-7 limits login 欄位｜沒人讀 — 你選了刪掉死欄位 | Task 1 (the row), Task 2 (`sightOf`) |
