---
status: design-intent
task: task-20261127T011637
---

# Station v3 routes Implementation Plan (group D)

**Goal:** `scripts/station.js` answers the six `/station/v3/*` JSON routes with a weak ETag and 304, plus `/v3` (its `fk-nonce` meta filled with the server nonce) and `/station-v3/<file>`, with the tailnet rule `/v2` already follows.
**Architecture:** One route block below `/station/spend` turns the request into a call on A's `nowOf`/`sessionsOf`, B's `spendOf` and C's `cardOf`/`tabOf`/`gateOf`, and it answers through one `v3()` helper that hashes the body. The page side copies the `STATIC_V2`/`v2Shell` pattern (scripts/station.js:96-115, :738-749), and `v3Shell` also writes the run's nonce (:450) into `<meta name="fk-nonce" content="">`, which E1's `postForm` reads. It adds a tailnet redirect ahead of the policy check, because `/v3` is not in lib/remote.js `OPEN_GET`.
**Tech Stack:** Node >=22.13 (package.json `engines`), `node:http`, `node:crypto` (already required at scripts/station.js:37), `node:test` with `node:assert/strict`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"` (package.json:11). An implementer runs only `node --test tests/station-v3-routes.test.js`.
- `"engines": { "node": ">=22.13" }` (package.json:7-8). Add no dependencies: everything here is `node:` built-ins and files already in the repo.
- scripts/station.js is 2006 lines, which is over `READ_CAP` 1500 (lib/plantasks.js). Every `Modify:` names a line range. tests/plantasks-lint-cap.test.js:31 asserts that the file stays over the cap, so do not split it here.
- scripts/station.js style: `'use strict'`, 4-space indent, single quotes, and one `send`/`fail`/`json`/`redirect`/`noStore` per request (scripts/station.js:606-616). Routes return early with `return send(...)`.
- Tests call `serve()` in-process with `port: 0, idleMs: 60e3, open: false`, never `exitOnIdle` (scripts/station.js:588-595: an idle exit would end the test process with code 0). Temp dirs come from `tests/tmp.js`. The tailnet is faked with a `tailscaleRun` and a Host of the tailnet name, and a phone is paired through `lib/remote.js` (tests/station-mobile-route.test.js:55-101).
- v2's `/station/spend?from=&to=&top=` (scripts/station.js:872-893), `/station/station-data.js` (:750-776), `/`, `/v2`, `/m` and `POST /answer` (:1547-1583) stay byte-for-byte unchanged.
- No v3 route reads or serialises the full model into its answer. It hands `sharedModel()` (:566) to the group A/B/C builders and sends only what they return.
- The index's `## 共用介面` row "v3 HTTP paths" is the contract: `nowMs` = `Date.now()` floored to 15 s, the gate route returning the last gate, waiting or answered, and 200 `null` only with no gate report, the same `nowMs` to `nowOf`, `spendOf`, `cardOf` and `tabOf`, 400/405/500 without an ETag, `/v3` with `fk-nonce` filled.
- The release rule (bump, commit, plugin update) is the land stage's job, not this group's.

## Risks

- A, B or C builds a field from `Date.now()` instead of the `nowMs` it is given, so two polls in one tick differ and never get 304. This hits Task 1. Task 1's 304 test fails with the route in its message. The fix is in that group's module, recorded in the notes file, and not a reason to drop the ETag. `sessionsOf` takes the same floored `nowMs` as the other builders, so `Row.waitedMs` holds still inside one tick. The test serves with `memoMs: 60e3` so one gather holds for the whole file.
- gather sets a row's `gateAt` only from the entry's own `gateAt` (lib/station.js:787), which hooks/gate.js stamps. A's `isWaiting` reads it, so a held gate with no `gateAt` is not in `now.waiting`. This hits Task 1. The fixture's held entry writes `gateAt` beside its pending file.
- C's `gateOf` reads the pending file through `focusOf`'s `readPending` (lib/station.js:1446), which drops a held gate whose `until` has passed. This hits Task 1. The fixture writes `until: Date.now() + 300e3`, as tests/station-mobile-route.test.js:43 does, and Task 1 checks that `/gate` for the held session is non-null before it asserts the question.
- `assets/station-v3/` is not built until group M. This hits Task 2. `serve(opts)` reads `opts.v3Assets` (default `assets/station-v3/`), so the test writes its own built index.html, app.js and app.css under `tests/tmp.js` and serves an empty directory for the not-built case.
- Task 1 inserts below line 893, so Task 2's ranges (96-115, 619-750) hold only when Task 1 lands first. Both tasks write the same two files, so `ledger.js ready` serialises them in that order.

