---
status: design-intent
task: task-20261127T011637
---

# Station v3 card, tabs and gate Implementation Plan

**Goal:** `lib/station-v3-card.js` answers one task's card, each of its five tabs and its gate as the small payloads `/station/v3/s/<id>/*` sends, without a gather.
**Architecture:** Everything starts from `lib/station.js` `focusOf` (:1436), which reads one entry, its claimed plans and its handoff. The card adds the shared model's gathered row for stage time and cost, and `sessionsOf` (group A) for the `Row`. The tabs read git (files, diff), the transcript (chat), `lib/detail.js` `detailOf`'s cached rows (dispatch) and `spendOf` (group B, required at the top: C builds after A and B). Each heavy read is held in `opts.memo` under a `v3:` key while the files it came from keep their stat. No body reads the current time: the tick is `opts.nowMs` when given, else the model's `generatedAt`, so group D's ETag holds within one model.
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`. No dependencies. git is run as a child process.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `package.json` `engines.node` is `>=22.13`. `package.json` has no `dependencies` or `devDependencies`, so add none and use `node:` built-ins only.
- Tests use `node:test` and `node:assert/strict`. Scratch directories come from `tests/tmp.js` (`tmp(prefix)`), never `os.tmpdir()` directly. The suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. `test:fast` adds `--test-skip-pattern=@slow`.
- An implementer runs only `node --test tests/station-v3-card.test.js`, never the full suite.
- `lib/` files open with `'use strict';`, use `require`, and indent 4 spaces (lib/station.js, lib/detail.js).
- git runs as `execFileSync('git', ['--literal-pathspecs', …], { windowsHide: true, maxBuffer: 64 MiB, stdio: ['ignore','pipe','ignore'] })`, and exit status 1 with stdout is an answer (lib/files.js:22-28). A test repo sets `core.autocrlf=false` and commits with `-c user.name=t -c user.email=t@t -c commit.gpgsign=false` (tests/station-files.test.js:16).
- The payload shapes are exactly `Card`, `TabPayload` and `GateSummary` in the index's `## 共用介面`. The diff is capped at 200 KB, chat at the last 300 messages, and `truncated` says so.
- A task card loads in ≤100 KB (spec, What proves it done).
- No payload field comes from `Date.now()` (index 共用介面, v3 HTTP paths: every relative time is measured from `nowMs`). The tick is `opts.nowMs`, else `Date.parse(model.generatedAt)`.
- `GateSummary.root` is the `root` the call was given (index 共用介面 `GateSummary`).
- `gateOf` keeps returning the gate after it is answered whenever the stage's report holds a gate block, with that answer in `lastAnswer`. A hook-held question with no gate block lives only in the pending file, which hooks/gate.js `stationAnswers` removes once it is answered (hooks/gate.js:164-166), so for that one `gateOf` returns `null` after the answer. Group G reads `null` as answered and draws the receipt from its own `lastSent(id)`.
- `sessionsOf` takes the tick as its third argument (index 共用介面 `sessionsOf`, `nowMs`). C passes `tickOf(opts)`.
- There is no CLAUDE.md in this repository (checked at cb1e47a67).
- The version bump is land's job (`scripts/version.js`), not these tasks'.

## Risks

