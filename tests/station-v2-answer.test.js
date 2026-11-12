'use strict';
// station-v2 design §3: the drawer answers through the existing POST /answer (scripts/station.js),
// held 5 s first so 復原 can take it back, since the server cannot unwrite an answer
// (station-ui/src/lib/answer.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'station-ui', 'src', 'lib', 'answer.js')).href);
const Q = { question: '要進 design 嗎？', options: [{ label: 'Stay in Survey' }, { label: 'Go to Design (Recommended)', description: '畫 mockup' }, { label: '暫停' }] };
const GATE = { id: 'aaaaaaaa-1', root: 'F:\\ws', task: 't', project: null, route: null, waited: null, questions: [Q] };
const tick = () => new Promise((r) => setImmediate(r));

// Timers the test fires by hand: run() calls every callback still queued.
function clock() {
    const q = new Map();
    let id = 0;
    return {
        setTimeout: (f) => { id += 1; q.set(id, f); return id; },
        clearTimeout: (t) => { q.delete(t); },
        run: () => { for (const [k, f] of [...q]) { q.delete(k); f(); } },
        size: () => q.size,
    };
}

test('optionsOf puts the recommended option first, numbers from 1, and strips its tag for the button', async () => {
    const A = await load();
    const o = A.optionsOf(Q);
    assert.deepEqual(o.map((x) => [x.n, x.label, x.short, x.recommended]), [
        [1, 'Go to Design (Recommended)', 'Go to Design', true], [2, 'Stay in Survey', 'Stay in Survey', false], [3, '暫停', '暫停', false]]);
    assert.equal(o[0].description, '畫 mockup');
    assert.deepEqual(A.optionsOf({ question: 'x', options: [{ label: 'a' }, { label: 'b' }] }).map((x) => x.label), ['a', 'b']);
    assert.deepEqual(A.optionsOf(null), []);
});

test('answerBody is the form POST /answer reads', async () => {
    const A = await load();
    const f = A.answerBody({ nonce: 'n1', root: 'F:\\ws', id: 'aaaaaaaa-1', answers: { [Q.question]: 'Stay in Survey' } });
    assert.equal(f.get('nonce'), 'n1');
    assert.equal(f.get('root'), 'F:\\ws');
    assert.equal(f.get('id'), 'aaaaaaaa-1');
    assert.deepEqual(JSON.parse(f.get('answers')), { [Q.question]: 'Stay in Survey' });
});

test('hold sends once the time is up, and cancel works only before that', async () => {
    const A = await load();
    assert.equal(A.HOLD_MS, 5000);
    const c = clock();
    let sent = 0;
    const h = A.hold(() => { sent += 1; }, A.HOLD_MS, c);
    assert.equal(h.cancel(), true);
    c.run();
    assert.equal(sent, 0);
    const late = A.hold(() => { sent += 1; }, A.HOLD_MS, c);
    c.run();
    assert.equal(sent, 1);
    assert.equal(late.cancel(), false);
});

test('sendHeld says held at once with a cancel, then posts and says sent on 201', async () => {
    const A = await load();
    const c = clock();
    const said = [];
    const posted = [];
    const deps = { ...c, notify: (kind, p) => said.push([kind, p]), fetchImpl: async (url, opts) => { posted.push([url, opts.method, opts.body.get('id')]); return { status: 201, text: async () => 'answered 1 question\n' }; } };
    A.sendHeld({ gate: GATE, answers: { [Q.question]: 'Go to Design (Recommended)' }, short: 'Go to Design', nonce: 'n1' }, deps);
    assert.equal(said[0][0], 'held');
    assert.equal(typeof said[0][1].cancel, 'function');
    assert.equal(posted.length, 0);
    c.run();
    await tick();
    assert.deepEqual(posted, [['/answer', 'POST', 'aaaaaaaa-1']]);
    assert.equal(said[1][0], 'sent');
    assert.equal(said[1][1].short, 'Go to Design');
});