## Task 1: the six `/station/v3/*` JSON routes with ETag and 304

**Files:**
- Modify: `scripts/station.js:872-893` — a new route block inserted right after the `/station/spend` block ends (after line 893, before `/station/weekly`). The `/station/spend` lines are unchanged.
- Read: `lib/station-v3.js` — `nowOf`, `sessionsOf`, and the `root` of each `GateSummary` in `waiting` (group A)
- Read: `lib/station-v3-spend.js` — `spendOf` (group B)
- Read: `lib/station-v3-card.js` — `cardOf`, `tabOf`, `gateOf` (group C)
- Read: `lib/station.js` — gather's `gateAt` (:787) and `pending` (:784)
- Read: `tests/station-mobile-route.test.js` — the fixture, the fake tailscale and the paired-phone helpers copied below
- Read: `lib/handoff.js` — `pendingPath` for the held gate
- Test: `tests/station-v3-routes.test.js`

**Interfaces:**
- Consumes: `nowOf(model: object, nowMs: number) → NowPayload` and `sessionsOf(model: object, q: { cursor?: string, limit?: number, q?: string, state?: 'all'|'live'|'stale'|'down' }, nowMs: number) → SessionsPage` from `lib/station-v3.js`; `spendOf(model: object, q: { days?: number, by?: By, account?: string, row?: string }, nowMs: number) → SpendPayload` from `lib/station-v3-spend.js`; `cardOf(root: string, id: string, opts: { model: object, memo: Map, nowMs?: number }) → Card|null`, `tabOf(root: string, id: string, tab: string, opts: { model: object, memo: Map, nowMs?: number }) → TabPayload|null`, `gateOf(root: string, id: string, opts: { memo: Map }) → GateSummary|null` from `lib/station-v3-card.js`; `GateSummary.root: string` filled by group A (`NowPayload.waiting`) and by C's `gateOf`
- Produces: the v3 HTTP paths. `GET /station/v3/now.json → NowPayload`, `GET /station/v3/sessions?cursor=&limit=&q=&state= → SessionsPage`, `GET /station/v3/spend?days=&by=&account=&row= → SpendPayload`, `GET /station/v3/s/<id>/card → Card`, `GET /station/v3/s/<id>/tab/<tab> → TabPayload`, `GET /station/v3/s/<id>/gate → GateSummary | null`. Every 200 carries `content-type: application/json; charset=utf-8`, `ETag: W/"<sha1 hex of body>"` and `cache-control: no-store`. A matching `If-None-Match` gets `304` with an empty body. An unknown id gets 404 `{ "error": "no such session" }`, `/gate` answers `gateOf`'s result, the last gate whether still waiting or already answered (then `lastAnswer` is set), and 200 `null` only when the session has no gate report, a bad `state`, `limit`, `days`, `by` or tab gets 400 `{ "error": "…" }`, a non-GET gets 405, a builder that throws gets 500; none of these carries an ETag. Also `serve(opts)` reads `opts.clock: () => number` (default `Date.now`), and `nowMs` is `clock()` floored to `V3_TICK` = 15000 ms, passed the same to `nowOf`, `spendOf`, `cardOf` and `tabOf`. The test harness `fixture(on)`, `served(on, f, extra)`, `get(port, pathname, headers, method)`, `body(port, p)`, `phone(cfg)`, `TAILNET`, `Q` and the ids `HELD`, `DONE`, `NOBODY` are used by Task 2.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/station-v3-routes.test.js`, write:

