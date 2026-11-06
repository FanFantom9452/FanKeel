'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const { pollUp, collector, failure, okStatus, waitReady } = require('../lib/pageload.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const NO_BROWSER = findBrowser() ? false : 'no Chromium-family browser on this machine';

test('2xx, 3xx and 400-403 count as up; 404 and 5xx do not', () => {
    for (const s of [200, 204, 301, 302, 400, 401, 403]) assert.equal(okStatus(s), true, String(s));
    for (const s of [404, 500, 503, 0]) assert.equal(okStatus(s), false, String(s));
});

test('pollUp waits through a 503 and succeeds on the 200, and gives up with the last reason', async () => {
    const seq = [503, 503, 200];
    const r = await pollUp('http://x/', { fetchFn: async () => ({ status: seq.shift() }), sleep: async () => {}, now: () => 0 });
    assert.deepEqual(r, { ok: true, status: 200 });
    let t = 0;
    const gone = await pollUp('http://x/', { fetchFn: async () => ({ status: 503 }), sleep: async () => { t += 1000; }, now: () => t, timeoutMs: 3000 });
    assert.equal(gone.ok, false);
    assert.match(gone.reason, /not up after 3 s: HTTP 503/);
});

test('pollUp gives up at once on a URL that cannot parse, since waiting never fixes it', async () => {
    let asked = 0;
    const r = await pollUp('http://[/', { sleep: async () => { asked += 1; }, now: () => 0 });
    assert.equal(r.ok, false);
    assert.match(r.reason, /not a URL/);
    assert.equal(asked, 0);
});

test('waitReady with a ready selector settles once it appears and throws naming it when it never does', async () => {
    let calls = 0;
    const appears = { send: async () => ({ result: { value: ++calls >= 3 } }) };
    assert.deepEqual(await waitReady(appears, '#app', { sleep: async () => {} }), { settled: true });
    const never = { send: async () => ({ result: { value: false } }) };
    await assert.rejects(waitReady(never, '#gone', { sleep: async () => {}, timeoutMs: 0 }), /ready selector #gone did not appear/);
});

test('a blank page and a redirect to a login page are failures; a page with text is not', () => {
    const page = (o) => Object.assign({ text: 5, media: 0, href: 'http://x/a' }, o);
    assert.equal(failure('http://x/a', page()), null);
    assert.match(failure('http://x/a', page({ text: 0 })), /blank page/);
    assert.equal(failure('http://x/a', page({ text: 0, media: 1 })), null);
    assert.match(failure('http://x/a', page({ href: 'http://x/login?next=/a' })), /redirected to a login page/);
    assert.equal(failure('http://x/login', page({ href: 'http://x/login' })), null);
});

test('the collector keeps console errors, page errors, HTTP >= 400 and a crash', () => {
    const c = collector();
    const subs = {};
    c.attach({ on: (m, fn) => { subs[m] = fn; } });
    subs['Runtime.consoleAPICalled']({ type: 'log', args: [{ value: 'fine' }] });
    subs['Runtime.consoleAPICalled']({ type: 'error', args: [{ value: 'boom' }] });
    subs['Runtime.exceptionThrown']({ exceptionDetails: { text: 'Uncaught', exception: { description: 'ReferenceError: x' } } });
    subs['Network.responseReceived']({ response: { status: 404, url: 'http://x/a.js' } });
    subs['Network.responseReceived']({ response: { status: 200, url: 'http://x/ok' } });
    subs['Inspector.targetCrashed']({});
    assert.deepEqual(c.ev, { console: ['boom'], pageerror: ['ReferenceError: x'], http: ['404 http://x/a.js'], crash: true });
});

// The server lives in this process, so render.js runs asynchronously: a
// spawnSync would block the event loop the server answers on.
function serve() {
    let hits = 0;
    const page = (body) => '<!doctype html><meta charset="utf-8"><body>' + body + '</body>';
    const server = http.createServer((req, res) => {
        const send = (status, body, head) => { res.writeHead(status, Object.assign({ 'content-type': 'text/html' }, head)); res.end(body); };
        if (req.url === '/') return (hits += 1) <= 2 ? send(503, 'starting') : send(200, page('<p>hello there</p>'));
        if (req.url === '/blank') return send(200, page(''));
        if (req.url === '/app') return send(302, '', { location: '/login' });
        if (req.url === '/login') return send(200, page('<p>sign in please</p>'));
        if (req.url === '/err') return send(200, page('<p>text</p><script>console.error("boom")</script>'));
        return send(404, 'no');
    });
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ base: 'http://127.0.0.1:' + server.address().port, close: () => server.close() })));
}

async function shoot(pages, roles, extra) {
    const srv = await serve();
    try {
        const dir = tmp('fankeel-pageload-');
        const conf = path.join(dir, 'render.json');
        fs.writeFileSync(conf, JSON.stringify({ pages: pages.map(([name, p]) => ({ name, url: srv.base + p })), roles: (roles || ['guest']).map((name) => ({ name })) }));
        const r = await new Promise((resolve) => {
            execFile(process.execPath, [RENDER, '--config', conf, '--out', path.join(dir, 'out'), ...(extra || [])], { encoding: 'utf8', windowsHide: true, timeout: 180000 },
                (e, stdout, stderr) => resolve({ status: e ? e.code : 0, stdout, stderr }));
        });
        const cells = JSON.parse(fs.readFileSync(r.stdout.trim(), 'utf8')).cells;
        return { r, cells, by: Object.fromEntries(cells.map((c) => [c.role + '/' + c.page, c])) };
    } finally {
        srv.close();
    }
}

test('a server that answers 503 twice before the page is waited for, and the cell is ok @slow', { skip: NO_BROWSER }, async () => {
    const { r, by } = await shoot([['home', '/']]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(by['guest/home'].ok, true, by['guest/home'].error);
    assert.equal(by['guest/home'].attempts, 1);
});

test('a blank page fails its cell after a retry @slow', { skip: NO_BROWSER }, async () => {
    const { r, by } = await shoot([['blank', '/blank']]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(by['guest/blank'].ok, false);
    assert.match(by['guest/blank'].error, /blank page/);
    assert.equal(by['guest/blank'].attempts, 2);
});

test('a page that redirects to a login page fails its cell @slow', { skip: NO_BROWSER }, async () => {
    const { r, by } = await shoot([['app', '/app']]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(by['guest/app'].ok, false);
    assert.match(by['guest/app'].error, /login page/);
});

test('a console.error is kept as the cell evidence and does not fail it @slow', { skip: NO_BROWSER }, async () => {
    const { r, by } = await shoot([['err', '/err']]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(by['guest/err'].ok, true, by['guest/err'].error);
    assert.deepEqual(by['guest/err'].evidence.console, ['boom']);
});

test('a login role is shot through DevTools too and gets its layout @slow', { skip: NO_BROWSER }, async () => {
    const { r, by } = await shoot([['text', '/err']], ['guest', 'admin'], ['--layout']);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(by['admin/text'].ok, true, by['admin/text'].error);
    assert.equal(typeof by['admin/text'].layout, 'object');
    assert.notEqual(by['admin/text'].layout, null);
});
