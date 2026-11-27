'use strict';
// station-118: an open /v3 tab polls /station/v3/now.json and nothing else, so the poll is where a
// restarted station has to show. Each serve() names itself in now.json's `boot`, and `stale` says
// the plugin on disk is no longer the code this process runs (scripts/station.js, diskFingerprint).
// A tab that saw one boot and polls a station with another draws the banner (station-ui/src/v3/now/).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const CLOCK = Date.now();
const NOW = '/station/v3/now.json';

function fixture() {
    const base = tmp('fankeel-station-v3-reload-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: new Date(CLOCK).toISOString() }) + '\n');
    return { cfg, r1 };
}

const get = (port, pathname, headers) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

// serve() adds the registry above process.cwd() to its roots; the checkout's own would put its
// real sessions into now.json, so it starts beside the fixture.
async function start(fx) {
    const back = process.cwd();
    process.chdir(path.dirname(fx.cfg));
    try {
        const s = await serve({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false, clock: () => CLOCK });
        return { s, port: Number(new URL(s.url).port) };
    } finally {
        process.chdir(back);
    }
}

test('one station answers now.json with the same boot on every poll, stale false, and 304 for its own ETag', async () => {
    const fx = fixture();
    const { s, port } = await start(fx);
    try {
        const first = await get(port, NOW);
        assert.equal(first.status, 200, first.text);
        const body = JSON.parse(first.text);
        assert.match(body.boot, /^\d+-[0-9a-f]{12}$/);
        assert.ok(body.boot.startsWith(process.pid + '-'), 'the boot starts with the pid /station/health names');
        assert.equal(body.stale, false, 'nothing on disk moved since this serve() started');
        const again = await get(port, NOW);
        assert.equal(JSON.parse(again.text).boot, body.boot);
        const kept = await get(port, NOW, { 'if-none-match': first.headers.etag });
        assert.equal(kept.status, 304, 'inside one tick nothing moved, so the poll keeps its body');
    } finally {
        s.close();
    }
});

test('a poll that reaches the restarted station gets a 200 with another boot, even with the old ETag', async () => {
    const fx = fixture();
    const a = await start(fx);
    const before = await get(a.port, NOW);
    a.s.close();
    const b = await start(fx);
    try {
        const after = await get(b.port, NOW, { 'if-none-match': before.headers.etag });
        assert.equal(after.status, 200, 'the old ETag names the old boot, so it cannot match');
        const was = JSON.parse(before.text).boot;
        const now = JSON.parse(after.text).boot;
        assert.notEqual(now, was, 'a restart is a new boot, though the pid and the minute are the same');
        assert.equal(JSON.parse(after.text).stale, false);
    } finally {
        b.s.close();
    }
});