```js
'use strict';
// Station v3's routes (docs/90-agent/plans/2026-11-27-station-v3-design.md §2): every /station/v3/*
// answer is JSON with a weak ETag of its body, a matching If-None-Match gets 304 with nothing after
// the headers, and an id no registry has is 404 { error: 'no such session' }. One live session holds
// a gate for the station, one has ended. The tailnet is faked as tests/station-mobile-route.test.js does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { pendingPath } = require('../lib/handoff.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NAME = 'ymlab-pc.tail1234.ts.net';
const HELD = 'abababab-1111-4111-8111-111111111111';
const DONE = 'cdcdcdcd-2222-4222-8222-222222222222';
const NOBODY = 'efefefef-3333-4333-8333-333333333333';
const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false,
    options: [{ label: '核准，進 plan (Recommended)', description: 'a' }, { label: '暫停', description: 'b' }] }];
// One clock for the whole file, so every request lands in the same V3_TICK.
const CLOCK = Date.now();
const TICK = Math.floor(CLOCK / 15000) * 15000;

// A built v3 front end as group M's build writes it: index.html with the empty nonce meta and
// relative references, and the two files it names.
function built() {
    const dir = tmp('fankeel-station-v3-built-');
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html><head><meta charset="utf-8">'
        + '<meta name="fk-nonce" content=""><link rel="stylesheet" href="./app.css"></head>'
        + '<body><div id="root"></div><script type="module" src="./app.js"></script></body></html>\n');
    fs.writeFileSync(path.join(dir, 'app.js'), 'console.log("v3");\n');
    fs.writeFileSync(path.join(dir, 'app.css'), 'body{margin:0}\n');
    return dir;
}

function fixture(on) {
    const base = tmp('fankeel-station-v3-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    // `gateAt` is what hooks/gate.js stamps while it waits; gather copies it (lib/station.js:787)
    // and group A's isWaiting reads it, so the held gate is in now.waiting.
    const held = { task: 'v3 測站 design', stage: 'design', route: ['survey', 'design', 'plan'], active: true, claims: [],
        started: new Date(CLOCK - 600e3).toISOString(), updated: new Date(CLOCK - 60e3).toISOString(), configDir: cfg,
        gateAt: CLOCK - 60e3 };
    registry.writeSession(r1, HELD, held);
    const file = pendingPath(r1, held, 'design');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ questions: Q, at: CLOCK - 60e3, until: Date.now() + 300e3 }));
    fs.writeFileSync(path.join(cfg, 'sessions', HELD + '.json'), JSON.stringify({ pid: process.pid, sessionId: HELD, cwd: r1, startedAt: CLOCK - 600e3 }));
    registry.writeSession(r1, DONE, { task: 'v3 已結束', stage: 'build', route: ['survey', 'build'], active: false, claims: [],
        started: new Date(CLOCK - 7200e3).toISOString(), updated: new Date(CLOCK - 3600e3).toISOString(), configDir: cfg,
        ended: { at: new Date(CLOCK - 3600e3).toISOString(), reason: 'exit' } });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: new Date(CLOCK - 7200e3).toISOString() }) + '\n');
    if (on) assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
    return { cfg, r1, v3: built() };
}

function fakeTailscale() {
    let proxy = null;
    return (args) => {
        const a = args.join(' ');
        if (a === 'status --json') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
        if (a === 'serve status --json') return { status: 0, stdout: proxy ? JSON.stringify({ Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: proxy } } } } }) : '{}', stderr: '' };
        const bg = /^serve --bg (\d+)$/.exec(a);
        if (bg) {
            proxy = 'http://127.0.0.1:' + bg[1];
            return { status: 0, stdout: '', stderr: '' };
        }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
    };
}

const get = (port, pathname, headers, method) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: method || 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

// `memoMs: 60e3` holds one gather for the whole test, so a body cannot move between two requests
// because the model was gathered again (scripts/station.js:554, sharedModel).
async function served(on, f, extra) {
    const fx = fixture(on);
    const s = await serve(Object.assign({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false,
        clock: () => CLOCK, v3Assets: fx.v3 }, on ? { tailscaleRun: fakeTailscale() } : {}, extra || {}));
    try {
        await f(Object.assign({ port: Number(new URL(s.url).port) }, fx));
    } finally {
        s.close();
    }
}
const TAILNET = { host: NAME };
function phone(cfg) {
    const now = Date.now();
    const got = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    assert.equal(got.ok, true);
    return { host: NAME, cookie: 'fk_device=' + got.token };
}
const sha = (text) => 'W/"' + crypto.createHash('sha1').update(text).digest('hex') + '"';
const body = async (port, p) => {
    const got = await get(port, p);
    assert.equal(got.status, 200, p + ' — ' + got.text);
    return JSON.parse(got.text);
};

const ROUTES = [
    '/station/v3/now.json',
    '/station/v3/sessions',
    '/station/v3/sessions?state=live&limit=10&q=' + encodeURIComponent('測站'),
    '/station/v3/spend',
    '/station/v3/spend?days=7&by=model',
    '/station/v3/s/' + HELD + '/card',
    '/station/v3/s/' + HELD + '/gate',
    '/station/v3/s/' + HELD + '/tab/files',
    '/station/v3/s/' + DONE + '/card',
    '/station/v3/s/' + DONE + '/gate',
];

test('every /station/v3 route answers JSON with a weak sha1 ETag of its body, and 304 with an empty body when If-None-Match matches', () => served(false, async (s) => {
    for (const p of ROUTES) {
        const first = await get(s.port, p);
        assert.equal(first.status, 200, p + ' — ' + first.text);
        assert.equal(first.headers['content-type'], 'application/json; charset=utf-8', p);
        assert.equal(first.headers.etag, sha(first.text), p);
        JSON.parse(first.text);
        const again = await get(s.port, p, { 'if-none-match': first.headers.etag });
        assert.equal(again.status, 304, p + ': nothing moved inside one tick, so the body is the same');
        assert.equal(again.text, '', p);
        assert.equal(again.headers.etag, first.headers.etag, p);
        const other = await get(s.port, p, { 'if-none-match': 'W/"0"' });
        assert.equal(other.status, 200, p);
        assert.equal(other.text, first.text, p);
    }
}));

test('the payloads carry the fixture: the held gate waits on the home with its root, both sessions page, the gate is the one asked', () => served(false, async (s) => {
    const root = path.resolve(s.r1);
    const now = await body(s.port, '/station/v3/now.json');
    assert.equal(now.at, TICK, 'nowOf gets the clock floored to 15 s');
    assert.deepEqual(now.waiting.map((g) => g.id), [HELD]);
    assert.equal(now.waiting[0].root, root, 'GateSummary.root, what postAnswer posts');
    assert.equal(now.counts.all, 2);
    const page = await body(s.port, '/station/v3/sessions');
    assert.deepEqual(page.rows.map((r) => r.id).sort(), [HELD, DONE].sort());
    assert.equal(page.total, 2);
    assert.equal(page.rows.find((r) => r.id === HELD).root, root);
    const live = await body(s.port, '/station/v3/sessions?state=live&q=' + encodeURIComponent('測站'));
    assert.deepEqual(live.rows.map((r) => r.id), [HELD]);
    const gate = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    assert.notEqual(gate, null, 'the held gate is waiting');
    assert.equal(gate.id, HELD);
    assert.equal(gate.root, root);
    assert.equal(gate.question, Q[0].question);
    assert.deepEqual(gate.options.map((o) => o.recommended), [true, false]);
    assert.equal(await body(s.port, '/station/v3/s/' + DONE + '/gate'), null, 'no gate report: 200 with null, not 404');
    const card = await body(s.port, '/station/v3/s/' + HELD + '/card');
    assert.equal(card.row.id, HELD);
    assert.deepEqual(Object.keys(card.counts).sort(), ['chat', 'diffLines', 'dispatch', 'files']);
    assert.equal((await body(s.port, '/station/v3/s/' + HELD + '/tab/files')).tab, 'files');
    const spend = await body(s.port, '/station/v3/spend?days=7&by=model');
    assert.deepEqual([spend.days, spend.by, spend.account], [7, 'model', null]);
    assert.equal((await body(s.port, '/station/v3/s/' + HELD + '/tab/spend')).spend.by, 'session');
}));

test('an id no registry has is 404 { error: no such session }; a bad tab or query is 400; a POST is 405; none has an ETag', () => served(false, async (s) => {
    for (const p of ['/card', '/gate', '/tab/files']) {
        const got = await get(s.port, '/station/v3/s/' + NOBODY + p);
        assert.equal(got.status, 404, p);
        assert.equal(got.headers['content-type'], 'application/json; charset=utf-8', p);
        assert.deepEqual(JSON.parse(got.text), { error: 'no such session' }, p);
        assert.equal(got.headers.etag, undefined, p);
    }
    for (const p of ['/station/v3/s/' + HELD + '/tab/bogus', '/station/v3/sessions?state=gone', '/station/v3/sessions?limit=0',
        '/station/v3/sessions?limit=101', '/station/v3/sessions?limit=2.5', '/station/v3/spend?days=14', '/station/v3/spend?by=colour']) {
        const got = await get(s.port, p);
        assert.equal(got.status, 400, p);
        assert.equal(typeof JSON.parse(got.text).error, 'string', p);
        assert.equal(got.headers.etag, undefined, p);
    }
    const post = await get(s.port, '/station/v3/now.json', {}, 'POST');
    assert.equal(post.status, 405);
    assert.equal(post.headers.etag, undefined);
}));
```