- A's `sessionsOf` searches `[r.task, r.id, r.project]` lowercased (2026-11-27-station-v3-a-now.md Task 1, `sessionsOf`), so `q: id` finds the full session id. Its third argument `nowMs` is the clock `waitedMs` is measured from, and it falls back to the model's `generatedAt` when that is not finite. This hits Task 2's `rowOf`, which still falls back to a focus-built row for a session the held model has not gathered.
- B keys a `by: 'session'` row on `f.sid`, the session id (2026-11-27-station-v3-b-spend.md Task 2 `keyFor`, and its test `s.rows[0].key === S1`). This hits Task 1's spend tab, which passes `row: id`.
- Group D calls `cardOf` and `tabOf` with `{ model, memo }` and no `nowMs` (2026-11-27-station-v3-d-routes.md Task 1, `with3`). This hits both tasks' clock. `tickOf` reads `opts.nowMs` and falls back to the model's `generatedAt`. With neither, an open stage window adds nothing and the spend tab lets `spendOf` pick its own day. D never calls without a model. The notes file asks the index to add `nowMs?` to the two opts.
- `detailOf` on a session with no cache file runs `extract()` over the whole transcript. This hits Task 2's `counts.dispatch` on a card's first open. gather already writes every session's cache under `<configDir>/fankeel/station/cache/`, so a served card normally reads the cache. Task 2 does not add a second path around it.
- Measured 11-27 on this machine (spec's unverified line) — this hits Task 1's caps. Of 503 transcripts, the one with the most messages has 329 (36.2 MB file, 148,717 B as items, the last 300 are 138,321 B). The most-claimed task claims 60 files, 1,057,113 B whole, so the 200 KB diff cap does cut real tasks. Task 1's step 1 re-runs the measure.
- Windows' 32,767-character command line limits git calls — this hits Task 1. Paths go to git 100 per call (`CHUNK`).

## Task 1: tabOf — files, diff, chat, dispatch, spend

**Files:**
- Modify: `lib/station-v3-card.js` — new; the module header, git and stat helpers, `changesOf`, `diffTextOf`, `chatOf`, `dispatchOf`, `tabOf`
- Read: `lib/registry.js` — `sessionPath`, `readSession`, `claimsOf`
- Read: `lib/handoff.js` — `baseFor` (the checkout git runs in)
- Read: `lib/detail.js` — `transcriptOf`, `keyOf`, `detailOf` and its `rows`
- Read: `lib/usage.js` — `entriesOf`
- Read: `lib/conversation.js` — `turnsOf` turn kinds `user` and `claude`
- Read: `lib/files.js` — the git helper and numstat parse this copies
- Read: `lib/station-v3-spend.js` — `spendOf`; a `by: 'session'` row's `key` is the session id
- Test: `tests/station-v3-card.test.js`

**Interfaces:**
- Consumes: `spendOf(model: object, q: { days?: number, by?: By, account?: string, row?: string }, nowMs: number) → SpendPayload` (group B, `lib/station-v3-spend.js`)
- Produces: `tabOf(root: string, id: string, tab: string, opts: { model: object, memo: Map, nowMs?: number }) → TabPayload|null`; and inside the module, for Task 2: `tickOf(opts) → number|null`, `changesOf(root, id, data, memo) → { key, tree, base, items: { path, adds, dels, isNew }[], diff }`, `chatOf(id, data, memo) → { key, n: number, tail: { who, at, text }[] }`, `dispatchOf(id, data, memo) → { agent, model, at, usd, desc }[]`, `DIFF_MAX`, `CHAT_MAX`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Measure the caps first. Run this and check the most-messages count is still under a few thousand and the last 300 stay near 200 KB:

```sh
node -e "const fs=require('fs'),p=require('path'),os=require('os'),u=require('./lib/usage.js'),c=require('./lib/conversation.js');const r=p.join(os.homedir(),'.claude','projects');let b={n:0};for(const d of fs.readdirSync(r)){let ns=[];try{ns=fs.readdirSync(p.join(r,d))}catch(e){}for(const n of ns.filter(x=>x.endsWith('.jsonl'))){const f=p.join(r,d,n);if(fs.statSync(f).size<5e6)continue;const m=c.turnsOf(u.entriesOf(f)||[],{}).turns.filter(t=>t.kind==='user'||t.kind==='claude');if(m.length>b.n)b={n:m.length,f,last:Buffer.byteLength(JSON.stringify(m.slice(-300)))}}}console.log(b.n,'messages',b.last,'B last 300',b.f)"
```

Expected on 11-27: `329 messages 138321 B last 300`. If the last 300 exceed 400 KB, report it rather than changing `CHAT_MAX`.

2. Write the failing tests. In `tests/station-v3-card.test.js`, write:

```js
'use strict';
// Station v3 §1 (docs/90-agent/plans/2026-11-27-station-v3-design.md): lib/station-v3-card.js answers
// one task's tabs, gate and card from focusOf's one-entry read, never a gather.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const handoff = require('../lib/handoff.js');
const detail = require('../lib/detail.js');
const card = require('../lib/station-v3-card.js');
const tmp = require('./tmp.js');

const SID = 'cccccccc-3333-4333-8333-333333333333';
const line = (o) => JSON.stringify(o) + '\n';

// A git checkout holding one tracked file, then a session begun after that commit which claims it,
// an ignored handoff note and a directory; its configDir holds no transcript unless `talk` writes one.
function fixture(extra) {
    const root = tmp('fankeel-v3card-');
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: root, stdio: 'ignore' });
    g('init', '-q');
    g('config', 'core.autocrlf', 'false');
    fs.writeFileSync(path.join(root, '.gitignore'), '.fankeel/\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'one\ntwo\nthree\n');
    g('add', '.');
    g('commit', '-q', '-m', 'base');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    const data = Object.assign({
        active: true, task: 'v3 card fixture', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        started: new Date(Date.now() + 5000).toISOString(), claims: ['a.txt', '.fankeel/build/note.md', 'docs'],
        configDir: path.join(root, 'cfg'), notes: ['first note'],
    }, extra);
    registry.writeSession(root, SID, data);
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'note.md'), 'new one\nnew two\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'one\nTWO\nthree\n');
    return { root, data };
}

// The session's transcript under cfg/projects/<slug>/, `n` typed messages each answered once.
function talk(f, n) {
    const dir = path.join(f.data.configDir, 'projects', 'F--v3');
    fs.mkdirSync(dir, { recursive: true });
    let text = '';
    for (let i = 0; i < n; i++) {
        const at = new Date(Date.UTC(2026, 10, 27, 9, 0, i)).toISOString();
        text += line({ type: 'user', timestamp: at, message: { role: 'user', content: 'message ' + i } });
        text += line({ type: 'assistant', timestamp: at, requestId: 'r' + i, message: { id: 'm' + i, model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'reply ' + i }], usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0 } } });
    }
    fs.writeFileSync(path.join(dir, SID + '.jsonl'), text);
    return dir;
}

test('files lists each claimed file with its counts since the task began; a new ignored one is all added', () => {
    const f = fixture();
    const got = card.tabOf(f.root, SID, 'files', {});
    assert.deepEqual(got, { tab: 'files', items: [{ path: 'a.txt', adds: 1, dels: 1 }, { path: '.fankeel/build/note.md', adds: 2, dels: 0 }] });
});

test('a held files answer is read again once a claimed file changes', () => {
    const f = fixture();
    const memo = new Map();
    assert.equal(card.tabOf(f.root, SID, 'files', { memo }).items[0].adds, 1);
    fs.writeFileSync(path.join(f.root, 'a.txt'), 'one\nTWO\nthree\nfour\n');
    const later = new Date(Date.now() + 60e3);
    fs.utimesSync(path.join(f.root, 'a.txt'), later, later);
    assert.equal(card.tabOf(f.root, SID, 'files', { memo }).items[0].adds, 2);
});

test('diff is git\'s diff of the tracked files, then each new file as all added', () => {
    const f = fixture();
    const got = card.tabOf(f.root, SID, 'diff', {});
    assert.equal(got.tab, 'diff');
    assert.equal(got.truncated, false);
    assert.match(got.text, /^\+TWO$/m);
    assert.match(got.text, /^-two$/m);
    assert.match(got.text, /^\+\+\+ b\/\.fankeel\/build\/note\.md$/m);
    assert.match(got.text, /^\+new two$/m);
});

test('a diff over 200 KB is cut at a whole line and says truncated', () => {
    const f = fixture();
    fs.writeFileSync(path.join(f.root, '.fankeel', 'build', 'note.md'), ('y'.repeat(99) + '\n').repeat(3000));
    const got = card.tabOf(f.root, SID, 'diff', {});
    assert.equal(got.truncated, true);
    assert.ok(Buffer.byteLength(got.text) <= card.DIFF_MAX);
    assert.match(got.text, /\n$/);
});

test('chat is the last 300 messages, oldest first, and says how many were left out', () => {
    const f = fixture();
    talk(f, 160);
    const got = card.tabOf(f.root, SID, 'chat', {});
    assert.equal(got.items.length, card.CHAT_MAX);
    assert.equal(got.truncated, true);
    assert.deepEqual(got.items[0], { who: 'user', at: Date.UTC(2026, 10, 27, 9, 0, 10), text: 'message 10' });
    assert.equal(got.items[got.items.length - 1].who, 'assistant');
});

test('a session with no transcript has an empty chat and no dispatches', () => {
    const f = fixture();
    assert.deepEqual(card.tabOf(f.root, SID, 'chat', {}), { tab: 'chat', items: [], truncated: false });
    assert.deepEqual(card.tabOf(f.root, SID, 'dispatch', {}), { tab: 'dispatch', items: [] });
});

test('dispatch lists each agent with its type, model and the description it was sent with', () => {
    const f = fixture();
    const dir = talk(f, 1);
    const sub = path.join(dir, SID, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-a1.jsonl'), line({ type: 'assistant', isSidechain: true, requestId: 'x1', timestamp: '2026-11-27T09:05:00.000Z',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 0 } } }));
    fs.writeFileSync(path.join(sub, 'agent-a1.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer', description: 'review the plan' }));
    const got = card.tabOf(f.root, SID, 'dispatch', {});
    assert.equal(got.items.length, 1);
    assert.equal(got.items[0].agent, 'fankeel-reviewer');
    assert.equal(got.items[0].model, 'claude-sonnet-5-5');
    assert.equal(got.items[0].desc, 'review the plan');
    assert.equal(got.items[0].at, Date.parse('2026-11-27T09:05:00.000Z'));
});

test('spend is spendOf over 90 days by session with this session selected, on the model\'s clock', () => {
    const f = fixture();
    const NOW = Date.UTC(2026, 10, 27, 9);
    const cost = { input: 1, output: 2, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    const model = { generatedAt: new Date(NOW).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [
        { sessionId: SID, task: 'v3 card fixture', detail: { days: [{ day: detail.dayOf(NOW), stage: 'design', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost }] } },
    ] }] };
    const got = card.tabOf(f.root, SID, 'spend', { model });
    assert.equal(got.tab, 'spend');
    assert.equal(got.spend.days, 90);
    assert.equal(got.spend.by, 'session');
    assert.equal(got.spend.selected, SID);
    assert.equal(got.spend.total, 3);
    assert.equal(got.spend.detail.daily[89].day, detail.dayOf(NOW));
    assert.equal(card.tabOf(f.root, SID, 'spend', { model, nowMs: NOW - 864e5 }).spend.detail.daily[89].day, detail.dayOf(NOW - 864e5));
});

test('an unknown tab, an unknown id and a non-id are null', () => {
    const f = fixture();
    assert.equal(card.tabOf(f.root, SID, 'replay', {}), null);
    assert.equal(card.tabOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', 'files', {}), null);
    assert.equal(card.tabOf(f.root, '../x', 'files', {}), null);
});
```

The chat test writes 160 user and 160 assistant lines, 320 messages, so the first kept is `message 10`.

3. Run it and watch it fail:

```
node --test tests/station-v3-card.test.js
```

Expected: `Cannot find module '../lib/station-v3-card.js'`.

4. Write the module. In `lib/station-v3-card.js`, write:

```js
'use strict';
// Station v3 §1 (docs/90-agent/plans/2026-11-27-station-v3-design.md): one task's card, its five
// tabs and its gate, for /station/v3/s/<id>/*. Built from lib/station.js `focusOf`, which reads one
// entry, its plans and its handoff with no gather. Git and the transcript are read only when asked,
// and held in `opts.memo` under a `v3:` key while the files they came from keep their stat.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const registry = require('./registry.js');
const handoff = require('./handoff.js');
const detail = require('./detail.js');
const usage = require('./usage.js');
const conversation = require('./conversation.js');
const { spendOf } = require('./station-v3-spend.js');

// TabPayload's caps (index 共用介面). Measured 11-27: of 503 transcripts the most messages is 329
// (148,717 B as items, its last 300 138,321 B); the most-claimed task's 60 files are 1,057,113 B.
// CHAT_BYTES keeps 300 long messages under the same 200 KB as the diff.
const DIFF_MAX = 200 * 1024;
const CHAT_MAX = 300;
const CHAT_BYTES = 200 * 1024;
const TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
// git's empty tree: the base of a task begun before its repository's first commit.
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
// Paths per git call, under Windows' 32,767-character command line.
const CHUNK = 100;

// lib/files.js git(): status 1 with output is an answer (`git diff` exits 1 on a difference).
function git(dir, args) {
    try {
        return cp.execFileSync('git', ['--literal-pathspecs', ...args], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) {
        return e && e.status === 1 && typeof e.stdout === 'string' ? e.stdout : null;
    }
}

const chunks = (list) => {
    const out = [];
    for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
    return out;
};
// `size:mtime` of a file, `dir` for a directory, `-` for nothing there: the memo keys' unit.
const statOf = (f) => {
    try {
        const st = fs.statSync(f);
        return st.isDirectory() ? 'dir' : st.size + ':' + Math.floor(st.mtimeMs);
    } catch (e) {
        return '-';
    }
};
const lineCount = (text) => (text ? text.replace(/\r?\n$/, '').split(/\r?\n/).length : 0);
const readText = (f) => {
    try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; }
};
// The clock a body is measured from: the caller's `nowMs`, else the model's `generatedAt`, never
// Date.now(), so one model gives one body and group D's ETag gets its 304. null with neither.
const tickOf = (o) => {
    if (o && Number.isFinite(o.nowMs)) return o.nowMs;
    const at = Date.parse(o && o.model && o.model.generatedAt);
    return Number.isFinite(at) ? at : null;
};

// The commit the task started from: the newest in `tree` before `started` (lib/gatereport.js baseOf).
function baseOf(tree, data) {
    const started = typeof data.started === 'string' ? data.started.replace(/\.\d+Z$/, 'Z') : '';
    const sha = started ? String(git(tree, ['rev-list', '-1', '--before=' + started, 'HEAD']) || '').trim() : '';
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : EMPTY_TREE;
}

// Each claim that names a file, posix and relative to the checkout `tree`. A claim is read against
// the root and, for a session in a project, root/project (lib/station.js focusKey); the one on disk
// is taken, else the first inside the checkout (a file the task deleted). Directories are skipped.
function claimedRels(root, data, tree) {
    const out = [];
    for (const c of registry.claimsOf(data)) {
        const tries = [path.resolve(root, c)];
        if (typeof data.project === 'string' && data.project) tries.push(path.resolve(root, data.project, c));
        const inside = tries.map((abs) => ({ abs, rel: path.relative(tree, abs).split(path.sep).join('/') }))
            .filter((t) => t.rel && !t.rel.startsWith('..') && !path.isAbsolute(t.rel));
        const pick = inside.find((t) => statOf(t.abs) !== '-') || inside[0];
        if (pick && statOf(pick.abs) !== 'dir' && !out.includes(pick.rel)) out.push(pick.rel);
    }
    return out;
}

// The task's changed files since its base: git's counts for each tracked one, and a claimed file
// git does not track (a handoff under the ignored .fankeel/build/, a file not yet added) as all
// added. An unchanged tracked file is left out. Held per session while every claimed file keeps
// its stat; the diff text is filled in on the same object when the diff tab first asks.
function changesOf(root, id, data, memo) {
    const tree = handoff.baseFor(root, data);
    const rels = claimedRels(root, data, tree);
    const key = rels.map((r) => r + '@' + statOf(path.join(tree, r))).join('|');
    const slot = 'v3:changes|' + root + '|' + id;
    const held = memo ? memo.get(slot) : null;
    if (held && held.key === key) return held;
    const base = rels.length ? baseOf(tree, data) : EMPTY_TREE;
    const tracked = new Set();
    const counts = new Map();
    for (const part of chunks(rels)) {
        for (const p of String(git(tree, ['ls-files', '-z', '--', ...part]) || '').split('\0')) if (p) tracked.add(p);
        const nums = git(tree, ['diff', '--numstat', '-z', '--no-renames', '--relative', base, '--', ...part]);
        for (const rec of String(nums || '').split('\0')) {
            const m = /^(-|\d+)\t(-|\d+)\t([\s\S]+)$/.exec(rec.replace(/^\n/, ''));
            if (m) counts.set(m[3], { adds: m[1] === '-' ? 0 : Number(m[1]), dels: m[2] === '-' ? 0 : Number(m[2]) });
        }
    }
    const items = [];
    for (const rel of rels) {
        if (counts.has(rel)) {
            items.push(Object.assign({ path: rel, isNew: false }, counts.get(rel)));
            continue;
        }
        if (tracked.has(rel)) continue;
        const text = readText(path.join(tree, rel));
        if (text === null) continue;
        items.push({ path: rel, adds: text.includes('\0') ? 0 : lineCount(text), dels: 0, isNew: true });
    }
    const out = { key, tree, base, items, diff: null };
    if (memo) memo.set(slot, out);
    return out;
}

// The diff tab's text: git's unified diff of the tracked files, then each new file as all added,
// cut at a whole line once DIFF_MAX bytes are reached.
function diffTextOf(ch) {
    if (ch.diff) return ch.diff;
    const parts = [];
    let bytes = 0;
    let truncated = false;
    const put = (s) => {
        if (truncated || !s) return;
        const b = Buffer.byteLength(s);
        if (bytes + b <= DIFF_MAX) {
            parts.push(s);
            bytes += b;
            return;
        }
        truncated = true;
        for (const l of s.split('\n')) {
            const lb = Buffer.byteLength(l) + 1;
            if (bytes + lb > DIFF_MAX) break;
            parts.push(l + '\n');
            bytes += lb;
        }
    };
    const old = ch.items.filter((f) => !f.isNew).map((f) => f.path);
    for (const part of chunks(old)) {
        put(git(ch.tree, ['diff', '--no-color', '--no-ext-diff', '--no-renames', '--relative', '-U3', ch.base, '--', ...part]) || '');
    }
    for (const f of ch.items.filter((x) => x.isNew)) {
        if (truncated) break;
        const text = readText(path.join(ch.tree, f.path));
        if (text === null) continue;
        const head = 'diff --git a/' + f.path + ' b/' + f.path + '\nnew file\n--- /dev/null\n+++ b/' + f.path + '\n';
        if (text.includes('\0')) {
            put(head + 'Binary file\n');
            continue;
        }
        const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
        put(head + '@@ -0,0 +1,' + lines.length + ' @@\n' + lines.map((l) => '+' + l).join('\n') + '\n');
    }
    ch.diff = { text: parts.join(''), truncated };
    return ch.diff;
}

// The transcript Claude Code filed under the entry's config dir, else the entry's own `transcript`
// (lib/detail.js findTranscript).
function transcriptFor(id, data) {
    const own = typeof data.transcript === 'string' && data.transcript && statOf(data.transcript) !== '-' ? data.transcript : null;
    return detail.transcriptOf(typeof data.configDir === 'string' ? data.configDir : '', id) || own;
}

// What the user typed and what Claude wrote back (lib/conversation.js turnsOf, no tools): how many
// there are, and the last CHAT_MAX. Held while lib/detail.js keyOf says the transcript is the same.
function chatOf(id, data, memo) {
    const file = transcriptFor(id, data);
    if (!file) return { key: null, n: 0, tail: [] };
    const key = detail.keyOf(file);
    const slot = 'v3:chat|' + id;
    const held = memo ? memo.get(slot) : null;
    if (held && held.key === key) return held;
    const said = conversation.turnsOf(usage.entriesOf(file) || [], {}).turns.filter((t) => t.kind === 'user' || t.kind === 'claude');
    const tail = said.slice(-CHAT_MAX).map((t) => {
        const at = Date.parse(t.at);
        return { who: t.kind === 'user' ? 'user' : 'assistant', at: Number.isFinite(at) ? at : 0, text: t.text };
    });
    const out = { key, n: said.length, tail };
    if (memo) memo.set(slot, out);
    return out;
}

// The chat tab: the tail, its oldest tenth dropped at a time while it is over CHAT_BYTES.
function chatTab(chat) {
    let items = chat.tail;
    let truncated = chat.n > items.length;
    while (items.length > 1 && Buffer.byteLength(JSON.stringify(items)) > CHAT_BYTES) {
        items = items.slice(Math.ceil(items.length / 10));
        truncated = true;
    }
    return { tab: 'chat', items, truncated };
}

// Each agent the session ran, oldest first, from lib/detail.js detailOf's cached rows: its type
// without the plugin namespace, its model, its first request, its cost (null where nothing it ran
// is priced: `cost` is null then, lib/detail.js rowCost) and the description it was sent with.
function dispatchOf(id, data, memo) {
    const got = detail.detailOf(typeof data.configDir === 'string' ? data.configDir : '', id, data, { memo });
    const rows = got && got.detail && Array.isArray(got.detail.rows) ? got.detail.rows : [];
    return rows.map((r) => ({
        agent: String(r.agentType || '').replace(/^[^:]+:/, '') || (r.surface === 'workflow' ? 'workflow' : 'agent'),
        model: r.model || r.alias || null,
        at: Number.isFinite(r.from) ? r.from : 0,
        usd: r.cost && Number.isFinite(r.usd) ? r.usd : null,
        desc: String(r.label || ''),
    })).sort((a, b) => a.at - b.at);
}

// One tab of one session, read when the tab opens; null for an unknown tab or a session with no entry.
function tabOf(root, id, tab, opts) {
    const o = opts || {};
    if (!TABS.includes(tab) || !registry.sessionPath(root, id)) return null;
    const data = registry.readSession(root, id);
    if (!data) return null;
    const memo = o.memo instanceof Map ? o.memo : null;
    if (tab === 'files' || tab === 'diff') {
        const ch = changesOf(root, id, data, memo);
        if (tab === 'files') return { tab, items: ch.items.map((f) => ({ path: f.path, adds: f.adds, dels: f.dels })) };
        return Object.assign({ tab }, diffTextOf(ch));
    }
    if (tab === 'chat') return chatTab(chatOf(id, data, memo));
    if (tab === 'dispatch') return { tab, items: dispatchOf(id, data, memo) };
    // B keys a `by: 'session'` row on the session id. No tick: spendOf takes today itself.
    const tick = tickOf(o);
    return { tab, spend: spendOf(o.model || { registries: [] }, { days: 90, by: 'session', row: id }, tick === null ? undefined : tick) };
}

module.exports = { tabOf, tickOf, changesOf, chatOf, dispatchOf, DIFF_MAX, CHAT_MAX };
```

5. Run it and watch it pass:

```
node --test tests/station-v3-card.test.js
```

Expected: 9 tests pass.

6. Commit: `git add lib/station-v3-card.js tests/station-v3-card.test.js` then `git commit -m "feat: station v3 card tabs — files, diff, chat, dispatch, spend"`.

## Task 2: gateOf and cardOf

**Files:**
- Modify: `lib/station-v3-card.js` — `gateFrom`, `gateOf`, `waiting`, `stagesOf`, `rowOf`, `cardOf`; the export line
- Read: `lib/station.js` — `focusOf` (:1436) and the row `focusRowOf` (:1376) builds; gather's `stages` windows (:764-780)
- Read: `lib/gatereport.js` — `read`'s `{ stage, path, gate, parts }` and `parts.spec`, `parts.mockup`, `parts.planPath`
- Read: `lib/handoff.js` — `answerPath`, `lapOf`, `handoffPath`, `answeredOf`, `answersSince`
- Read: `lib/registry.js` — `readSession`, `nextOf`
- Read: `lib/plain.js` — `stripPlain`
- Read: `lib/json.js` — `readObject`
- Read: `lib/station-v3.js` — `sessionsOf`, whose `q` matches the full session id and whose third argument is the tick
- Read: `hooks/gate.js` — `stationAnswers` writes the pending file and removes it when the wait ends (:147-167)
- Test: `tests/station-v3-card.test.js`

**Interfaces:**
- Consumes: `sessionsOf(model: object, q: { cursor?: string, limit?: number, q?: string, state?: 'all'|'live'|'stale'|'down' }, nowMs: number) → SessionsPage` (group A, `lib/station-v3.js`); `Row` and `GateSummary` (group A, index 共用介面); from Task 1 `tickOf(opts) → number|null`, `changesOf(root, id, data, memo) → { key, tree, base, items: { path, adds, dels, isNew }[], diff }`, `chatOf(id, data, memo) → { key, n: number, tail: { who, at, text }[] }`, `dispatchOf(id, data, memo) → { agent, model, at, usd, desc }[]`
- Produces: `cardOf(root: string, id: string, opts: { model: object, memo: Map, nowMs?: number }) → Card|null`; `gateOf(root: string, id: string, opts: { memo: Map }) → GateSummary|null`, its `root` the `root` given

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/station-v3-card.test.js`, below the Task 1 tests, add:

```js
// The design report this fixture's session waits at, with the gate block a stage agent files.
const GATE = {
    plain: { done: '畫了五份 mockup。', result: '先做 /v3。', decide: '收下 spec。', risk: '沒有。' },
    questions: [{ header: 'Design→Plan', question: 'Design -> Plan | fankeel : 照 spec 進 plan？', multiSelect: false,
        options: [{ label: 'Go to Plan (Recommended)', description: '收下 spec。' }, { label: 'Stay in Design', description: '再改。' }] }],
    next: '看完 spec 再決定',
};
function gated(extra) {
    const f = fixture(extra);
    const write = (file, text) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
    };
    write(handoff.handoffPath(f.root, f.data, 'survey', 1), 'what is already here\n');
    write(handoff.answerPath(f.root, f.data, 'survey', 1), JSON.stringify({ answers: { 'Survey -> Design | fankeel : 進 design？': 'Go to Design (Recommended)' } }));
    const report = handoff.handoffPath(f.root, f.data, 'design', 1);
    write(report, 'Approach: v3 first.\nspec: docs/x-design.md\n\n```json gate\n' + JSON.stringify(GATE, null, 2) + '\n```\n');
    const past = new Date(Date.now() - 60e3);
    fs.utimesSync(report, past, past);
    return Object.assign(f, { report });
}

