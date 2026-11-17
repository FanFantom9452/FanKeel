'use strict';
// station-react cutover (docs/03-decisions/2026-11-17-station-react-cutover.md; index 共用介面
// 「JSON 端點與 `/`、`/m`」): `/` is station v2 as `/v2` serves it, `/m` is v2 with its two assets
// inlined, the old page's files are 404, `/f/<id>/<tab>` opens the v2 session, and `/clear`,
// `/clear-stale` answer JSON to `Accept: application/json`. Fixture copied from tests/station-post.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const BUILT = path.join(__dirname, '..', 'assets', 'station-v2');
const DAY = 24 * 3600e3;
const LIVE = 'aaaaaaaa-9999-4999-8999-999999999991';
const OLD_A = 'bbbbbbbb-9999-4999-8999-999999999992';
const OLD_B = 'bbbbbbbb-9999-4999-8999-999999999993';
const FRESH = 'cccccccc-9999-4999-8999-999999999994';

// One live row, two thirty days old, and with `withFresh` a fourth five minutes old: stale on the
// page, too fresh for clearEntry without force.
function fixture(withFresh) {
    const base = tmp('fankeel-station-root-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    const now = Date.now();
    const at = (ms) => new Date(ms).toISOString();
    const row = (id, task, stage, ms) => registry.writeSession(r1, id, { task, stage, route: ['survey', stage], active: true,
        claims: [], started: at(ms), updated: at(ms), configDir: cfg });
    row(LIVE, 'live', 'build', now - DAY);
    row(OLD_A, 'old-a', 'design', now - 30 * DAY);
    row(OLD_B, 'old-b', 'design', now - 30 * DAY);
    if (withFresh) row(FRESH, 'fresh', 'design', now - 5 * 60e3);
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: LIVE, cwd: r1, startedAt: at(now), procStart: 0, version: '2.0.0',
        kind: 'interactive', entrypoint: 'cli', status: 'idle',
    }));
    // Seeded so the server never runs its once-only auto-scan of this machine's drives.
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: at(now) }, null, 2) + '\n');
    return { cfg, r1 };
}