2. Run it and watch it fail. Every route still falls through to the server's 404:

```
node --test tests/station-v3-routes.test.js
```

3. Write the implementation. In `scripts/station.js`, right after the closing `}` of the `/station/spend` block (line 893) and before `if (req.method === 'GET' && url.pathname === '/station/weekly') {`, insert:

```js
        // Station v3 (docs/90-agent/plans/2026-11-27-station-v3-design.md §2): the small JSON answers the
        // /v3 pages poll instead of station-data.js, built by lib/station-v3.js, lib/station-v3-spend.js
        // and lib/station-v3-card.js. Each 200 carries a weak ETag of its body, and a request whose
        // If-None-Match names it gets 304 with nothing after the headers. `nowMs` is floored to V3_TICK and
        // handed to nowOf, sessionsOf, spendOf, cardOf and tabOf alike, so polls inside one tick with nothing moved build the same body. `opts.clock` is the tests' clock.
        // An error answer (400, 404, 405, 500) carries no ETag.
        const v3Hit = /^\/station\/v3\/(now\.json|sessions|spend|s\/([0-9A-Za-z-]+)\/(card|gate|tab\/([a-z]+)))$/.exec(url.pathname);
        if (v3Hit) {
            if (req.method !== 'GET') return fail(405, 'GET only');
            const V3_TICK = 15000;
            const V3_STATES = ['all', 'live', 'stale', 'down'];
            const V3_BY = ['task', 'kind', 'model', 'session', 'stage', 'agent'];
            const V3_TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
            const v3 = (code, value) => {
                const text = JSON.stringify(value);
                if (code !== 200) return send(code, 'application/json; charset=utf-8', text, noStore);
                const etag = 'W/"' + crypto.createHash('sha1').update(text).digest('hex') + '"';
                const head = Object.assign({ etag }, noStore);
                if (req.headers['if-none-match'] === etag) return send(304, null, undefined, head);
                return send(200, 'application/json; charset=utf-8', text, head);
            };
            const clock = typeof opts.clock === 'function' ? opts.clock : Date.now;
            const nowMs = Math.floor(clock() / V3_TICK) * V3_TICK;
            const q = url.searchParams;
            try {
                if (v3Hit[1] === 'now.json') return v3(200, require('../lib/station-v3.js').nowOf(sharedModel(), nowMs));
                if (v3Hit[1] === 'sessions') {
                    const state = q.get('state') || 'all';
                    if (!V3_STATES.includes(state)) return v3(400, { error: 'state is all, live, stale or down' });
                    const limit = q.get('limit') ? Number(q.get('limit')) : 50;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3.js').sessionsOf(sharedModel(),
                        { cursor: q.get('cursor') || undefined, limit, q: q.get('q') || '', state }, nowMs));
                }
                if (v3Hit[1] === 'spend') {
                    const days = q.get('days') ? Number(q.get('days')) : 30;
                    if (![7, 30, 90].includes(days)) return v3(400, { error: 'days is 7, 30 or 90' });
                    const by = q.get('by') || 'task';
                    if (!V3_BY.includes(by)) return v3(400, { error: 'by is ' + V3_BY.join(', ') });
                    return v3(200, require('../lib/station-v3-spend.js').spendOf(sharedModel(),
                        { days, by, account: q.get('account') || undefined, row: q.get('row') || undefined }, nowMs));
                }
                const id = v3Hit[2];
                const tab = v3Hit[4];
                if (tab !== undefined && !V3_TABS.includes(tab)) return v3(400, { error: 'tab is ' + V3_TABS.join(', ') });
                const root = focusRoot(id);
                if (!root) return v3(404, { error: 'no such session' });
                const card = require('../lib/station-v3-card.js');
                // gateOf's last gate, waiting or answered (its lastAnswer then set); null only when the
                // session has no gate report. No gate is an answer, not a miss: 200 with null.
                if (v3Hit[3] === 'gate') return v3(200, card.gateOf(root, id, { memo: focusMemo }));
                const with3 = { model: sharedModel(), memo: focusMemo, nowMs };
                const out = tab === undefined ? card.cardOf(root, id, with3) : card.tabOf(root, id, tab, with3);
                return out ? v3(200, out) : v3(404, { error: 'no such session' });
            } catch (e) {
                process.stderr.write('station: ' + url.pathname + ' — ' + (e && e.stack || e) + '\n');
                return v3(500, { error: String(e && e.message || e) });
            }
        }
```

