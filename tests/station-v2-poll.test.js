'use strict';
// station-v2 design §3: v2 reads /station/station-data.js every 3 s; a failed read keeps the last data
// and says why, what to do next, and when it last read (station-ui/src/lib/poll.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'station-ui', 'src', 'lib', 'poll.js')).href);
const TEXT = 'window.STATION = ' + JSON.stringify({ sessions: [{ id: 'a' }] }) + ';\n';

test('POLL_MS is 3 s and START has no data yet', async () => {
    const P = await load();
    assert.equal(P.POLL_MS, 3000);
    assert.deepEqual(P.START, { data: null, readAt: null, error: null, loading: true });
});

test('a good read replaces the data and clears the error', async () => {
    const P = await load();
    assert.deepEqual(P.step(P.START, { ok: true, text: TEXT }, 1000), { data: { sessions: [{ id: 'a' }] }, readAt: 1000, error: null, loading: false });
});

test('a failed read keeps the last data and when it was read, and says why and what to do', async () => {
    const P = await load();
    const good = P.step(P.START, { ok: true, text: TEXT }, 1000);
    const lost = P.step(good, { ok: false, status: 0 }, 4000);
    assert.equal(lost.data, good.data);
    assert.equal(lost.readAt, 1000);
    assert.match(lost.error.why, /連不上 station serve/);
    assert.match(lost.error.next, /station serve/);
    const failed = P.step(good, { ok: false, status: 500 }, 4000);
    assert.match(failed.error.why, /500/);
    assert.equal(failed.data, good.data);
    assert.equal(failed.readAt, 1000);
    const odd = P.step(good, { ok: true, text: 'not a station' }, 4000);
    assert.equal(odd.data, good.data);
    assert.match(odd.error.why, /window\.STATION/);
});

test('readOnce turns what fetch does into what step reads', async () => {
    const P = await load();
    let asked = null;
    const ok = await P.readOnce(async (url, opts) => { asked = { url, opts }; return { ok: true, status: 200, text: async () => TEXT }; });
    assert.deepEqual(ok, { ok: true, text: TEXT });
    assert.equal(asked.url, '/station/station-data.js');
    assert.equal(asked.opts.cache, 'no-store');
    assert.ok(asked.opts.signal instanceof AbortSignal, 'readOnce passes fetch a signal it can abort');
    assert.deepEqual(await P.readOnce(async () => ({ ok: false, status: 404 })), { ok: false, status: 404 });
    assert.deepEqual(await P.readOnce(async () => { throw new TypeError('Failed to fetch'); }), { ok: false, status: 0 });
});

// index「讀取中」：readOnce 沒有 timeout，手機抓不完時 step() 一直沒被呼叫，畫面停在 START。
test('readOnce gives up after READ_MS (20 s), aborts the fetch, and step then says why', async () => {
    const P = await load();
    assert.equal(P.READ_MS, 20000);
    let signal = null;
    // 一個永遠不回的 fetch：不理 abort，所以這裡驗的是 readOnce 自己的計時，不靠 fetch 配合。
    const hung = (url, opts) => { signal = opts.signal; return new Promise(() => {}); };
    const t0 = Date.now();
    const r = await P.readOnce(hung, undefined, 30);
    assert.deepEqual(r, { ok: false, status: 0 });
    assert.ok(Date.now() - t0 < 2000, 'readOnce waited ' + (Date.now() - t0) + ' ms past a 30 ms timeout');
    assert.equal(signal.aborted, true, 'the fetch was not aborted');
    const s = P.step(P.START, r, 5000);
    assert.equal(s.loading, false);
    assert.match(s.error.why, /連不上 station serve/);
    // body 讀到一半卡住也算：text() 不回時同樣在時間到時放手。
    const slowBody = async () => ({ ok: true, status: 200, text: () => new Promise(() => {}) });
    assert.deepEqual(await P.readOnce(slowBody, undefined, 30), { ok: false, status: 0 });
});

// index「讀取中」：useStation 每 3 秒照發，前一次還沒回也發；guarded 讓還在跑時的下一拍直接跳過。
test('guarded skips a call while the last one is still out, and runs again once it is done', async () => {
    const P = await load();
    let runs = 0;
    let finish = null;
    const tick = P.guarded(() => { runs++; return new Promise((r) => { finish = r; }); });
    const first = tick();
    assert.equal(await tick(), false, 'a second tick started while the first was out');
    assert.equal(runs, 1);
    finish();
    assert.equal(await first, true);
    const again = tick();
    assert.equal(runs, 2);
    finish();
    assert.equal(await again, true);
    const boom = P.guarded(async () => { throw new Error('x'); });
    await assert.rejects(boom(), /x/);
    await assert.rejects(boom(), /x/, 'a run that threw left the guard shut');
});

test('loadOf says whether there is data; readAtLabel prints the local clock time', async () => {
    const P = await load();
    assert.deepEqual(P.loadOf(P.START), { loading: true, hasData: false, error: null, readAt: null });
    assert.equal(P.readAtLabel(new Date(2026, 10, 12, 9, 5, 7).getTime()), '09:05:07');
    assert.equal(P.readAtLabel(null), '還沒讀到過');
});
