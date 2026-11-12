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
    assert.deepEqual(asked, { url: '/station/station-data.js', opts: { cache: 'no-store' } });
    assert.deepEqual(await P.readOnce(async () => ({ ok: false, status: 404 })), { ok: false, status: 404 });
    assert.deepEqual(await P.readOnce(async () => { throw new TypeError('Failed to fetch'); }), { ok: false, status: 0 });
});

test('loadOf says whether there is data; readAtLabel prints the local clock time', async () => {
    const P = await load();
    assert.deepEqual(P.loadOf(P.START), { loading: true, hasData: false, error: null, readAt: null });
    assert.equal(P.readAtLabel(new Date(2026, 10, 12, 9, 5, 7).getTime()), '09:05:07');
    assert.equal(P.readAtLabel(null), '還沒讀到過');
});