4. Run it and watch it pass:

```
node --test tests/station-v3-routes.test.js
```

   When a route's 304 assertion fails, diff the two bodies. A field that moved with no file moving is being read from `Date.now()` inside that group's builder. Write it to `docs/90-agent/plans/2026-11-27-station-v3-d-routes-notes.md` for that group, and do not drop the ETag. When `now.waiting[0].root` or `gate.root` is undefined, group A's waiting gates or group C's `gateOf` do not carry `root` yet (index `GateSummary`); report it rather than dropping the assertion.

5. Commit:

```
git add scripts/station.js tests/station-v3-routes.test.js
git commit -m "feat(station): /station/v3 JSON routes with ETag and 304"
```

## Task 2: `/v3` with the nonce, `/station-v3/<file>` and the tailnet rule

**Files:**
- Modify: `scripts/station.js:96-115` — `V3_ASSETS`, `STATIC_V3`, `v3File`, `v3Shell`, `V3_MISSING` after `V2_MISSING` (line 115)
- Modify: `scripts/station.js:619-750` — the tailnet `/v3` redirect after the `421` line (624), `/v3` in the restart-on-stale test (729), and the `/v3` serving block after the v2 block (after 749)
- Read: `scripts/station.js` — the run's `nonce` (:450) and `formOf`'s check of it (:697-708), which `POST /answer` (:1547) runs
- Read: `assets/station-v3/` — group M's build output, the default `opts.v3Assets`; the test never reads or writes it
- Read: `lib/remote.js` — `OPEN_GET` (:29) has `/v2` and not `/v3`, and `policy` (:67-68) makes every other GET `device`
- Read: `assets/station-v2/index.html` — the `src="app.`/`href="app.` references `v3Shell` rewrites the same way
- Test: `tests/station-v3-routes.test.js`