const request = (url, opts, body) => new Promise((resolve, reject) => {
    const req = http.request(url, Object.assign({ agent: false }, opts), (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

async function served(withFresh, fn) {
    const f = fixture(withFresh);
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
    try {
        const get = (p) => request(s.url + p, { method: 'GET' });
        const nonce = /"nonce":"([^"]+)"/.exec((await get('station/station-data.js')).text)[1];
        const post = (route, fields, json) => request(s.url + route, {
            method: 'POST',
            headers: Object.assign({ 'content-type': 'application/x-www-form-urlencoded' }, json ? { accept: 'application/json' } : {}),
        }, new URLSearchParams(Object.assign({ root: f.r1, nonce }, fields)).toString());
        await fn({ get, post, f });
    } finally {
        s.close();
    }
}
const v2 = (name) => fs.readFileSync(path.join(BUILT, name), 'utf8');

test('GET / answers assets/station-v2/index.html with its references under /station-v2/, as /v2 does @slow', () => served(false, async ({ get }) => {
    const home = await get('');
    assert.equal(home.status, 200);
    assert.match(home.headers['content-type'], /^text\/html/);
    assert.equal(home.text, v2('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.'));
    assert.equal(home.text, (await get('v2')).text);
}));

test('the old page is gone: /station/sessions-page.js and the old shell\'s files answer 404 @slow', () => served(false, async ({ get }) => {
    for (const p of ['station/sessions-page.js', 'station/station.js', 'station/mobile.js', 'station/i18n.js', 'station/station.css', 'station/index.html']) {
        assert.equal((await get(p)).status, 404, p);
    }
    assert.equal((await get('station/vendor/jsqr.js')).status, 200, 'the QR decoder stays served');
}));

test('GET /m is v2 with app.css and app.js inlined and the manifest linked, fetching nothing under /station-v2/ @slow', () => served(false, async ({ get }) => {
    const m = await get('m');
    assert.equal(m.status, 200);
    assert.match(m.headers['content-type'], /^text\/html/);
    assert.ok(m.text.includes('<div id="root"></div>'));
    assert.doesNotMatch(m.text, /<script src=|<link rel="stylesheet"/);
    assert.ok(m.text.includes('<link rel="manifest" href="/m/manifest.webmanifest">'));
    assert.ok(m.text.includes(v2('app.css').slice(0, 200)));
    assert.ok(m.text.includes(v2('app.js').slice(0, 200).replace(/<\/script/gi, '<\\/script')));
    assert.ok(m.text.includes("navigator.serviceWorker.register('/sw.js')"));
}));

test('/sw.js caches /m, its manifest and its icon under a new cache name, nothing of the old page @slow', () => served(false, async ({ get }) => {
    const sw = await get('sw.js');
    assert.equal(sw.status, 200);
    assert.match(sw.headers['content-type'], /^text\/javascript/);
    assert.equal(sw.headers['service-worker-allowed'], '/');
    assert.match(sw.text, /var CACHE = 'fankeel-m-2';/);
    assert.match(sw.text, /var FILES = \['\/m', '\/m\/manifest\.webmanifest', '\/m\/icon\.svg'\];/);
    assert.doesNotMatch(sw.text, /\/station\//);
}));

test('/sw.js activate deletes every other fankeel-m- cache, so the rename drops fankeel-m-1 @slow', () => served(false, async ({ get }) => {
    const sw = await get('sw.js');
    const activate = sw.text.match(/addEventListener\('activate'[\s\S]*?\n\}\);/);
    assert.ok(activate, 'an activate listener');
    assert.match(activate[0], /caches\.keys\(\)/);
    assert.match(activate[0], /k !== CACHE && k\.indexOf\('fankeel-m-'\) === 0/);
    assert.match(activate[0], /caches\.delete\(k\)/);
}));

test('/f/<id>/<tab> opens that tab of the v2 session page @slow', () => served(false, async ({ get }) => {
    for (const tab of ['plan', 'gate', 'dispatch']) {
        const r = await get('f/' + OLD_A + '/' + tab);
        assert.equal(r.status, 303, tab);
        assert.equal(r.headers.location, '/#/s/' + OLD_A + '/' + tab, tab);
    }
}));

test('POST /clear with Accept: application/json answers {"ok":true} or 409 {"ok":false,"why"}; a plain form still redirects @slow', () => served(true, async ({ post, f }) => {
    const ok = await post('clear', { id: OLD_A }, true);
    assert.equal(ok.status, 200);
    assert.match(ok.headers['content-type'], /^application\/json/);
    assert.deepEqual(JSON.parse(ok.text), { ok: true });
    assert.equal(registry.readSession(f.r1, OLD_A).active, false);
    const live = await post('clear', { id: LIVE }, true);
    assert.equal(live.status, 409);
    assert.deepEqual(JSON.parse(live.text), { ok: false, why: 'that session is running; nothing to clear' });
    const fresh = await post('clear', { id: FRESH }, true);
    assert.equal(fresh.status, 409);
    const body = JSON.parse(fresh.text);
    assert.equal(body.ok, false);
    assert.match(body.why, /^not cleared: fresh\b/);
    const form = await post('clear', { id: OLD_B }, false);
    assert.equal(form.status, 303);
    assert.equal(form.headers.location, '/');
}));

test('POST /clear-stale with Accept: application/json answers {"cleared":n,"refused":[]}, and 409 naming the refused rows @slow', async () => {
    await served(false, async ({ post }) => {
        const r = await post('clear-stale', {}, true);
        assert.equal(r.status, 200);
        assert.match(r.headers['content-type'], /^application\/json/);
        assert.deepEqual(JSON.parse(r.text), { cleared: 2, refused: [] });
    });
    await served(true, async ({ post }) => {
        const r = await post('clear-stale', {}, true);
        assert.equal(r.status, 409);
        const body = JSON.parse(r.text);
        assert.equal(body.cleared, 2);
        assert.equal(body.refused.length, 1);
        assert.match(body.refused[0], new RegExp('^' + FRESH + ': fresh'));
    });
});
