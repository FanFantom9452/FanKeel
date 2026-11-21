'use strict';
// station-114: the v2 page loads editor.js, review.js and review.css from beside app.js
// (station-ui/src/lib/lazy.ts), so write() copies them into the static page, ignores them in the
// registry copy, and diskFingerprint watches them. Edits go to a copy, never to this checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const { diskFingerprint } = require('../lib/serve.js');
const tmp = require('./tmp.js');

const PLUGIN = path.join(__dirname, '..');
const LAZY = ['editor.js', 'review.js', 'review.css'];
const SID = 'ffffffff-9999-4999-8999-000000000114';

function fixture() {
    const base = tmp('fankeel-station-static-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-21T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-21T08:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

function pluginCopy() {
    const dir = tmp('fankeel-static-fingerprint-');
    fs.cpSync(path.join(PLUGIN, 'assets', 'station-v2'), path.join(dir, 'assets', 'station-v2'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'lib'));
    fs.copyFileSync(path.join(PLUGIN, 'lib', 'station.js'), path.join(dir, 'lib', 'station.js'));
    fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
    return dir;
}

test('write() copies editor.js, review.js and review.css beside the page, and ignores them in the registry', () => {
    const f = fixture();
    station.write({ configDir: f.cfg, root: f.r1 });
    const built = (n) => fs.readFileSync(path.join(PLUGIN, 'assets', 'station-v2', n), 'utf8');
    for (const n of LAZY) {
        assert.equal(fs.readFileSync(path.join(f.cfg, 'fankeel', n), 'utf8'), built(n), n);
        assert.equal(fs.readFileSync(path.join(f.r1, '.fankeel', n), 'utf8'), built(n), n + ' in the registry copy');
        assert.ok(station.EMITTED.includes(n), n + ' is in EMITTED');
    }
    const lines = fs.readFileSync(path.join(f.r1, '.fankeel', '.gitignore'), 'utf8').split(/\r?\n/);
    for (const n of LAZY) assert.equal(lines.filter((l) => l === n).length, 1, n + ' is ignored once');
});

test('an edit to editor.js, review.js or review.css moves the fingerprint', () => {
    const dir = pluginCopy();
    for (const n of LAZY) {
        assert.ok(station.modulesOf().includes('../station-v2/' + n), n + ' is in modulesOf');
        const before = diskFingerprint(dir);
        fs.appendFileSync(path.join(dir, 'assets', 'station-v2', n), '\n/* edited */\n');
        assert.notEqual(diskFingerprint(dir), before, n);
    }
});