**Interfaces:**
- Consumes: Task 1's `served(on, f, extra)`, `get(port, pathname, headers, method)`, `body(port, p)`, `phone(cfg)`, `TAILNET`, `Q`, `HELD`, the `fs`/`path`/`http`/`tmp` requires in `tests/station-v3-routes.test.js`, and `v3()`'s 200/401 behaviour on `/station/v3/now.json`; `GateSummary.root` and `GateSummary.id` from `/station/v3/s/<id>/gate`
- Produces: `GET /v3 → index.html` from `opts.v3Assets` (default `assets/station-v3/`) with `src="app.`/`href="app.` (or a leading dot-slash form of them) pointed at `/station-v3/app.`, and `<meta name="fk-nonce" content="">` filled with this run's nonce, as `text/html; charset=utf-8`; `GET /station-v3/<index.html|app.js|app.css>`; 404 `no such asset: station v3 is not built (npm --prefix station-ui run build)` when the file is missing. Through the tailnet, `/v3` without `?full=1` from a paired device is 303 to `/m`. `serve(opts)` reads `opts.v3Assets: string`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. At the end of `tests/station-v3-routes.test.js`, append:

```js
const post = (port, pathname, fields) => new Promise((resolve, reject) => {
    const text = new URLSearchParams(fields).toString();
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': Buffer.byteLength(text) } }, (res) => {
        let out = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { out += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: out }));
    });
    req.on('error', reject);
    req.end(text);
});

test('/v3 is the built index.html with its files under /station-v3/; no other name under /station-v3/ is served', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 200);
    assert.equal(page.headers['content-type'], 'text/html; charset=utf-8');
    const files = [...page.text.matchAll(/(?:src|href)="\/(station-v3\/app\.(?:js|css))"/g)].map((m) => m[1]).sort();
    assert.deepEqual(files, ['station-v3/app.css', 'station-v3/app.js'], 'both relative references point at /station-v3/');
    const js = await get(s.port, '/station-v3/app.js');
    assert.equal(js.status, 200);
    assert.equal(js.headers['content-type'], 'text/javascript; charset=utf-8');
    assert.equal((await get(s.port, '/station-v3/app.css')).headers['content-type'], 'text/css; charset=utf-8');
    for (const p of ['/station-v3/package.json', '/station-v3/app.js.map', '/station-v3/editor.js']) assert.notEqual((await get(s.port, p)).status, 200, p);
    const v2 = await get(s.port, '/v2');
    assert.ok(!v2.text.includes('/station-v3/'), '/v2 is untouched');
}));

test('/v3 and its files say v3 is not built when the build directory is empty', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 404);
    assert.ok(page.text.includes('station v3 is not built'), page.text);
    assert.equal((await get(s.port, '/station-v3/app.js')).status, 404);
}, { v3Assets: tmp('fankeel-station-v3-unbuilt-') }));

test('/v3 fills fk-nonce with the server nonce; that nonce and the gate route root answer the held gate, which the route then returns answered', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 200);
    const m = /<meta name="fk-nonce" content="([0-9a-f]{32})">/.exec(page.text);
    assert.ok(m, 'the meta carries the 16-byte hex nonce: ' + page.text);
    assert.ok(!page.text.includes('content=""'), 'no empty nonce is left');
    const gate = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    const answers = JSON.stringify({ [Q[0].question]: Q[0].options[0].label });
    const wrong = await post(s.port, '/answer', { nonce: '0'.repeat(32), root: gate.root, id: gate.id, answers });
    assert.equal(wrong.status, 403, 'a nonce the page was not given is refused');
    const sent = await post(s.port, '/answer', { nonce: m[1], root: gate.root, id: gate.id, answers });
    assert.equal(sent.status, 201, sent.text);
    const after = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    assert.notEqual(after, null, 'an answered gate is still the last gate, not null');
    assert.equal(after.lastAnswer.text, Q[0].options[0].label);
}));

test('through the tailnet /v3 goes to /m unless a paired phone asks ?full=1, and /station/v3 needs a paired phone', () => served(true, async (s) => {
    const bare = await get(s.port, '/v3', TAILNET);
    assert.equal(bare.status, 303);
    assert.equal(bare.headers.location, '/m');
    const p = phone(s.cfg);
    const plain = await get(s.port, '/v3', p);
    assert.equal(plain.status, 303);
    assert.equal(plain.headers.location, '/m');
    const unpairedFull = await get(s.port, '/v3?full=1', TAILNET);
    assert.equal(unpairedFull.status, 303);
    const full = await get(s.port, '/v3?full=1', p);
    assert.equal(full.status, 200, 'the page — never the policy 401 or /m');
    assert.match(full.text, /<meta name="fk-nonce" content="[0-9a-f]{32}">/);
    assert.equal((await get(s.port, '/station-v3/app.js', TAILNET)).status, 401);
    assert.equal((await get(s.port, '/station/v3/now.json', TAILNET)).status, 401);
    assert.equal((await get(s.port, '/station/v3/now.json', p)).status, 200);
    const home = await get(s.port, '/v3');
    assert.equal(home.status, 200, 'this machine is not sent to /m');
}));
```

