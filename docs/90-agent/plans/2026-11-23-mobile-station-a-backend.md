---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m 重新設計 — A backend Implementation Plan

**Goal:** give the redesigned /m the three backend pieces it stands on — a reply that attaches the session itself, the waiting ask on every mobile.json row plus the gate report on phone.json, and `gate.station` writable from a paired phone.
**Architecture:** `lib/phone.js` `say()` attaches before it writes the inbox and says so in its result; the `/phone/say` handler passes the device name and refuses a session that is not running. `lib/mobile.js` `rowOf()` gains `ask` (questions plus the report's plain lines) and `phoneModel()`'s gate gains `report`. `lib/remote.js` `PHONE_KEYS` gains `gate.station`; the existing `/profile` handler does the rest.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), CommonJS, `node:test` + `node:assert/strict`, no dependencies.
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md) §3
**Planned at:** 4fce1a7cb

## Global Constraints

- No new dependency, no new file under `hooks/`, no new generated name (`CONTRIBUTING.md:41`).
- `lib/*.js` stays pure and never requires `scripts/` or `hooks/` (`CONTRIBUTING.md:20`).
- Tests are `node --test`; a new test file is staged with `git add` before `tests/source.test.js` can see it (`CONTRIBUTING.md:24`). Temp dirs come from `tests/tmp.js` (`tmp(prefix)`), as every existing test does.
- Four-space indentation, `'use strict';` first line, single quotes — as in `lib/phone.js`, `lib/mobile.js`, `lib/remote.js`.
- Do not touch `scripts/station.js:700-800`, `station-ui/src/App.tsx` (`useStation`), `station-ui/src/lib/poll.js` (index; the TODO 全表盤點 session owns them).
- `scripts/station.js` is edited only inside `1360-1400` (this group's `owns`).
- `phone.SAY_MAX` stays 4000; the refusal reasons `'the message is empty'`, `'a message is at most 4000 characters'`, `'a message is already waiting for this turn to end'` keep their exact text — `station-ui/src/lib/phoneWhy.ts` maps them.
- `gate.station` takes `off` or seconds 1–600 (`lib/profile.js:51`, `tests/profile.test.js:445`); the `/profile` handler validates it with `profile.parseValue` before writing (`scripts/station.js:1572`).
- Every name in `remote.PHONE_KEYS` must be a key of `profile.KEYS` (`tests/remote-profile-keys.test.js:81`).
- Version: do not hand-edit a version number; `scripts/version.js` moves it at land (`CONTRIBUTING.md:29`).
- An implementer runs only its own test file; the parent runs `suite.js --fast` before committing the group.

## Risks

- Four existing tests assert today's shapes and fail once these tasks land: `tests/phone.test.js:32,38,40,44`, `tests/station-phone.test.js:82` (Task 1), `tests/mobile-model.test.js:43` (Task 2), `tests/remote-profile-keys.test.js:92` (Task 3) — each task's step 4 edits its lines and runs that file with its own test; a task that skips it leaves the fast suite red.
- `readGate` (`lib/handoff.js:738`) may refuse the fixture's ```json gate``` block, leaving `ask.plain` `[]` — Task 2 — step 2 runs the test before any change and its `phoneModel` assertion on `gate.plain` must already pass; if it does not, the fixture block is wrong, not the code.
- The `/profile` project scope needs the registry root among `r.profiles` keys (`scripts/station.js:1550`; `lib/station.js:843` walks the root's own dir) — Task 3 — step 2's run shows 404 `no such project on this page` if not; then post `project` as `path.resolve(f.r1)`.
- A session without a `sessions/<pid>.json` entry must read as not `live` for the 409 case — Task 1 — the test asserts the second session is absent from `mobile.json` `tasks` (which lists only live ones) before asserting the 409.

## Task 1: a reply attaches the session first

**Files:**
- Modify: `lib/phone.js` — `say()` takes `device`, attaches when not attached, returns `attached`
- Modify: `scripts/station.js:1360-1400` — `/phone/say` passes the device name, refuses a not-running unattached session
- Read: `lib/registry.js` — `writeSession`, `ensureLayout` for the fixture
- Read: `lib/profile.js` — `machineFile` for the fixture
- Read: `tests/station-phone.test.js` — the fixture and fake tailscale this test copies
- Test: `tests/phone-say-attach.test.js`
- Test: `tests/phone.test.js` — lines 32, 38-41, 44: `say` results carry `attached: false`; the unattached-409 line goes
- Test: `tests/station-phone.test.js` — line 82 — the unattached `/phone/say` 409 line goes

**Interfaces:**
- Consumes: none
- Produces: `say(root: string, sid: string, text: string, now: number, device?: string) → { ok: true, attached: boolean } | { ok: false, code: number, reason: string }` in `lib/phone.js`; `POST /phone/say` answers 201 `attached; waiting for the turn to end` when it attached, 201 `waiting for the turn to end` when already attached, 409 `no live session to send the reply to` for an unattached session whose row is not `live`

**Flows:** none

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the order of attach, stale-inbox removal and the already-waiting check has to be reasoned about, not transcribed.

1. Write the failing test.

   In `tests/phone-say-attach.test.js`, write:

   ```js
   'use strict';
   // mobile-station design §3: a reply from the phone attaches the session first, so /m has no
   // 接上 step before it can say anything. lib/phone.js say() and the /phone/say route.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const http = require('node:http');
   const registry = require('../lib/registry.js');
   const profile = require('../lib/profile.js');
   const remote = require('../lib/remote.js');
   const phone = require('../lib/phone.js');
   const { serve } = require('../scripts/station.js');
   const tmp = require('./tmp.js');

   const SID = 'bbbbbbbb-1111-4111-8111-0000000000a1';
   const IDLE = 'bbbbbbbb-1111-4111-8111-0000000000a2';
   const NAME = 'station.example.invalid';
   const TAILNET = { host: NAME, origin: 'https://' + NAME };
   const attachOf = (root, sid) => JSON.parse(fs.readFileSync(path.join(phone.dirOf(root, sid), 'attach.json'), 'utf8'));

   test('say on a session the phone has not attached attaches it and writes the message', () => {
       const root = tmp('fankeel-say-attach-');
       assert.equal(phone.isAttached(root, SID), false);
       assert.deepEqual(phone.say(root, SID, ' 跑吧 ', 5, 'S24'), { ok: true, attached: true });
       assert.equal(phone.isAttached(root, SID), true);
       assert.deepEqual(attachOf(root, SID), { at: 5, device: 'S24' });
       assert.deepEqual(phone.take(root, SID), { text: '跑吧', at: 5 });
   });

   test('say on an attached session leaves the attach alone and says it did not attach', () => {
       const root = tmp('fankeel-say-attach-');
       phone.attach(root, SID, 'my-pc', 1);
       assert.deepEqual(phone.say(root, SID, 'go', 2, 'S24'), { ok: true, attached: false });
       assert.deepEqual(attachOf(root, SID), { at: 1, device: 'my-pc' });
   });

   test('no device names the attach phone', () => {
       const root = tmp('fankeel-say-attach-');
       assert.deepEqual(phone.say(root, SID, 'go', 3), { ok: true, attached: true });
       assert.equal(attachOf(root, SID).device, 'phone');
   });

   test('a refused message attaches nothing; a second message is still refused', () => {
       const root = tmp('fankeel-say-attach-');
       assert.equal(phone.say(root, SID, '   ', 1, 'S24').code, 400);
       assert.equal(phone.say(root, SID, 'x'.repeat(phone.SAY_MAX + 1), 1, 'S24').code, 400);
       assert.equal(phone.isAttached(root, SID), false, 'an empty or long message attaches nothing');
       assert.equal(phone.say(root, '../x', 'hi', 1, 'S24').code, 404);
       assert.equal(phone.say(root, SID, 'one', 2, 'S24').ok, true);
       const again = phone.say(root, SID, 'two', 3, 'S24');
       assert.equal(again.code, 409);
       assert.equal(again.reason, 'a message is already waiting for this turn to end');
   });

   test('a message left from before a detach is not the new attach\'s first turn', () => {
       const root = tmp('fankeel-say-attach-');
       fs.mkdirSync(phone.dirOf(root, SID), { recursive: true });
       fs.writeFileSync(path.join(phone.dirOf(root, SID), 'inbox.json'), JSON.stringify({ text: 'stale', at: 0 }) + '\n');
       assert.deepEqual(phone.say(root, SID, 'fresh', 4, 'S24'), { ok: true, attached: true });
       assert.deepEqual(phone.take(root, SID), { text: 'fresh', at: 4 });
   });

   function fixture() {
       const base = tmp('fankeel-say-attach-http-');
       const cfg = path.join(base, 'cfg');
       const r1 = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r1);
       const entry = { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           started: '2026-11-23T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg };
       registry.writeSession(r1, SID, entry);
       registry.writeSession(r1, IDLE, Object.assign({}, entry, { started: '2026-11-23T08:00:01.000Z' }));
       // Only SID has a running process: IDLE reads as not live.
       fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: r1, startedAt: Date.now() }));
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-23T08:00:00.000Z' }) + '\n');
       fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ 'station.remote': true }) + '\n');
       const now = Date.now();
       const paired = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
       return { cfg, r1, cookie: 'fk_device=' + paired.token };
   }

   function fakeTailscale() {
       let config = {};
       const run = (args) => {
           if (args[0] === 'status') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
           if (args[0] === 'serve' && args[1] === 'status') return { status: 0, stdout: JSON.stringify(config), stderr: '' };
           if (args[0] === 'serve' && args[1] === '--bg') {
               config = { TCP: { 443: { HTTPS: true } }, Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + args[2] } } } } };
               return { status: 0, stdout: '', stderr: '' };
           }
           return { status: 1, stdout: '', stderr: 'unexpected: ' + args.join(' ') };
       };
       return { run };
   }

   const request = (url, o) => new Promise((resolve, reject) => {
       const opts = o || {};
       const post = opts.body !== undefined;
       const headers = Object.assign(post ? { 'content-type': 'application/x-www-form-urlencoded' } : {}, opts.headers);
       const req = http.request(url, { method: post ? 'POST' : 'GET', headers }, (res) => {
           let text = '';
           res.setEncoding('utf8');
           res.on('data', (c) => { text += c; });
           res.on('end', () => resolve({ status: res.statusCode, text }));
       });
       req.on('error', reject);
       if (post) req.write(opts.body);
       req.end();
   });
   const was = process.cwd();
   test.after(() => process.chdir(was));
   const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));

   test('/phone/say from a paired phone attaches the running session under the phone\'s name', async () => {
       const f = fixture();
       const s = await start(f, fakeTailscale());
       const as = Object.assign({ cookie: f.cookie }, TAILNET);
       const say = (id, text) => request(s.url + 'phone/say', { headers: as, body: new URLSearchParams({ root: f.r1, id, text }).toString() });
       try {
           const first = await say(SID, '跑吧');
           assert.equal(first.status, 201);
           assert.equal(first.text, 'attached; waiting for the turn to end\n');
           assert.equal(phone.isAttached(f.r1, SID), true);
           assert.equal(attachOf(f.r1, SID).device, 'S24');
           assert.equal(JSON.parse(fs.readFileSync(path.join(phone.dirOf(f.r1, SID), 'inbox.json'), 'utf8')).text, '跑吧');
           assert.equal((await say(SID, 'more')).status, 409, 'one message waits at a time');
           phone.take(f.r1, SID);
           const next = await say(SID, '再一句');
           assert.equal(next.status, 201);
           assert.equal(next.text, 'waiting for the turn to end\n');
           const m = JSON.parse((await request(s.url + 'station/mobile.json', { headers: as })).text);
           assert.equal(m.tasks.some((x) => x.id === IDLE), false, 'the fixture\'s second session is not running');
           const idle = await say(IDLE, 'hi');
           assert.equal(idle.status, 409);
           assert.match(idle.text, /no live session to send the reply to/);
           assert.equal(phone.isAttached(f.r1, IDLE), false);
       } finally {
           s.close();
       }
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/phone-say-attach.test.js
   ```

   Expected: the first test fails with `code: 409, reason: 'the phone has not attached this session'` where `{ ok: true, attached: true }` was wanted.

3. Write the implementation.

   In `lib/phone.js`, replace the whole `say` function (lines 68-78) with:

   ```js
   // mobile-station design §3: a reply from the phone attaches the session first, so the phone
   // has no 接上 step before it can say anything. `device` names who attached, 'phone' when
   // unnamed; `attached` says whether this call did. Nothing attaches for a refused message.
   function say(root, sid, text, now, device) {
       const file = fileOf(root, sid, 'inbox.json');
       if (!file) return { ok: false, code: 404, reason: 'no such session' };
       const body = String(text == null ? '' : text).trim();
       if (!body) return { ok: false, code: 400, reason: 'the message is empty' };
       if (body.length > SAY_MAX) return { ok: false, code: 400, reason: 'a message is at most ' + SAY_MAX + ' characters' };
       let attached = false;
       if (!isAttached(root, sid)) {
           // detach's rule: a message left from before would be this attach's first turn.
           unlink(file);
           attach(root, sid, device || 'phone', now);
           attached = true;
       }
       if (fs.existsSync(file)) return { ok: false, code: 409, reason: 'a message is already waiting for this turn to end' };
       put(file, { text: body, at: now });
       return { ok: true, attached };
   }
   ```

   In `scripts/station.js:1360-1400`, replace the three lines from `const said = phone.say(reg.root, id, form.get('text'), Date.now());` to `return send(201, 'text/plain; charset=utf-8', 'waiting for the turn to end\n');` (1381-1383) with:

   ```js
               // mobile-station design §3: a reply attaches the session first, so only a running one takes it.
               if (!phone.isAttached(reg.root, id) && row.state !== 'live') return fail(409, 'no live session to send the reply to');
               const said = phone.say(reg.root, id, form.get('text'), Date.now(), device ? device.name : 'this machine');
               if (!said.ok) return fail(said.code, said.reason);
               return send(201, 'text/plain; charset=utf-8', (said.attached ? 'attached; ' : '') + 'waiting for the turn to end\n');
   ```

4. Bring the two existing tests that assert the old `say` up to date.

   In `tests/phone.test.js`, replace line 32 with:

   ```js
       assert.deepEqual(phone.say(root, SID, 'stale', 2), { ok: true, attached: false });
   ```

   In `tests/phone.test.js`, replace lines 38-41 (the test title, the unattached-409 line, and the attach after it) with:

   ```js
   test('say refuses empty, too long and a second message; take empties the inbox', () => {
       const root = tmp('fankeel-phone-');
       phone.attach(root, SID, 'my-pc', 1);
   ```

   In `tests/phone.test.js`, replace the line `assert.deepEqual(phone.say(root, SID, '  跑吧 ', 2), { ok: true });` (line 44 before the edit above, 43 after it) with:

   ```js
       assert.deepEqual(phone.say(root, SID, '  跑吧 ', 2), { ok: true, attached: false });
   ```

   The unattached say now attaches (`tests/phone-say-attach.test.js` covers it); left in, it would write `hi` into the inbox and the `跑吧` say would get 409.

   In `tests/station-phone.test.js`, delete line 82:

   ```js
           assert.equal((await request(s.url + 'phone/say', { headers: as(f.cookie), body: body({ text: 'x' }) })).status, 409);
   ```

   It now answers 201 and leaves `x` in the inbox, so the `跑吧` say at line 85 would get 409.

5. Run them and watch them pass:

   ```
   node --test tests/phone-say-attach.test.js tests/phone.test.js tests/station-phone.test.js
   ```

6. Commit:

   ```
   git add lib/phone.js scripts/station.js tests/phone-say-attach.test.js tests/phone.test.js tests/station-phone.test.js
   git commit -m "feat(phone): a reply from the phone attaches the session first"
   ```

## Task 2: the waiting ask on mobile.json rows, the report on phone.json

**Files:**
- Modify: `lib/mobile.js` — `askOf()`; `rowOf()` adds `ask`; `phoneModel()`'s gate adds `report`
- Read: `lib/gatereport.js` — `read(root, data)` returns `{ text, gate }` that `reportOf` wraps
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` for the fixture
- Read: `lib/handoff.js` — `readGate`, which must accept the fixture's gate block
- Read: `tests/mobile-gate-page.test.js` — the design-stage report fixture this test copies
- Test: `tests/mobile-ask.test.js`
- Test: `tests/mobile-model.test.js` — line 43 — the row key list gains `ask`

**Interfaces:**
- Consumes: none
- Produces: every `/station/mobile.json` `tasks[]` and `stopped[]` row carries `ask: { questions: PQuestion[]; plain: string[] } | null` — non-null exactly when the row's `gate` is true, `questions` is `s.pending.questions`, `plain` is `plainRows(report.gate.plain)`, `[]` when the report has none; `/station/phone.json` `gate.report: string | null` — `reportOf(root, id).text`, null when no report reads

**Flows:** none

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the row's shape is shared with group C and the report read has to stay off rows that hold no gate.

1. Write the failing test.

   In `tests/mobile-ask.test.js`, write:

   ```js
   'use strict';
   // mobile-station design §3: /station/mobile.json rows carry the ask they wait at, so the /m
   // inbox answers on the row without station-data.js; phone.json's gate carries the report text.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const mobile = require('../lib/mobile.js');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const NOW = Date.parse('2026-11-23T10:00:00.000Z');
   const SID = 'bbbbbbbb-1111-4111-8111-0000000000c1';
   const STARTED = '2026-09-11T10:00:00.000Z';
   const TASK = '.fankeel/build/task-20260911T100000';
   const Q = [{ question: '核准這份 design？', header: 'Design', multiSelect: false, options: [{ label: '核准，進 plan (Recommended)', description: '照這份做' }, { label: '改 mockup' }] }];
   const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'design', route: ['survey', 'design'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
   const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
   const held = (o) => row(Object.assign({ pending: { questions: Q, at: NOW - 1e3, until: NOW + 60e3 }, gateAt: NOW - 1e3 }, o));
   const GATE = { questions: Q, plain: { done: '畫好了手機版的設計', decide: '要不要照這份進 plan' } };
   const REPORT = '# design\n\nAn approach.\n\nspec: `docs/design.md`\n\n```json gate\n' + JSON.stringify(GATE) + '\n```\n';

   // A registry holding SID at design, its design.md written where gatereport.read looks.
   function fixture() {
       const r = tmp('fankeel-mobile-ask-');
       registry.ensureLayout(r);
       registry.writeSession(r, SID, { task: 't', stage: 'design', route: ['survey', 'design'], active: true, started: STARTED, moves: [['design', 1]] });
       fs.mkdirSync(path.join(r, TASK), { recursive: true });
       fs.writeFileSync(path.join(r, TASK, 'design.md'), REPORT);
       return r;
   }

   test('a running row held at an ask carries its questions; one with no report reads no plain', () => {
       const m = mobile.mobileModel(model('/ws/none', [held(), row({ sessionId: 'free' })]), NOW, 'ymlab-pc');
       const by = Object.fromEntries(m.tasks.map((x) => [x.id, x]));
       assert.equal(by[SID].gate, true);
       assert.deepEqual(by[SID].ask, { questions: Q, plain: [] });
       assert.equal(by.free.gate, false);
       assert.equal(by.free.ask, null);
   });

   test('an ask past its wait is no ask, and a stopped session still held carries one', () => {
       const m = mobile.mobileModel(model('/ws/none', [
           held({ sessionId: 'over', pending: { questions: Q, at: NOW - 9e5, until: NOW - 1 } }),
           held({ sessionId: 'gone', state: 'down' }),
       ]), NOW, 'ymlab-pc');
       assert.equal(m.tasks.find((x) => x.id === 'over').ask, null);
       assert.deepEqual(m.stopped.find((x) => x.id === 'gone').ask, { questions: Q, plain: [] });
   });

   test('the ask\'s plain is the gate report\'s plain block, the lines phone.json draws', () => {
       const r = fixture();
       const p = mobile.phoneModel(model(r, [held()]), SID, NOW, new Set(), null);
       assert.equal(p.gate.plain.length, 2, 'the fixture\'s gate block reads: done and decide');
       const m = mobile.mobileModel(model(r, [held()]), NOW, 'ymlab-pc');
       assert.deepEqual(m.tasks[0].ask.plain, p.gate.plain);
       assert.ok(m.tasks[0].ask.plain.some((l) => l.includes('畫好了手機版的設計')));
       assert.deepEqual(m.tasks[0].ask.questions, Q);
   });

   test('phone.json\'s gate carries the report text; no gate, no report', () => {
       const r = fixture();
       const p = mobile.phoneModel(model(r, [held()]), SID, NOW, new Set(), null);
       assert.equal(p.gate.report, REPORT);
       assert.equal(mobile.phoneModel(model('/ws/none', [held()]), SID, NOW, new Set(), null).gate.report, null);
       assert.equal(mobile.phoneModel(model(r, [row()]), SID, NOW, new Set(), null).gate, null);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/mobile-ask.test.js
   ```

   Expected: the `ask` assertions fail on `undefined`, and `p.gate.report` is `undefined`. The line `assert.equal(p.gate.plain.length, 2, …)` must already pass — it reads code that exists; if it fails, the fixture's gate block is refused by `readGate` (`lib/handoff.js:738`) and the fixture is what to fix.

3. Write the implementation.

   In `lib/mobile.js`, above `function rowOf(root, s, now, look) {`, add:

   ```js
   // mobile-station design §3: the ask a held row waits at, so the /m inbox answers on the row
   // without phone.json or station-data.js; null when no gate is held, so a row with none reads
   // no report. `plain` is the gate report's plain block as phone.json's gate.plain draws it.
   function askOf(root, s, now) {
       if (!held(s, now)) return null;
       const rep = reportOf(root, s.sessionId);
       return { questions: s.pending.questions, plain: plainRows(rep && rep.gate ? rep.gate.plain : null) };
   }
   ```

   In `lib/mobile.js`, in `rowOf()`, replace the line `gate, updated: Number.isFinite(s.updated) ? s.updated : null,` with:

   ```js
           gate, ask: askOf(root, s, now), updated: Number.isFinite(s.updated) ? s.updated : null,
   ```

   In `lib/mobile.js`, in `phoneModel()`, inside `if (gate) {`, after the line `gate.plain = plainRows(rep && rep.gate ? rep.gate.plain : null);`, add:

   ```js
           // mobile-station design §3: the report's whole text, for the phone's outline of it.
           gate.report = rep ? rep.text : null;
   ```

4. Bring the row key list in the existing model test up to date.

   In `tests/mobile-model.test.js`, replace line 43 with:

   ```js
       assert.deepEqual(Object.keys(m.tasks[0]).sort(), ['accountId', 'ask', 'attached', 'away', 'background', 'gate', 'holdUntil', 'id', 'last', 'machine', 'project', 'root', 'route', 'stage', 'state', 'task', 'updated', 'waitFor', 'waitedBy']);
   ```

5. Run them and watch them pass:

   ```
   node --test tests/mobile-ask.test.js tests/mobile-model.test.js
   ```

6. Commit:

   ```
   git add lib/mobile.js tests/mobile-ask.test.js tests/mobile-model.test.js
   git commit -m "feat(mobile): rows carry the waiting ask, phone.json the gate report"
   ```

## Task 3: a paired phone may turn on gate.station

**Files:**
- Modify: `lib/remote.js` — `PHONE_KEYS` adds `gate.station`
- Read: `lib/profile.js` — `KEYS`, `projectFile`, `machineFile`
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` for the fixture
- Test: `tests/remote-phone-keys.test.js`
- Test: `tests/remote-profile-keys.test.js` — line 92 — the 403 text names both phone keys

**Interfaces:**
- Consumes: none
- Produces: `remote.PHONE_KEYS` = `new Set(['phone.hold', 'gate.station'])`; a paired phone's `POST /profile` with `scope=project`, `project=<root>`, `key=gate.station`, `value=<seconds|off>` answers 303 and writes the project's `.fankeel/profile.json`

**Flows:** none

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; this widens what a phone may write, so the refusal paths have to be checked, not only the write.

1. Write the failing test.

   In `tests/remote-phone-keys.test.js`, write:

   ```js
   'use strict';
   // mobile-station design §3: a paired phone may turn answering from the phone on — gate.station
   // joins lib/remote.js PHONE_KEYS — and through the tailnet writes it on a project, validated as
   // any profile value; a key off the list is still 403. `tailscaleRun` is faked.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const http = require('node:http');
   const registry = require('../lib/registry.js');
   const profile = require('../lib/profile.js');
   const remote = require('../lib/remote.js');
   const { serve } = require('../scripts/station.js');
   const tmp = require('./tmp.js');

   const NAME = 'station.example.invalid';
   const SID = 'ffffffff-9999-4999-8999-000000000401';
   const TAILNET = { host: NAME, origin: 'https://' + NAME };

   function fixture() {
       const base = tmp('fankeel-remote-phone-keys-');
       const cfg = path.join(base, 'cfg');
       const r1 = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r1);
       registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           started: '2026-11-23T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-23T08:00:00.000Z' }) + '\n');
       fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ 'station.remote': true }) + '\n');
       const now = Date.now();
       const paired = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
       return { cfg, r1, cookie: 'fk_device=' + paired.token };
   }

   function fakeTailscale() {
       let config = {};
       const run = (args) => {
           if (args[0] === 'status') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
           if (args[0] === 'serve' && args[1] === 'status') return { status: 0, stdout: JSON.stringify(config), stderr: '' };
           if (args[0] === 'serve' && args[1] === '--bg') {
               config = { TCP: { 443: { HTTPS: true } }, Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + args[2] } } } } };
               return { status: 0, stdout: '', stderr: '' };
           }
           return { status: 1, stdout: '', stderr: 'unexpected: ' + args.join(' ') };
       };
       return { run };
   }

   const request = (url, o) => new Promise((resolve, reject) => {
       const opts = o || {};
       const post = opts.body !== undefined;
       const headers = Object.assign(post ? { 'content-type': 'application/x-www-form-urlencoded' } : {}, opts.headers);
       const req = http.request(url, { method: post ? 'POST' : 'GET', headers }, (res) => {
           let text = '';
           res.setEncoding('utf8');
           res.on('data', (c) => { text += c; });
           res.on('end', () => resolve({ status: res.statusCode, text }));
       });
       req.on('error', reject);
       if (post) req.write(opts.body);
       req.end();
   });
   const pairs = (extra, list) => {
       const p = new URLSearchParams(extra);
       for (const [k, v] of list) {
           p.append('key', k);
           p.append('value', v);
       }
       return p.toString();
   };
   const project = (f) => {
       try {
           return JSON.parse(fs.readFileSync(profile.projectFile(f.r1), 'utf8'));
       } catch (e) {
           return {};
       }
   };
   const was = process.cwd();
   test.after(() => process.chdir(was));
   const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));

   test('gate.station is a key a paired phone may write, and still a profile key', () => {
       assert.deepEqual([...remote.PHONE_KEYS], ['phone.hold', 'gate.station']);
       assert.ok(Object.hasOwn(profile.KEYS, 'gate.station'));
   });

   test('through the tailnet a paired phone turns gate.station on and off on a project', async () => {
       const f = fixture();
       const s = await start(f, fakeTailscale());
       const as = Object.assign({ cookie: f.cookie }, TAILNET);
       const post = (list) => request(s.url + 'profile', { headers: as, body: pairs({ scope: 'project', project: f.r1 }, list) });
       try {
           const on = await post([['gate.station', '120']]);
           assert.equal(on.status, 303, on.text);
           assert.equal(String(project(f)['gate.station']), '120');
           const off = await post([['gate.station', 'off']]);
           assert.equal(off.status, 303, off.text);
           assert.equal(project(f)['gate.station'], 'off');
       } finally {
           s.close();
       }
   });

   test('a value out of range is 400 and nothing written; a key off the list is 403 naming both keys', async () => {
       const f = fixture();
       const s = await start(f, fakeTailscale());
       const as = Object.assign({ cookie: f.cookie }, TAILNET);
       const post = (list) => request(s.url + 'profile', { headers: as, body: pairs({ scope: 'project', project: f.r1 }, list) });
       try {
           const bad = await post([['gate.station', '999']]);
           assert.equal(bad.status, 400);
           assert.equal(Object.hasOwn(project(f), 'gate.station'), false);
           const refused = await post([['gate.station', '60'], ['gate.away', 'ask']]);
           assert.equal(refused.status, 403);
           assert.match(refused.text, /a paired phone may set only phone\.hold, gate\.station: gate\.away/);
           assert.equal(Object.hasOwn(project(f), 'gate.station'), false, 'one bad key leaves the good one unwritten too');
       } finally {
           s.close();
       }
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/remote-phone-keys.test.js
   ```

   Expected: the first test fails on `['phone.hold']`, the second answers 403 `a paired phone may set only phone.hold: gate.station is set on this machine`. A 404 `no such project on this page` instead means the project path is not among `r.profiles` keys — post `project: path.resolve(f.r1)`.

3. Write the implementation.

   In `lib/remote.js`, replace the line `const PHONE_KEYS = new Set(['phone.hold']);` (line 36) with:

   ```js
   // mobile-station design §3: gate.station too, so the phone can turn on answering from the phone —
   // hooks/gate.js holds an AskUserQuestion for the station only while it is on, and it is off by default.
   const PHONE_KEYS = new Set(['phone.hold', 'gate.station']);
   ```

4. Bring the 403 text in the existing profile-keys test up to date.

   In `tests/remote-profile-keys.test.js`, replace line 92 with:

   ```js
           assert.match(off.text, /a paired phone may set only phone\.hold, gate\.station: ui\.panels/);
   ```

5. Run them and watch them pass:

   ```
   node --test tests/remote-phone-keys.test.js tests/remote-profile-keys.test.js
   ```

6. Commit:

   ```
   git add lib/remote.js tests/remote-phone-keys.test.js tests/remote-profile-keys.test.js
   git commit -m "feat(remote): a paired phone may turn gate.station on"
   ```

## Coverage

| promise | task |
|---|---|
| `/phone/say` without attach: sending a reply attaches the session first (`lib/phone.js:68` refuses with 409 today). | Task 1 |
| A paired phone can turn on answering from the phone: `gate.station` joins `remote.PHONE_KEYS` | Task 3 |
| A free-text 其他 answer needs no new endpoint: `/answer` already takes any non-empty string per question | struck — nothing to build: `scripts/station.js:1513` already accepts it; groups B and D send it |
| `/station/mobile.json` rows carry the waiting ask, `ask: { questions, plain } \| null` … `/station/phone.json`'s `gate` also carries `report` | Task 2 |
| Peers: every write goes through `/station/peer/<machine>/…` (the `lib/peers.js:173` allow-list already holds | struck — nothing to build: the allow-list already forwards `/phone/say` and `/answer`; peer rows reach mobile.json through `merge()` unchanged, `ask` included |
| `station-ui/src/components/MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer` | struck — group B's (`2026-11-23-mobile-station-b-ask.md`) |
| `tests/phone-say-attach.test.js`: `say()` on a session the phone has not attached returns `ok: true` and attaches it | Task 1 |
| `tests/mobile-ask.test.js`: a mobile.json row whose session is held at an ask carries `ask.questions` | Task 2 |
| the user opens the built /m on their phone and approves the screens | struck — the land gate, after groups C and D |
