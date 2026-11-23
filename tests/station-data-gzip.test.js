'use strict';
// index 共用介面「gzip 的 /station/station-data.js」：帶 Accept-Encoding 且含 gzip 時回
// content-encoding: gzip 與 vary: accept-encoding，解壓後與不壓的回應逐位元組相同；不帶時照舊。
// 手機經 Tailscale 抓 11 MB 的原文抓不完，畫面停在「讀取中…」（docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md）。
// fixture() 與 served() 照抄 tests/station-v2-serve.test.js；memoMs 拉長，兩次請求讀同一份 model。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ID = 'aaaaaaaa-6666-4666-8666-666666666666';
const DATA = 'station/station-data.js';

function fixture() {
    const base = tmp('fankeel-station-gzip-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'gzip', stage: 'build', route: ['survey', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    // Seeded so the server never runs its once-only auto-scan of this machine's drives.
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws };
}

// The body as raw bytes: a gzip answer is not utf8 until it is unzipped. node:http sends no
// Accept-Encoding of its own, so `headers` is the whole of what the server sees.
const raw = (url, headers) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false, headers }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
});

async function served(fn) {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    let s = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false });
        await fn((p, headers = {}) => raw(s.url + p, headers));
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

test('asked with Accept-Encoding: gzip, station-data.js answers gzip that unzips to the plain answer byte for byte', () => served(async (get) => {
    const plain = await get(DATA);
    const zipped = await get(DATA, { 'accept-encoding': 'gzip, deflate, br' });
    assert.equal(plain.status, 200);
    assert.equal(zipped.status, 200);
    assert.equal(zipped.headers['content-encoding'], 'gzip');
    assert.equal(zipped.headers.vary, 'accept-encoding');
    assert.match(zipped.headers['content-type'], /^text\/javascript; charset=utf-8$/);
    assert.equal(zipped.headers['cache-control'], 'no-store');
    const unzipped = zlib.gunzipSync(zipped.body);
    assert.ok(unzipped.equals(plain.body), 'unzipped ' + unzipped.length + ' bytes, plain ' + plain.body.length);
    assert.ok(plain.body.toString('utf8').includes('window.STATION'));
    assert.ok(zipped.body.length < plain.body.length, 'gzip ' + zipped.body.length + ' is not smaller than ' + plain.body.length);
}));

test('with no Accept-Encoding, station-data.js answers as before: no content-encoding, no vary', () => served(async (get) => {
    const r = await get(DATA);
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], undefined);
    assert.equal(r.headers.vary, undefined);
    assert.equal(r.headers['cache-control'], 'no-store');
    assert.ok(r.body.toString('utf8').includes('window.STATION'));
}));

test('an Accept-Encoding without gzip is answered plain', () => served(async (get) => {
    const r = await get(DATA, { 'accept-encoding': 'br, deflate' });
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], undefined);
    assert.ok(r.body.toString('utf8').includes('window.STATION'));
}));