2. Run it and watch it fail. `/v3` from loopback falls through to 404 without the nonce, and through the tailnet it is the policy's 401 rather than 303:

```
node --test tests/station-v3-routes.test.js
```

3. Write the asset constants. In `scripts/station.js`, after line 115 (`const V2_MISSING = …;`), insert:

```js
// Station v3 (docs/90-agent/plans/2026-11-27-station-v3-design.md §2, §3): the second front end
// `npm --prefix station-ui run build` writes into assets/station-v3/, served by name the same closed-list
// way as STATIC_V2. `/v3` is its index.html with the relative references pointed at /station-v3/ and
// the empty `fk-nonce` meta filled with this run's nonce, which station-ui/src/v3/api.ts postForm reads
// for every POST. `dir` is `opts.v3Assets` in tests. There is no phone copy: /m stays v2's (design, Cut).
const V3_ASSETS = path.join(PLUGIN, 'assets', 'station-v3');
const STATIC_V3 = /^\/station-v3\/(index\.html|app\.js|app\.css)$/;
const v3File = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');
function v3Shell(dir, nonce) {
    return v3File(dir, 'index.html')
        .replace(/(src|href)="(?:\.\/)?app\./g, '$1="/station-v3/app.')
        .replace('<meta name="fk-nonce" content="">', () => '<meta name="fk-nonce" content="' + nonce + '">');
}
const V3_MISSING = 'no such asset: station v3 is not built (npm --prefix station-ui run build)';
```