test('gateOf reads the question, options, plain lines, basis and last answer off the stage report', () => {
    const f = gated();
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.id, SID);
    assert.equal(got.sid8, 'cccccccc');
    assert.equal(got.root, f.root);
    assert.equal(got.stage, 'design');
    assert.equal(got.header, 'Design→Plan');
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.deepEqual(got.options[0], { label: 'Go to Plan (Recommended)', description: '收下 spec。', recommended: true });
    assert.equal(got.options[1].recommended, false);
    assert.equal(got.plain.decide, '收下 spec。');
    assert.equal(got.next, '看完 spec 再決定');
    assert.match(got.basis[0].path, /design\.md$/);
    assert.equal(got.basis[1].path, 'docs/x-design.md');
    assert.equal(got.lastAnswer.text, 'Go to Design (Recommended)');
    assert.ok(got.askedAt > 0);
});

test('gateOf is null with no gate block, and for an unknown id', () => {
    const f = fixture();
    assert.equal(card.gateOf(f.root, SID, {}), null);
    assert.equal(card.gateOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', {}), null);
});

test('cardOf: the route with state, outputs and decisions, the waiting gate, notes and counts', () => {
    const f = gated();
    const got = card.cardOf(f.root, SID, { model: null });
    assert.equal(got.row.id, SID);
    assert.equal(got.row.task, 'v3 card fixture');
    assert.equal(got.row.usd, null);
    assert.deepEqual(got.stages.map((s) => s.state), ['done', 'now', 'todo', 'todo', 'todo', 'todo']);
    assert.equal(got.stages[0].decision, 'Go to Design (Recommended)');
    assert.match(got.stages[0].outputs[0], /survey\.md$/);
    assert.deepEqual(got.stages[2].outputs, []);
    assert.equal(got.stages[0].ms, null, 'no gathered row: no clock windows');
    assert.equal(got.gate.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.deepEqual(got.notes, ['first note']);
    assert.deepEqual(got.counts, { files: 2, diffLines: 4, chat: 0, dispatch: 0 });
    assert.ok(Buffer.byteLength(JSON.stringify(got)) < 100 * 1024);
});

test('an answer written after the report clears the card\'s gate; gateOf still returns it with that answer', () => {
    const f = gated();
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { 'Design -> Plan | fankeel : 照 spec 進 plan？': 'Go to Plan (Recommended)' } }));
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
    assert.equal(card.gateOf(f.root, SID, {}).lastAnswer.text, 'Go to Plan (Recommended)');
});