test('復原 before the time is up posts nothing; a refusal says why and what to do', async () => {
    const A = await load();
    const c = clock();
    const said = [];
    let posts = 0;
    const deps = { ...c, notify: (kind, p) => said.push([kind, p]), fetchImpl: async () => { posts += 1; return { status: 409, text: async () => 'no gate is waiting on the station for this session\n' }; } };
    A.sendHeld({ gate: GATE, answers: {}, short: 'x', nonce: 'n1' }, deps);
    assert.equal(said[0][1].cancel(), true);
    c.run();
    await tick();
    assert.equal(posts, 0);
    A.sendHeld({ gate: GATE, answers: {}, short: 'x', nonce: 'n1' }, deps);
    c.run();
    await tick();
    const refused = said.find(([k]) => k === 'refused')[1];
    assert.match(refused.why, /不在等了/);
    assert.ok(refused.next.length > 0);
});

test('refusalOf names a cause and a next step for every refusal POST /answer has', async () => {
    const A = await load();
    for (const status of [0, 400, 401, 403, 404, 409, 421, 500]) {
        const r = A.refusalOf(status, 'why');
        assert.ok(r.why.length > 0 && r.next.length > 0, String(status));
    }
    assert.match(A.refusalOf(0, '').next, /沒有送出/);
    // Texts are scripts/station.js's own fail() messages.
    assert.match(A.refusalOf(400, 'answers every question asked — 2 asked, 1 answered').why, /答案不完整/);
    assert.match(A.refusalOf(400, '').next, /每一題選一個答案/);
    assert.match(A.refusalOf(404, 'no such session on this page').why, /session 不在/);
    assert.match(A.refusalOf(404, '').next, /已經結束/);
    assert.match(A.refusalOf(409, 'no gate is waiting on the station for this session').why, /不在等了/);
    assert.match(A.refusalOf(409, '').next, /終端答了/);
    // An expired pairing: sending again is refused the same way, only pairing again helps.
    const paired = A.refusalOf(401, 'pair this phone first: scan the QR on the station\'s 手機遠端 card');
    assert.match(paired.why, /配對/);
    assert.match(paired.next, /重新配對/);
    assert.doesNotMatch(paired.next, /再送一次/);
    const host = A.refusalOf(421, 'this station answers on 127.0.0.1 only');
    assert.match(host.why, /127\.0\.0\.1/);
    assert.match(host.next, /127\.0\.0\.1/);
    assert.doesNotMatch(host.next, /再送一次/);
    // Three 403s, three causes: a stale page reloads; a wrong origin or a this-machine route does not.
    assert.match(A.refusalOf(403, 'stale page').next, /重新整理/);
    const origin = A.refusalOf(403, 'wrong origin');
    assert.match(origin.why, /不是從 station 的網址/);
    assert.match(origin.next, /重新整理沒有用/);
    const local = A.refusalOf(403, 'this route answers on this machine only');
    assert.match(local.why, /只在 station 那台電腦/);
    assert.doesNotMatch(local.next, /重新整理/);
});

test('sendHeld calls fetch and the timers unbound, as window.fetch and window.setTimeout require', async () => {
    const A = await load();
    const c = clock();
    const said = [];
    const own = (f) => function unbound(...a) { if (this !== undefined) throw new TypeError('Illegal invocation'); return f(...a); };
    const deps = {
        setTimeout: own(c.setTimeout), clearTimeout: own(c.clearTimeout), notify: (kind) => said.push(kind),
        fetchImpl: own(async () => ({ status: 201, text: async () => '' })),
    };
    A.sendHeld({ gate: GATE, answers: {}, short: 'x', nonce: 'n1' }, deps);
    c.run();
    await tick();
    assert.deepEqual(said, ['held', 'sent']);
    A.sendHeld({ gate: GATE, answers: {}, short: 'x', nonce: 'n1' }, deps).cancel();
    assert.equal(c.size(), 0);
});
