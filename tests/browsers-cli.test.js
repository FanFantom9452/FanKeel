'use strict';
// scripts/browsers.js: record and show, against a stand-in process table
// (FANKEEL_BROWSERS_FIXTURE) and a scratch Claude config dir
// (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3-§5).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'browsers.js');
const run = (cfg, args, fixture) => spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, FANKEEL_BROWSERS_FIXTURE: fixture }),
});
const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')) : []);

function fixture(base) {
    const now = Date.now();
    const file = path.join(base, 'procs.json');
    fs.writeFileSync(file, JSON.stringify({ procs: [
        { pid: 10, ppid: 1, name: 'msedge.exe', started: now - 60000, ws: 100 * 1048576, cmd: 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123' },
        { pid: 11, ppid: 10, name: 'msedge.exe', started: now - 60000, ws: 50 * 1048576, cmd: 'msedge.exe --type=renderer' },
    ], parents: [] }));
    return file;
}

test('record with no local.dir writes under <config dir>/fankeel/browsers', () => {
    const base = tmp('fankeel-browsers-cli-');
    const cfg = path.join(base, 'cfg');
    const r = run(cfg, ['record'], fixture(base));
    assert.equal(r.status, 0, r.stderr);
    const dir = path.join(cfg, 'fankeel', 'browsers');
    const got = files(dir);
    assert.equal(got.length, 1);
    const rec = JSON.parse(fs.readFileSync(path.join(dir, got[0]), 'utf8').trim());
    assert.deepEqual(rec.byTool, { 'fankeel-render': { roots: 1, procs: 2, mb: 150 } });
    assert.equal(rec.total, 2);
});

test('record with local.dir set writes there and nothing under the config dir', () => {
    const base = tmp('fankeel-browsers-cli-');
    const cfg = path.join(base, 'cfg');
    const elsewhere = path.join(base, 'elsewhere');
    assert.equal(profile.write(profile.machineFile(cfg), 'local.dir', elsewhere).ok, true);
    const r = run(cfg, ['record'], fixture(base));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(files(path.join(elsewhere, 'browsers')).length, 1);
    assert.equal(files(path.join(cfg, 'fankeel', 'browsers')).length, 0);
});

test('show names the place and where it came from, then the table; with no records it says why', () => {
    const base = tmp('fankeel-browsers-cli-');
    const cfg = path.join(base, 'cfg');
    const fx = fixture(base);
    const empty = run(cfg, ['show'], fx);
    assert.equal(empty.status, 0, empty.stderr);
    assert.match(empty.stdout.split('\n')[0], /紀錄位置：.*Claude 設定目錄/);
    assert.ok(empty.stdout.includes(path.join(cfg, 'fankeel', 'browsers')), empty.stdout);
    assert.match(empty.stdout, /station serve 沒在跑/);
    assert.equal(run(cfg, ['record'], fx).status, 0);
    const shown = run(cfg, ['show', '--since', '2h'], fx);
    assert.equal(shown.status, 0, shown.stderr);
    assert.match(shown.stdout, /fankeel-render/);
    assert.match(shown.stdout, /2\/150MB/);
    assert.equal(run(cfg, ['show', '--since', 'soon'], fx).status, 2);
});

test('record that throws prints error: to stderr and exits 1', () => {
    const base = tmp('fankeel-browsers-cli-');
    const file = path.join(base, 'bad.json');
    fs.writeFileSync(file, JSON.stringify({ procs: 5 }));
    const r = run(path.join(base, 'cfg'), ['record'], file);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^error: /);
});