test('a hook-held question with no gate block: gateOf returns it while held and null once answered', () => {
    const f = fixture();
    const held = handoff.pendingPath(f.root, f.data, 'design');
    const now = Date.now();
    fs.writeFileSync(held, JSON.stringify({ questions: GATE.questions, at: now, until: now + 600e3 }) + '\n');
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.equal(got.plain, null, 'no gate block, no plain lines');
    assert.equal(got.askedAt, now);
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate.question, got.question);
    // hooks/gate.js stationAnswers: the answer lands, then the pending file goes.
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { [GATE.questions[0].question]: 'Go to Plan (Recommended)' } }));
    fs.unlinkSync(held);
    assert.equal(card.gateOf(f.root, SID, {}), null);
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
});

test('a hook-held question over a filed gate block: gateOf still returns the filed gate once answered', () => {
    const f = gated();
    const held = handoff.pendingPath(f.root, f.data, 'design');
    const now = Date.now();
    fs.writeFileSync(held, JSON.stringify({ questions: GATE.questions, at: now, until: now + 600e3 }) + '\n');
    assert.equal(card.gateOf(f.root, SID, {}).lastAnswer.text, 'Go to Design (Recommended)');
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { [GATE.questions[0].question]: 'Go to Plan (Recommended)' } }));
    fs.unlinkSync(held);
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.equal(got.plain.decide, '收下 spec。');
    assert.equal(got.lastAnswer.text, 'Go to Plan (Recommended)');
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
});

