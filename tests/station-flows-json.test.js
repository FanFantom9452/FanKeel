'use strict';
// todo-batch index 共用介面 `/station/flows.json`: group I writes
// assets/station/flows.json, group K fetches it. serve answers it as JSON
// from its assets directory (scripts/station.js SERVED, TYPES), 404 while it
// is not there; write() leaves a copy under station/ (lib/station.js EMITTED),
// the empty shape until group I has generated the file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const { serve, STATIC } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const FLOWS = { version: 1, route: 'flowchart LR\n  survey --> design', stages: { survey: 'flowchart TD\n  a --> b' } };

const get = (url) => new Promise((resolve, reject) => {
    http.get(url, (res) => { let text = ''; res.setEncoding('utf8'); res.on('data', (c) => { text += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text })); }).on('error', reject);
});
// A station on a scratch config, its STATIC files read from `assets`.
async function served(assets, fn) {
    const base = tmp('fankeel-flows-json-'), cfg = path.join(base, 'cfg'), root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false, assets });
    try { await fn(s); } finally { s.close(); }
}
// A scratch assets directory; with `text`, a flows.json in it.
function assetsWith(text) {
    const dir = tmp('fankeel-flows-assets-');
    if (text !== undefined) fs.writeFileSync(path.join(dir, 'flows.json'), text);
    return dir;
}

test('STATIC lists flows.json and no other json', () => {
    assert.ok(STATIC.test('/station/flows.json'));
    for (const n of ['flows.js', 'other.json', 'vendor/flows.json', '../package.json']) assert.ok(!STATIC.test('/station/' + n), n);
});

test('/station/flows.json is 200 as JSON when the file is there', () => served(assetsWith(JSON.stringify(FLOWS)), async (s) => {
    const res = await get(s.url + 'station/flows.json');
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.deepEqual(JSON.parse(res.text), FLOWS);
}));

test('/station/flows.json is 404 while it has not been generated', () => served(assetsWith(), async (s) => {
    const res = await get(s.url + 'station/flows.json');
    assert.equal(res.status, 404);
    assert.equal(res.text, 'no such asset\n');
}));

test('EMITTED lists station/flows.json and write() leaves it, the empty shape until the file exists', () => {
    assert.ok(station.EMITTED.includes('station/flows.json'));
    const cfg = path.join(tmp('fankeel-flows-write-'), 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    station.write({ configDir: cfg });
    const got = fs.readFileSync(path.join(cfg, 'fankeel', 'station', 'flows.json'), 'utf8');
    const src = path.join(ASSETS, 'flows.json');
    if (fs.existsSync(src)) assert.equal(got, fs.readFileSync(src, 'utf8'));
    else assert.deepEqual(JSON.parse(got), { version: 1, route: '', stages: {} });
});

test('flowsText() falls back to the empty shape only for a missing file', () => {
    const dir = assetsWith();
    assert.deepEqual(JSON.parse(station.flowsText(path.join(dir, 'flows.json'))), { version: 1, route: '', stages: {} });
    fs.mkdirSync(path.join(dir, 'flows.json'));
    assert.throws(() => station.flowsText(path.join(dir, 'flows.json')), (e) => e.code !== undefined && e.code !== 'ENOENT');
});