4. Write the tailnet redirect. In `scripts/station.js`, after line 624 (`if (!kind) return fail(421, 'this station answers on 127.0.0.1 only');`) and before `let device = null;`, insert:

```js
        // `/v3` through the tailnet follows `/v2`'s rule: a paired phone asking `?full=1` gets the page,
        // anything else goes to /m. It is asked here, ahead of the policy, because /v3 is not in
        // lib/remote.js OPEN_GET, and an unpaired phone would otherwise meet the policy's 401 rather than /m.
        if (kind === 'tailnet' && req.method === 'GET' && url.pathname === '/v3'
            && !(url.searchParams.get('full') === '1' && remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now()))) return redirect('/m');
```

5. Write the restart and serving lines. In `scripts/station.js`, in the restart-on-stale condition (line 729), replace:

```js
            && (url.pathname === '/' || url.pathname === '/v2' || url.pathname.startsWith('/f/')) && (restarting || stale())) {
```

   in `scripts/station.js` with:

```js
            && (url.pathname === '/' || url.pathname === '/v2' || url.pathname === '/v3' || url.pathname.startsWith('/f/')) && (restarting || stale())) {
```

   Then, in `scripts/station.js`, after the v2 block's closing `}` (line 749) and before `if (req.method === 'GET' && url.pathname === '/station/station-data.js') {`, insert:

```js
        // Station v3 beside v2: `/v3` is index.html pointed at /station-v3/ with the nonce filled, and
        // /station-v3/ answers the three built files by name. The tailnet rule for `/v3` ran above the
        // policy; the assets need a device there.
        if (req.method === 'GET' && (url.pathname === '/v3' || STATIC_V3.test(url.pathname))) {
            const dir = typeof opts.v3Assets === 'string' ? opts.v3Assets : V3_ASSETS;
            const page = url.pathname === '/v3';
            let body;
            try {
                body = page ? v3Shell(dir, nonce) : v3File(dir, STATIC_V3.exec(url.pathname)[1]);
            } catch (e) {
                return fail(404, V3_MISSING);
            }
            return send(200, page ? TYPES['.html'] : TYPES[path.extname(url.pathname)], body, noStore);
        }
```

6. Run it and watch it pass, then also run the v2 page and phone route tests this block sits beside:

```
node --test tests/station-v3-routes.test.js
node --test tests/station-mobile-route.test.js tests/station-page-route.test.js
```

7. Commit:

```
git add scripts/station.js tests/station-v3-routes.test.js
git commit -m "feat(station): serve /v3 with its nonce and /station-v3 assets, tailnet /v3 to /m like /v2"
```

## Coverage

| promise | task |
|---|---|
| `scripts/station.js` serves `/station/v3/now.json`, `/station/v3/sessions`, `/station/v3/spend`, `/station/v3/s/<id>/card`, `/station/v3/s/<id>/gate` and `/station/v3/s/<id>/tab/<tab>`. Each one sends an `ETag` | Task 1 |
| v2's `/station/spend?from=&to=&top=` (scripts/station.js:872, used by Spend.tsx:329) and `/station/station-data.js` stay unchanged. | Task 1 (insertion below :893 with those lines untouched), Task 2 (asserts `/v2` is unchanged) |
| `/v3` serves `assets/station-v3/index.html`, and `STATIC_V3` serves its assets the way `STATIC_V2` does (:97). A tailnet request without a paired device goes to `/m`, as `/v2` does. | Task 2 |
| Answers reuse `POST /answer` (:1547) unchanged. | Task 2 (the nonce `/v3` hands out and the gate route's `root` answer the held gate with 201; neither task touches :1547-1583) |
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB with 987 sessions | group M (render.js network log at verify, on the real build) |
| A poll with nothing changed gets 304 with an empty body | Task 1 |
| A task card and the list's first page each load ≤100 KB | groups A and C (payload size), measured at verify by group M |
| Every v3 page at 1440×900 has no page scroll | groups F, G, H (render review) |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | group J |
| Editing `station-ui/src/v3/` with no confirmed Situation is refused | group K |
| Removing a `data-block` makes `blocks.js --affected` name the test that covers it | group L |