test('a session that is down shows no waiting gate and its stage as done', () => {
    const f = gated({ active: false });
    const got = card.cardOf(f.root, SID, { model: null });
    assert.equal(got.gate, null);
    assert.equal(got.stages[1].state, 'done');
});

test('stage time and cost come from the gathered row\'s clock windows, an open one up to the model\'s clock', () => {
    const f = gated();
    const station = require('../lib/station.js');
    const row = Object.assign({}, station.focusOf(f.root, SID, {}).row, {
        stages: [{ stage: 'survey', from: 1000, to: 61000, usd: 3.32, waited: null }, { stage: 'design', from: 61000, to: null, usd: null, waited: null }],
    });
    const model = { generatedAt: new Date(181000).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [row] }] };
    const got = card.cardOf(f.root, SID, { model });
    assert.equal(got.row.id, SID);
    assert.equal(got.row.root, f.root);
    assert.equal(got.stages[0].ms, 60000);
    assert.equal(got.stages[0].usd, 3.32);
    assert.equal(got.stages[1].ms, 120000);
    assert.equal(got.stages[1].usd, null);
    assert.equal(card.cardOf(f.root, SID, { model, nowMs: 241000 }).stages[1].ms, 180000);
    assert.deepEqual(card.cardOf(f.root, SID, { model }), got, 'one model, one body');
});

test('cardOf is null for an unknown id', () => {
    const f = fixture();
    assert.equal(card.cardOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', { model: null }), null);
});
```

2. Run it and watch it fail:

```
node --test tests/station-v3-card.test.js
```

Expected: the Task 1 tests pass and the new ones fail with `card.gateOf is not a function`.

3. `lib/station-v3.js` `sessionsOf` searches `r.id`, so `q: id` finds the row (group A's test `q: '00000003'`). The code below still falls back to a focus-built row when the held model has not gathered the session.

4. Write the implementation. In `lib/station-v3-card.js`, below `const conversation = require('./conversation.js');`, add:

```js
const station = require('./station.js');
const v3 = require('./station-v3.js');
const { readObject } = require('./json.js');
const { stripPlain } = require('./plain.js');
```

5. In `lib/station-v3-card.js`, replace the line `module.exports = { tabOf, changesOf, chatOf, dispatchOf, DIFF_MAX, CHAT_MAX };` with:

```js
const mtimeOf = (f) => {
    try { return fs.statSync(f).mtimeMs; } catch (e) { return null; }
};
const routeOf = (data) => (Array.isArray(data.route) ? data.route.filter((s) => typeof s === 'string') : []);

// The newest answer any gate on the route got, as hooks/resume.js wrote it beside the handoffs: its
// answers joined, and the file's mtime. Null when no gate has been answered.
function lastAnswerOf(root, data) {
    let best = null;
    for (const stage of new Set(routeOf(data))) {
        for (let lap = 1; lap <= handoff.lapOf(data, stage); lap++) {
            const file = handoff.answerPath(root, data, stage, lap);
            const at = file ? mtimeOf(file) : null;
            if (at === null || (best && best.at >= at)) continue;
            const got = readObject(file);
            const a = got && got.answers;
            if (!a || typeof a !== 'object' || Array.isArray(a)) continue;
            const text = Object.values(a).map((v) => (Array.isArray(v) ? v.join(', ') : String(v))).join(' / ');
            if (text) best = { text, at };
        }
    }
    return best;
}

// What the gate rests on: the report itself, then the spec, mockup and plan file its parts name
// (lib/gatereport.js parseReport), each once.
function basisOf(report) {
    const out = [];
    const add = (p) => {
        const rel = String(p || '').replace(/`/g, '').trim();
        if (rel && !out.some((b) => b.path === rel)) out.push({ label: path.posix.basename(rel), path: rel });
    };
    if (report && !report.error) {
        const parts = report.parts || {};
        add(report.path);
        add(parts.spec);
        if (parts.mockup) add(parts.mockup.path);
        add(parts.planPath);
    }
    return out;
}

// GateSummary (index 共用介面): the question the hook holds while it waits (`row.pending`), else
// the one filed at the end of the stage's report (`detail.gate.gate`). Null with neither.
// A filed gate stays after it is answered, with that answer in `lastAnswer`. A hook-held question
// with no gate block exists only in the pending file, which hooks/gate.js stationAnswers removes
// once it is answered, so that gate is null afterwards; group G reads null as answered.
function gateFrom(root, id, data, focus) {
    const report = focus.detail.gate;
    const filed = report && !report.error && report.gate ? report.gate : null;
    const pending = focus.row.pending;
    const qs = pending && Array.isArray(pending.questions) && pending.questions.length ? pending.questions : filed ? filed.questions : null;
    const q = qs && qs[0];
    if (!q || typeof q !== 'object') return null;
    const p = filed && filed.plain && typeof filed.plain === 'object' ? filed.plain : null;
    const reportAt = report && !report.error && report.path ? mtimeOf(path.resolve(root, report.path)) : null;
    const label = (op) => String((op && op.label) || '');
    return {
        id, sid8: id.slice(0, 8), root,
        task: typeof data.task === 'string' ? data.task : '',
        stage: report && report.stage ? report.stage : (typeof data.stage === 'string' ? data.stage : ''),
        next: (filed && typeof filed.next === 'string' && filed.next) || registry.nextOf(data),
        header: typeof q.header === 'string' ? q.header : '',
        question: stripPlain(String(q.question || '')),
        options: (Array.isArray(q.options) ? q.options : []).map((op) => ({
            label: label(op), description: String((op && op.description) || ''), recommended: /\(Recommended\)/.test(label(op)),
        })),
        plain: p ? { done: String(p.done || ''), result: String(p.result || ''), decide: String(p.decide || ''), risk: String(p.risk || '') } : null,
        askedAt: Number.isFinite(data.gateAt) ? data.gateAt : pending && Number.isFinite(pending.at) ? pending.at : reportAt || 0,
        basis: basisOf(report),
        lastAnswer: lastAnswerOf(root, data),
    };
}

// The gate page's payload: a filed gate answered or not; a hook-held question with no gate block
// only while it is held (null once answered); null for an unknown id or a stage with no gate.
function gateOf(root, id, opts) {
    const o = opts || {};
    const focus = station.focusOf(root, id, { memo: o.memo });
    const data = focus ? registry.readSession(root, id) : null;
    return data ? gateFrom(root, id, data, focus) : null;
}

// Whether the gate still waits: the session is live and either the hook holds the question or the
// current lap's answer file is not newer than the report (handoff.answersSince).
function waiting(root, data, focus, gate) {
    if (!gate || data.active !== true) return false;
    if (focus.row.pending) return true;
    const report = focus.detail.gate;
    const at = report && !report.error && report.path ? mtimeOf(path.resolve(root, report.path)) : null;
    if (at === null) return false;
    const file = handoff.answerPath(root, data, data.stage, handoff.lapOf(data, data.stage));
    return !file || handoff.answersSince(file, at) === null;
}

// The route as the card draws it: done before the entry's stage (and that one too once the session
// is down), now at it, todo after. Time and cost are the gathered row's clock windows (lib/station.js
// gather `stages`), an open one up to `nowMs`, null where the stage has none. Outputs are the stage's handoff files on disk;
// the decision is the answer its gate got, the routing question's first (handoff.answeredOf `lead`).
function stagesOf(root, data, gathered, nowMs) {
    const route = routeOf(data);
    const cur = route.indexOf(data.stage);
    const down = data.active !== true;
    const windows = gathered && Array.isArray(gathered.stages) ? gathered.stages : [];
    const answers = handoff.answeredOf(root, data);
    return route.map((name, i) => {
        const state = i < cur || (down && i === cur) ? 'done' : i === cur ? 'now' : 'todo';
        const mine = windows.filter((w) => w.stage === name && Number.isFinite(w.from));
        // An open window runs to the tick; with no tick it adds nothing rather than read the clock.
        const ms = mine.length ? mine.reduce((n, w) => n + Math.max(0, (Number.isFinite(w.to) ? w.to : nowMs === null ? w.from : nowMs) - w.from), 0) : null;
        const priced = mine.filter((w) => Number.isFinite(w.usd));
        const outputs = [];
        if (state !== 'todo') {
            for (let lap = 1; lap <= handoff.lapOf(data, name); lap++) {
                const f = handoff.handoffPath(root, data, name, lap);
                if (f && mtimeOf(f) !== null) outputs.push(path.relative(root, f).split(path.sep).join('/'));
            }
        }
        const said = answers.filter((a) => a.stage === name);
        const pick = said.filter((a) => a.lead).pop() || said.pop();
        return { name, state, ms, usd: priced.length ? priced.reduce((n, w) => n + w.usd, 0) : null, outputs, decision: pick ? pick.answer : null };
    });
}

// The gathered row of this session in the server's shared model, or null.
function gatheredOf(model, root, id) {
    for (const r of (model && model.registries) || []) {
        if (path.resolve(r.root) !== path.resolve(root)) continue;
        const s = (r.sessions || []).find((x) => x.sessionId === id);
        if (s) return s;
    }
    return null;
}

// The session's Row as lib/station-v3.js sessionsOf builds it, or, for a session the held model has
// not gathered yet, one built from focusOf's row with no spend and no stuck or clash marks.
// `nowMs` is the card's tick (tickOf), the clock sessionsOf measures `waitedMs` from.
function rowOf(model, id, r, last, nowMs) {
    const page = model ? v3.sessionsOf(model, { q: id, limit: 100 }, nowMs) : null;
    const hit = page ? page.rows.find((x) => x.id === id) : null;
    if (hit) return hit;
    const updated = typeof r.updated === 'number' ? r.updated : Date.parse(r.updated);
    const ended = r.ended && typeof r.ended.at === 'string' ? Date.parse(r.ended.at) : NaN;
    return {
        id, sid8: id.slice(0, 8), root: r.root, project: r.project, task: r.task,
        state: r.state, stage: r.stage || null, route: r.route, usd: null, waitedMs: null,
        endedAt: Number.isFinite(ended) ? ended : null, updatedAt: Number.isFinite(updated) ? updated : 0,
        flags: { stuck: false, clash: false, gate: Boolean(r.pending || r.gateAt), ask: !r.task },
        lastAnswer: last ? last.text : null,
    };
}

// One task's card (index 共用介面 `Card`); null for an id with no entry under `root`.
function cardOf(root, id, opts) {
    const o = opts || {};
    const memo = o.memo instanceof Map ? o.memo : null;
    const focus = station.focusOf(root, id, { memo });
    const data = focus ? registry.readSession(root, id) : null;
    if (!data) return null;
    const gate = gateFrom(root, id, data, focus);
    const ch = changesOf(root, id, data, memo);
    const tick = tickOf(o);
    return {
        row: rowOf(o.model || null, id, focus.row, gate ? gate.lastAnswer : lastAnswerOf(root, data), tick),
        stages: stagesOf(root, data, gatheredOf(o.model, root, id), tick),
        gate: waiting(root, data, focus, gate) ? gate : null,
        notes: Array.isArray(focus.row.notes) ? focus.row.notes : [],
        counts: {
            files: ch.items.length,
            diffLines: ch.items.reduce((n, f) => n + f.adds + f.dels, 0),
            chat: chatOf(id, data, memo).n,
            dispatch: dispatchOf(id, data, memo).length,
        },
    };
}

module.exports = { cardOf, tabOf, gateOf, tickOf, changesOf, chatOf, dispatchOf, DIFF_MAX, CHAT_MAX };
```

6. Run it and watch it pass:

```
node --test tests/station-v3-card.test.js
```

Expected: 18 tests pass. When the model test fails inside `sessionsOf` on the minimal model, read which field it needs. Add that field to the test's `row` from `lib/station.js` gather's row (:722-810), and do not change `rowOf`.

7. Commit: `git add lib/station-v3-card.js tests/station-v3-card.test.js` then `git commit -m "feat: station v3 card and gate payloads from focusOf"`.

## Coverage

| promise | task |
|---|---|
| `cardOf(root, id, opts)` builds one task card from `focusOf` (lib/station.js:1436), which reads one entry, its plans and its handoff without a full gather. It adds the memo row's spend. | Task 2 |
| `tabOf(root, id, tab, opts)` loads one tab on open: files, diff, chat, dispatch or spend. | Task 1 |
| `gateOf(root, id, opts)` returns the gate's question, its options with their descriptions, the plain lines, the basis links and the last answer. | Task 2 (with `root`, index 共用介面 `GateSummary`; answered: a filed gate stays, a hook-held one with no gate block is null) |
| A task card and the list's first page each load ≤100 KB | Task 2 (the card; the list's first page is group A's `sessionsOf`) |
| unverified: the tab payloads for diff and chat read the transcript. Their size on a long task (4,000 messages) is not measured; the plan's tab task measures it first. | Task 1 step 1, measured 11-27 in Risks |
